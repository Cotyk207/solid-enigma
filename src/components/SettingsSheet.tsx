import { useEffect, useState } from 'react';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from '../game/storage';
import { sound } from '../game/audio';

/** Настройки звука, текста и управления. Сохраняются отдельно от партии. */
export function SettingsSheet({ onClose, inGame = false }: { onClose: () => void; inGame?: boolean }) {
  const [s, setS] = useState<Settings>(() => loadSettings());

  useEffect(() => {
    saveSettings(s);
    sound.setSound(s.sound);
    sound.setMusic(s.music);
    sound.setVolume(s.lastVolume);
  }, [s]);

  const update = (patch: Partial<Settings>) => {
    sound.softTap();
    setS((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div className="overlay overlay-top" role="dialog" aria-modal="true" aria-label="Настройки">
      <div className="sheet">
        <h3>Настройки</h3>

        <div className="row">
          <div>
            <div className="lbl">Звуки</div>
            <div className="hint">Щелчки, удары, колокол</div>
          </div>
          <button
            className="switch"
            role="switch"
            aria-checked={s.sound}
            aria-label="Звуки"
            onClick={() => update({ sound: !s.sound })}
          />
        </div>

        <div className="row">
          <div>
            <div className="lbl">Музыка</div>
            <div className="hint">Низкий гул зимы, генерируется вживую</div>
          </div>
          <button
            className="switch"
            role="switch"
            aria-checked={s.music}
            aria-label="Музыка"
            onClick={() => update({ music: !s.music })}
          />
        </div>

        <div className="row">
          <div>
            <div className="lbl">Громкость</div>
            <div className="hint">{Math.round(s.lastVolume * 100)}%</div>
          </div>
          <input
            className="range"
            type="range"
            min={0}
            max={100}
            value={Math.round(s.lastVolume * 100)}
            aria-label="Громкость"
            onChange={(e) => setS((p) => ({ ...p, lastVolume: Number(e.target.value) / 100 }))}
          />
        </div>

        <div className="row">
          <div>
            <div className="lbl">Меньше анимации</div>
            <div className="hint">Снег, огонь и переходы станут спокойнее</div>
          </div>
          <button
            className="switch"
            role="switch"
            aria-checked={s.reducedMotion}
            aria-label="Меньше анимации"
            onClick={() => update({ reducedMotion: !s.reducedMotion })}
          />
        </div>

        <div className="row" style={{ borderBottom: 'none', flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
          <div>
            <div className="lbl">Скорость появления текста</div>
            <div className="hint">Мгновенно удобнее на телефоне</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(
              [
                ['normal', 'Обычная'],
                ['fast', 'Быстрая'],
                ['instant', 'Мгновенно'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                className="tab"
                aria-selected={s.textSpeed === key}
                onClick={() => update({ textSpeed: key })}
                style={{ flex: 1, textAlign: 'center' }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rule" style={{ margin: '14px 0' }} />

        <div className="row" style={{ borderBottom: 'none', flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
          <div className="lbl" style={{ marginBottom: 4 }}>
            Управление
          </div>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7, color: 'var(--salt-mute)' }}>
            <b style={{ color: 'var(--salt-dim)' }}>Тап по истории</b> — показать следующую реплику.
            <br />
            <b style={{ color: 'var(--salt-dim)' }}>Тап по варианту</b> — выбор. Он остаётся навсегда.
            <br />
            <b style={{ color: 'var(--salt-dim)' }}>Кнопка «Назад»</b> — пауза: сохранение, кодекс, выход.
            <br />
            <b style={{ color: 'var(--salt-dim)' }}>Свайп по истории</b> — пролистать длинную сцену.
          </p>
        </div>

        <div className="menu" style={{ marginTop: 20 }}>
          <button
            className="btn primary"
            onClick={() => {
              sound.choice();
              onClose();
            }}
          >
            Готово
          </button>
          <button
            className="btn ghost"
            onClick={() => {
              setS({ ...DEFAULT_SETTINGS });
              sound.softTap();
            }}
          >
            Сбросить настройки
          </button>
          {!inGame && <span style={{ textAlign: 'center', fontSize: 11, color: 'var(--salt-mute)' }}>Игра работает офлайн</span>}
        </div>
      </div>
    </div>
  );
}
