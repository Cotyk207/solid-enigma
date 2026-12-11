import { useEffect, useRef, useState } from 'react';
import { useGame } from './game/useGame';
import { TitleScreen } from './components/TitleScreen';
import { GameScreen } from './components/GameScreen';
import { CodexScreen } from './components/CodexScreen';
import { JournalScreen } from './components/JournalScreen';
import { EndingScreen } from './components/EndingScreen';
import { SettingsSheet } from './components/SettingsSheet';
import { loadSettings, saveSettings } from './game/storage';
import { sound } from './game/audio';
import { initNative } from './game/native';

/**
 * Корень игры. Здесь только маршрутизация экранов,
 * звук и интеграция с Android (кнопка «Назад», свёртывание, ориентация).
 */
export default function App() {
  const api = useGame();
  const [paused, setPaused] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [muted, setMuted] = useState(() => {
    const s = loadSettings();
    return !s.sound && !s.music;
  });
  const started = useRef(false);

  const { screen, setScreen } = api;

  // Первое касание — разрешение на звук.
  useEffect(() => {
    const unlock = () => {
      sound.unlock();
      const s = loadSettings();
      sound.setSound(s.sound);
      sound.setMusic(s.music);
      sound.setVolume(s.lastVolume);
      if (s.music) sound.startMusic();
    };
    const onFirst = () => {
      if (started.current) return;
      started.current = true;
      unlock();
    };
    window.addEventListener('pointerdown', onFirst, { once: true });
    window.addEventListener('touchstart', onFirst, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', onFirst);
      window.removeEventListener('touchstart', onFirst);
    };
  }, []);

  // Настройки: применение класса «меньше анимации» и аудио-состояния.
  useEffect(() => {
    const s = loadSettings();
    document.documentElement.classList.toggle('reduce-motion', s.reducedMotion);
    sound.setSound(s.sound);
    sound.setMusic(s.music);
    sound.setVolume(s.lastVolume);
  }, [screen, settingsOpen]);

  // Пауза при сворачивании приложения и корректный возврат.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        sound.pauseAll();
      } else {
        const s = loadSettings();
        if (s.music) sound.resumeMusic();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Кнопка «Назад» Android / Escape — пауза, а не выход.
  useEffect(() => {
    return initNative({
      onBack: () => {
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (screen === 'title') return;
        if (screen === 'codex' || screen === 'journal') {
          setScreen('game');
          return;
        }
        setPaused((p) => !p);
      },
      onPause: () => {
        if (sound.musicOn) sound.pauseAll();
      },
      onResume: () => {
        const s = loadSettings();
        if (s.music) sound.resumeMusic();
      },
    });
  }, [screen, settingsOpen, setScreen]);

  const toggleMute = () => {
    const s = loadSettings();
    const next = !s.sound;
    const updated = { ...s, sound: next, music: next };
    saveSettings(updated);
    sound.setSound(next);
    sound.setMusic(next);
    if (next) sound.resumeMusic();
    setMuted(!next);
    sound.softTap();
  };

  return (
    <>
      {screen === 'title' && <TitleScreen api={api} />}
      {screen === 'game' && <GameScreen api={api} muted={muted} onToggleMute={toggleMute} />}
      {screen === 'codex' && <CodexScreen api={api} onClose={() => setScreen(api.state ? 'game' : 'title')} />}
      {screen === 'journal' && <JournalScreen api={api} onClose={() => setScreen(api.state ? 'game' : 'title')} />}
      {screen === 'ending' && <EndingScreen api={api} />}

      {paused && screen !== 'title' && (
        <div className="overlay" role="dialog" aria-modal="true" aria-label="Пауза">
          <div className="sheet">
            <h3>Пауза</h3>
            <div className="menu">
              <button
                className="btn primary"
                onClick={() => {
                  sound.choice();
                  setPaused(false);
                }}
              >
                Вернуться к истории
              </button>
              <button
                className="btn"
                onClick={() => {
                  sound.softTap();
                  setSettingsOpen(true);
                }}
              >
                Настройки и управление
              </button>
              <button
                className="btn ghost"
                onClick={() => {
                  sound.softTap();
                  setPaused(false);
                  api.exitToTitle();
                }}
              >
                В главное меню
              </button>
            </div>
            <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--salt-mute)', marginTop: 16 }}>
              Прогресс сохранён автоматически
            </p>
          </div>
        </div>
      )}

      {settingsOpen && (
        <SettingsSheet
          inGame
          onClose={() => {
            setSettingsOpen(false);
            setPaused(false);
          }}
        />
      )}
    </>
  );
}
