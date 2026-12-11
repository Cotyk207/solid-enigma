import { useState } from 'react';
import type { GameApi } from '../game/useGame';
import { listEndings, listSlots, loadSlot, loadState } from '../game/storage';
import { ENDING_ORDER } from '../game/story/endings';
import { SettingsSheet } from './SettingsSheet';
import { Crest } from '../game/art/Art';
import { sound } from '../game/audio';
import { ACT_NAMES } from '../game/format';

const SLOGANS = [
  'Соль держит стену. Правда держит людей.',
  'Каждая зима забирает имя. Не отдавайте своё.',
  'Долина платит. Всегда платит.',
];
const slogan = SLOGANS[new Date().getDate() % SLOGANS.length];

export function TitleScreen({ api }: { api: GameApi }) {
  const [settings, setSettings] = useState(false);
  const [slots, setSlots] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const savedSlots = listSlots();
  const endings = listEndings();
  // «Продолжить» опирается на автосохранение, а не на ручные слоты.
  const [autoSave] = useState(() => loadState());
  const hasSave = !!autoSave;

  const beginNew = () => {
    sound.unlock().then(() => sound.choice());
    api.start(true);
  };

  return (
    <div className="screen title-screen texture vignette">
      <div className="title-glow" />
      <svg
        viewBox="0 0 400 700"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.85 }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="t-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#070a0b" />
            <stop offset="0.55" stopColor="#101b1d" />
            <stop offset="1" stopColor="#2a3129" />
          </linearGradient>
          <filter id="t-soft">
            <feGaussianBlur stdDeviation="26" />
          </filter>
        </defs>
        <rect width="400" height="700" fill="url(#t-sky)" />
        <circle cx="200" cy="330" r="150" fill="#c9a961" opacity="0.09" filter="url(#t-soft)" />
        <path d="M0 470 L70 400 L130 450 L200 380 L280 452 L340 410 L400 456 L400 700 L0 700Z" fill="#0d1110" />
        <path d="M0 500 L90 462 L180 502 L270 458 L360 500 L400 480 L400 700 L0 700Z" fill="#080b0a" />
        {Array.from({ length: 40 }, (_, i) => {
          const x = (i * 61) % 400;
          const dur = 9 + (i % 7) * 2;
          const delay = -((i * 13) % 20);
          return (
            <circle key={i} cx={x} cy={-10} r={0.8 + (i % 3) * 0.6} fill="#e8e2d4" opacity="0.4">
              <animateTransform
                attributeName="transform"
                type="translate"
                values={`0 -10; ${(i % 5) - 2} 720`}
                dur={`${dur}s`}
                begin={`${delay}s`}
                repeatCount="indefinite"
              />
            </circle>
          );
        })}
      </svg>

      <div className="scroll" style={{ position: 'relative', zIndex: 3, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '76px 24px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginBottom: 26, opacity: 0.85 }}>
            <Crest house="venn" size={32} />
            <Crest house="holt" size={32} />
            <Crest house="mor" size={32} />
            <Crest house="asker" size={32} />
            <Crest house="fell" size={32} />
          </div>
          <p className="kicker" style={{ textAlign: 'center', marginBottom: 14 }}>
            Долина Гальт · год 302 от Высадки
          </p>
          <h1 className="title-mark">
            Соль
            <span>и пепел</span>
          </h1>
          <p className="title-slogan">{slogan}</p>
        </div>

        <div className="pad" style={{ paddingBottom: 'calc(var(--safe-bottom) + 24px)' }}>
          <div className="menu">
            <button
              className="btn primary"
              disabled={!hasSave}
              onClick={() => {
                sound.unlock().then(() => sound.choice());
                api.start(false);
              }}
            >
              {hasSave ? `Продолжить · ${autoSave?.place ?? ''}`.replace(/ · $/, '') : 'Продолжить'}
            </button>
            <button
              className={`btn ${hasSave ? '' : 'primary'}`}
              onClick={() => {
                sound.softTap();
                if (hasSave) setConfirmNew(true);
                else beginNew();
              }}
            >
              Новая игра
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                sound.softTap();
                setSlots(true);
              }}
            >
              Сохранения{savedSlots.length ? ` · ${savedSlots.length}` : ''}
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                sound.softTap();
                setSettings(true);
              }}
            >
              Настройки и управление
            </button>
          </div>
          <p style={{ textAlign: 'center', marginTop: 18, fontSize: 11.5, color: 'var(--salt-mute)', lineHeight: 1.6 }}>
            {endings.length}/{ENDING_ORDER.length} финалов открыто · 25–40 минут за прохождение
          </p>
        </div>
      </div>

      {settings && <SettingsSheet onClose={() => setSettings(false)} />}

      {confirmNew && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="sheet" style={{ marginTop: 'auto', marginBottom: 'auto' }}>
            <h3>Начать заново?</h3>
            <p style={{ textAlign: 'center', color: 'var(--salt-mute)', fontSize: 14, marginTop: -6, marginBottom: 20 }}>
              Текущее автосохранение будет стёрто. Ручные сохранения останутся в слотах.
            </p>
            <div className="menu">
              <button className="btn primary" onClick={beginNew}>
                Начать новую партию
              </button>
              <button className="btn ghost" onClick={() => setConfirmNew(false)}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {slots && (
        <div className="overlay" role="dialog" aria-modal="true">
          <div className="sheet">
            <h3>Сохранения</h3>
            {savedSlots.length === 0 && <p className="empty">Пока пусто. Слоты создаются вручную из меню паузы.</p>}
            {savedSlots.map((s) => (
              <button
                key={s.id}
                className="slot"
                onClick={() => {
                  const state = loadSlot(s.id);
                  if (state) {
                    sound.unlock().then(() => sound.choice());
                    api.loadFrom(state);
                    setSlots(false);
                  }
                }}
              >
                <div className="slot-body">
                  <div className="slot-name">{s.name}</div>
                  <div className="slot-meta">
                    {ACT_NAMES[s.act] ?? 'Пролог'} · {s.sceneTitle} ·{' '}
                    {new Date(s.savedAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </button>
            ))}
            <button className="btn ghost" style={{ width: '100%', marginTop: 10 }} onClick={() => setSlots(false)}>
              Назад
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
