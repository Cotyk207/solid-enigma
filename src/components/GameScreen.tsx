import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CharId, Choice, Cond, CouncilSpec, DuelSpec, GameState, Line } from '../game/types';
import { CHARACTERS, HOUSES } from '../game/story/characters';
import { STAT_HINTS, STAT_LABELS, STAT_MAX } from '../game/format';
import { sound } from '../game/audio';
import { SceneArt } from '../game/art/Art';
import { SettingsSheet } from './SettingsSheet';
import { SaveSheet } from './SaveSheet';
import type { GameApi } from '../game/useGame';

/** Проверка условия доступности выбора. */
export function meetCond(c: Cond | undefined, s: GameState): boolean {
  if (!c) return true;
  if (c.flag && !s.flags[c.flag]) return false;
  if (c.notFlag && s.flags[c.notFlag]) return false;
  if (c.secret && !s.secrets.includes(c.secret)) return false;
  if (c.notSecret && s.secrets.includes(c.notSecret)) return false;
  if (c.stat && typeof c.gte === 'number' && s.stats[c.stat] < c.gte) return false;
  if (c.stat && typeof c.lte === 'number' && s.stats[c.stat] > c.lte) return false;
  if (c.all && !c.all.every((x) => meetCond(x, s))) return false;
  if (c.any && !c.any.some((x) => meetCond(x, s))) return false;
  if (c.none && c.none.some((x) => meetCond(x, s))) return false;
  return true;
}

const WHO_COLOR: Partial<Record<CharId, string>> = {
  yvet: '#c9a961',
  randal: '#b9a37a',
  oryn: '#8fb9c9',
  maera: '#d4483c',
  tess: '#e8e2d4',
  cassian: '#a34b4b',
  pell: '#c9cfa3',
  hale: '#cfd6ce',
  ill: '#8fb9c9',
  garth: '#7fa3b0',
  vail: '#8b8578',
  kayl: '#d08a4a',
  brice: '#b9b2a2',
  jeyne: '#c9cfa3',
  voice: '#6f7f7a',
};

function Say({ who, text, mood }: { who: CharId; text: string; mood?: string }) {
  const c = CHARACTERS[who];
  return (
    <div className={`say ${mood ? `mood-${mood}` : ''}`}>
      <div className="say-who" style={{ color: WHO_COLOR[who] ?? 'var(--gold-dim)' }}>
        <span className="dot" style={{ background: WHO_COLOR[who] ?? 'var(--gold-dim)' }} />
        {c?.name ?? who}
        {c?.epithet ? <span style={{ color: 'var(--salt-mute)', letterSpacing: '0.06em', textTransform: 'none' }}>· {c.epithet}</span> : null}
      </div>
      <div className="say-text">{text}</div>
    </div>
  );
}

function LineView({ line, i }: { line: Line; i: number }) {
  switch (line.t) {
    case 'say':
      return <Say who={line.who} text={line.text} mood={line.mood} />;
    case 'think':
      return (
        <p className="line think" style={{ animationDelay: `${i * 30}ms` }}>
          {line.text}
        </p>
      );
    case 'letter':
      return (
        <div className="letter">
          <h4>{line.title}</h4>
          {line.body.map((b, k) => (
            <p key={k}>{b}</p>
          ))}
          {line.sign && <div className="sign">{line.sign}</div>}
        </div>
      );
    case 'card':
      return (
        <div className="card-mark">
          {line.title}
          {line.text && <div style={{ marginTop: 5, color: 'var(--salt-mute)', letterSpacing: '0.04em', textTransform: 'none', fontSize: 13 }}>{line.text}</div>}
        </div>
      );
    case 'beat':
      return <p className="line beat">{line.text}</p>;
    default:
      return <p className="line p">{line.text}</p>;
  }
}

/* ------------------------------- Дуэль ------------------------------- */

const DUEL_ACTIONS = [
  { id: 'strike', label: 'Ударить' },
  { id: 'parry', label: 'Держать' },
  { id: 'dodge', label: 'Уйти' },
  { id: 'yield', label: 'Отступить' },
] as const;

/** Маленькие векторные иконки действий — надёжнее эмодзи на любых прошивках. */
function DuelIcon({ id }: { id: (typeof DUEL_ACTIONS)[number]['id'] }) {
  const common = { width: 15, height: 15, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 } as const;
  if (id === 'strike')
    return (
      <svg {...common} aria-hidden="true">
        <path d="M3 17l9-9M9 3l8 8M14 3l3 3-7 7" />
      </svg>
    );
  if (id === 'parry')
    return (
      <svg {...common} aria-hidden="true">
        <path d="M10 2.5l6 2.5v5c0 3.6-2.6 6-6 7.5-3.4-1.5-6-3.9-6-7.5V5z" />
      </svg>
    );
  if (id === 'dodge')
    return (
      <svg {...common} aria-hidden="true">
        <path d="M3 12c3-5 5 3 8-2s3-4 6-6" />
        <path d="M13 4h4v4" />
      </svg>
    );
  return (
    <svg {...common} aria-hidden="true">
      <path d="M5 4v12M5 10h10M15 4v12" />
    </svg>
  );
}

function Duel({ spec, onDone }: { spec: DuelSpec; onDone: (result: 'win' | 'draw' | 'lose') => void }) {
  const [round, setRound] = useState(0);
  const [hits, setHits] = useState<boolean[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const r = spec.rounds[Math.min(round, spec.rounds.length - 1)];

  const act = (answer: (typeof DUEL_ACTIONS)[number]['id']) => {
    if (done) return;
    const ok = answer === r.answer;
    if (answer === 'yield') {
      sound.bad();
      setFeedback('Вы отступаете. Иногда это мудро. Иногда — это то, что запомнят.');
      setDone(true);
      window.setTimeout(() => onDone('lose'), 1200);
      return;
    }
    if (ok) {
      sound.good();
      setFeedback(r.reward);
    } else {
      sound.bad();
      setFeedback(r.punish);
    }
    const nextHits = [...hits, ok];
    setHits(nextHits);
    const nextRound = round + 1;
    window.setTimeout(() => {
      setFeedback(null);
      if (nextRound >= spec.rounds.length) {
        const score = nextHits.filter(Boolean).length;
        setDone(true);
        onDone(score >= spec.rounds.length - 1 ? 'win' : score >= Math.ceil(spec.rounds.length / 2) ? 'draw' : 'lose');
      } else {
        setRound(nextRound);
      }
    }, 1500);
  };

  return (
    <div className="duel">
      <div className="duel-bar" aria-hidden="true">
        {spec.rounds.map((_, i) => (
          <div key={i} className={`duel-pip ${i < hits.length ? (hits[i] ? 'on' : 'miss') : ''}`} />
        ))}
      </div>
      <div className="duel-tell" aria-live="polite">
        {feedback ?? r.tell}
      </div>
      <div className="duel-actions">
        {DUEL_ACTIONS.map((a) => (
          <button
            key={a.id}
            className="duel-btn"
            disabled={done || !!feedback}
            onClick={() => {
              sound.unlock();
              act(a.id);
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              <DuelIcon id={a.id} />
              {a.label}
            </span>
          </button>
        ))}
      </div>
      <p style={{ fontSize: 11, color: 'var(--salt-mute)', textAlign: 'center', marginTop: 10, fontStyle: 'italic' }}>
        Читайте стойку и отвечайте. Промах не убивает — но его запомнят.
      </p>
    </div>
  );
}

/* ------------------------------- Совет ------------------------------- */

function Council({ spec, state, onDone }: { spec: CouncilSpec; state: GameState; onDone: (won: boolean) => void }) {
  const [used, setUsed] = useState<string[]>([]);
  const [pinned, setPinned] = useState<string[]>([]);
  const votes = useMemo(() => {
    const map: Record<string, boolean | undefined> = {};
    spec.seats.forEach((seat) => {
      const usedLevers = used.filter((u) => spec.arguments.find((a) => a.id === u)?.lever === seat.lever);
      if (usedLevers.length >= 2) map[seat.id] = true;
      else if (usedLevers.length === 1) map[seat.id] = 'maybe' as unknown as boolean;
      else if (used.length >= 3) map[seat.id] = false;
    });
    return map;
  }, [spec, used]);

  const yes = spec.seats.filter((s) => votes[s.id] === true).length;
  const maybe = spec.seats.filter((s) => (votes[s.id] as unknown) === 'maybe').length;

  const arg = (id: string) => {
    const a = spec.arguments.find((x) => x.id === id);
    if (!a) return;
    sound.choice();
    const nextUsed = [...used, id];
    setUsed(nextUsed);
    setPinned(nextUsed);
    const yesCount = spec.seats.filter((seat) => nextUsed.filter((u) => spec.arguments.find((x) => x.id === u)?.lever === seat.lever).length >= 2).length;
    if (yesCount >= 3) {
      window.setTimeout(() => onDone(true), 600);
    } else if (nextUsed.length >= 4) {
      window.setTimeout(() => onDone(false), 600);
    }
  };

  return (
    <div className="council">
      <p style={{ margin: '0 0 12px', fontSize: 13.5, color: 'var(--salt-mute)', fontStyle: 'italic' }}>{spec.intro}</p>
      {spec.seats.map((seat) => (
        <div key={seat.id} className="seat" data-vote={votes[seat.id] === true ? 'yes' : votes[seat.id] === false ? 'no' : ''}>
          <div className="crest">
            <svg viewBox="0 0 40 46" width="30" height="34" aria-hidden="true">
              <path d="M20 2 L37 8 V24 C37 34 29 41 20 44 C11 41 3 34 3 24 V8Z" fill={HOUSES[seat.house].colors[0]} stroke={HOUSES[seat.house].colors[1]} strokeWidth="1.2" />
              <text x="20" y="25" textAnchor="middle" fontSize="9" letterSpacing="0.5" fill={HOUSES[seat.house].colors[1]} fontFamily="Georgia, serif">
                {HOUSES[seat.house].name.toUpperCase()}
              </text>
            </svg>
          </div>
          <div className="seat-body">
            <div className="seat-name">
              {seat.name}
              <span className="seat-tag">{seat.lever === 'gold' ? 'золото' : seat.lever === 'faith' ? 'вера' : 'страх'}</span>
            </div>
            <div className="seat-lean">
              {state.secrets.includes(seat.secret) ? `${seat.lean} Вы знаете, что им движет.` : seat.lean}
            </div>
          </div>
          {votes[seat.id] === true && <span className="vote">за</span>}
        </div>
      ))}
      <div className="rule" style={{ margin: '14px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-ui)', fontSize: 10, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--salt-mute)', padding: '8px 0' }}>
          <span>Голосов за: {yes}{maybe ? ` (+${maybe} колеблется)` : ''}</span>
          <span>Нужно 3</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {spec.arguments.map((a) => {
          const disabled = used.includes(a.id) || !meetCond(a.requires, state);
          return (
            <button
              key={a.id}
              className="choice"
              style={{ marginBottom: 0, opacity: disabled ? 0.4 : 1 }}
              disabled={disabled}
              onClick={() => arg(a.id)}
            >
              <div className="ct">
                {a.text}
                <span style={{ float: 'right', fontFamily: 'var(--font-ui)', fontSize: 9, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--gold-dim)' }}>
                  {a.lever === 'gold' ? 'золото' : a.lever === 'faith' ? 'вера' : 'страх'}
                </span>
              </div>
              <div className="cs" style={{ marginTop: 3 }}>
                Рычаг: {a.lever === 'gold' ? 'золото' : a.lever === 'faith' ? 'вера' : 'страх'} ·{' '}
                {pinned.filter((p) => spec.arguments.find((x) => x.id === p)?.lever === a.lever).length}/2
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------- Игровой экран ---------------------------- */

export function GameScreen({ api, muted, onToggleMute }: { api: GameApi; muted: boolean; onToggleMute: () => void }) {
  const { state, scene, toasts, pick, advance } = api;
  const [menu, setMenu] = useState(false);
  const storyRef = useRef<HTMLDivElement>(null);

  const lines: Line[] = useMemo(() => {
    if (!scene || !state) return [];
    return typeof scene.lines === 'function' ? scene.lines(state) : scene.lines;
  }, [scene, state]);

  const choices: Choice[] = useMemo(() => {
    if (!scene || !state) return [];
    const raw = typeof scene.choices === 'function' ? scene.choices(state) : scene.choices ?? [];
    return raw.filter((c) => {
      if (c.hidden && !meetCond(c.hidden, state)) return false;
      return true;
    });
  }, [scene, state]);

  useEffect(() => {
    // Прокрутка истории вниз при смене сцены, чтобы игрок видел свежий текст.
    const el = storyRef.current;
    if (el) el.scrollTop = 0;
  }, [scene?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(true);
      if (e.key === ' ' || e.key === 'Enter') advance();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advance]);

  const onStoryTap = useCallback(() => {
    if (!scene) return;
    if (scene.duel || scene.council) return;
    if (choices.length > 0) return;
    sound.page();
    advance();
  }, [advance, choices.length, scene]);

  if (!state || !scene) return null;

  const actLabel = scene.act === 0 ? 'Пролог' : `Акт ${['', 'I', 'II', 'III', 'IV'][scene.act]}`;

  const handleDuel = (result: 'win' | 'draw' | 'lose') => {
    const spec = scene.duel;
    if (!spec) return;
    const target = result === 'win' ? spec.winNext : result === 'draw' ? spec.drawNext ?? spec.loseNext : spec.loseNext;
    api.goTo(target);
  };

  const handleCouncil = (won: boolean) => {
    const spec = scene.council;
    if (!spec) return;
    // Победа Совета — важный флаг для концовок и дальнейших выборов.
    api.setFlag('councilWon', won);
    if (!won) api.setFlag('councilLost', true);
    api.goTo(won ? spec.winNext : spec.loseNext);
  };

  return (
    <div className="screen texture">
      <div className="hud">
        <button className="icon-btn" aria-label="Пауза" onClick={() => {
          sound.softTap();
          setMenu(true);
        }}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <rect x="3" y="2" width="3.4" height="12" fill="currentColor" />
            <rect x="9.6" y="2" width="3.4" height="12" fill="currentColor" />
          </svg>
        </button>
        <div className="hud-title">
          <div className="hud-act">
            <span className="hud-steps" aria-label={`Прогресс: акт ${scene.act} из 4`}>
              {[0, 1, 2, 3, 4].map((a) => (
                <i key={a} className={a < scene.act ? 'done' : a === scene.act ? 'now' : ''} />
              ))}
            </span>
            {actLabel} · {scene.title}
          </div>
          <div className="hud-place">
            {scene.place}
            {scene.time ? ` · ${scene.time}` : ''}
          </div>
        </div>
        <button className="icon-btn" aria-label={muted ? 'Включить звук' : 'Отключить звук'} onClick={onToggleMute}>
          <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M3 8h3l4-3v10l-4-3H3z" fill="currentColor" stroke="none" />
            {muted ? <path d="M13 7.5l4 5M17 7.5l-4 5" /> : <path d="M13 6.6a4.6 4.6 0 010 6.8M15.4 4.6a7.6 7.6 0 010 10.8" />}
          </svg>
        </button>
        <button className="icon-btn" aria-label="Дневник" onClick={() => {
          sound.softTap();
          api.setScreen('journal');
        }}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d="M2.5 2.5h5.2v11H2.5zM8.3 2.5h5.2v11H8.3z" />
            <path d="M4 5.4h2.2M4 7.8h2.2M9.8 5.4h2.2M9.8 7.8h2.2" />
          </svg>
        </button>
      </div>

      <div className="stats">
        {(['influence', 'honor', 'fear', 'salt'] as const).map((k) => (
          <div className="stat" key={k} title={STAT_HINTS[k]}>
            {api.deltas[k] && (
              <span key={api.deltas[k]!.seq} className={`stat-delta ${api.deltas[k]!.value > 0 ? 'up' : 'down'}`}>
                {api.deltas[k]!.value > 0 ? '+' : ''}
                {api.deltas[k]!.value}
              </span>
            )}
            <div className="stat-label">
              <span>{STAT_LABELS[k]}</span>
              <span style={{ color: 'var(--salt-dim)' }}>{state.stats[k]}</span>
            </div>
            <div className="stat-bar">
              <div
                className="stat-fill"
                style={{
                  width: `${(state.stats[k] / STAT_MAX[k]) * 100}%`,
                  background:
                    k === 'salt'
                      ? 'linear-gradient(90deg,#7fa3b0,#c9a961)'
                      : k === 'fear'
                        ? 'linear-gradient(90deg,#6b2a26,#c96b3a)'
                        : k === 'honor'
                          ? 'linear-gradient(90deg,#6f8f6a,#c9cfa3)'
                          : 'linear-gradient(90deg,#8f7743,#c9a961)',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="stage">
        <SceneArt art={scene.art} />
        <div className="scene-title">
          <div className="meta">
            {actLabel} · {scene.place}
          </div>
          <h2>{scene.title}</h2>
        </div>

        <div className="story scroll" ref={storyRef} onClick={onStoryTap} role="button" tabIndex={0} aria-label="Продолжить историю">
          <div className="story-scroll">
            {lines.map((l, i) => (
              <LineView key={`${scene.id}-${i}`} line={l} i={i} />
            ))}

          </div>
        </div>

        {!scene.duel && !scene.council && choices.length === 0 && toasts.length === 0 && (
          <div className="tap-hint">
            <svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M6 1v12M2 9l4 4 4-4" />
            </svg>
            Коснитесь, чтобы продолжить
          </div>
        )}
      </div>

      {(scene.duel || scene.council) && (
        <div className="choices" style={{ maxHeight: '58%' }}>
          {scene.duel && <Duel key={`${scene.id}-duel`} spec={scene.duel} onDone={handleDuel} />}
          {scene.council && <Council key={`${scene.id}-council`} spec={scene.council} state={state} onDone={handleCouncil} />}
        </div>
      )}

      {!scene.duel && !scene.council && choices.length > 0 && (
        <div className="choices">
          {choices.map((c, idx) => {
            const ok = meetCond(c.requires, state);
            return (
              <button
                key={c.id}
                className={`choice ${ok ? '' : 'locked'}`}
                data-tone={c.tone}
                style={{ animationDelay: `${idx * 55}ms` }}
                disabled={!ok}
                onClick={() => {
                  if (!ok) return;
                  sound.unlock();
                  sound.choice();
                  pick(c.id);
                }}
              >
                <div className="ct">{c.text}</div>
                {c.sub && <div className="cs">{c.sub}</div>}
                {!ok && c.lockedHint && (
                  <div className="lock">
                    <svg width="10" height="11" viewBox="0 0 10 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true" style={{ marginRight: 5, verticalAlign: '-1px' }}>
                      <rect x="1.5" y="5" width="7" height="6" rx="1" />
                      <path d="M3.2 5V3.4a1.8 1.8 0 013.6 0V5" />
                    </svg>
                    {c.lockedHint}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      <ToastStack toasts={toasts} />

      {menu && <PauseMenu api={api} onClose={() => setMenu(false)} />}
    </div>
  );
}

function ToastStack({ toasts }: { toasts: GameApi['toasts'] }) {
  if (!toasts.length) return null;
  return (
    <div className="toasts" aria-live="polite">
      {toasts
        .filter((t) => t.kind !== 'stat')
        .map((t) => (
          <div key={t.id} className={`toast ${t.kind === 'secret' ? 'secret' : ''}`}>
            {t.text}
          </div>
        ))}
    </div>
  );
}

function PauseMenu({ api, onClose }: { api: GameApi; onClose: () => void }) {
  const [settings, setSettings] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  return (
    <>
      <div className="overlay" role="dialog" aria-modal="true" aria-label="Пауза">
        <div className="sheet">
          <h3>Пауза</h3>
          <div className="menu">
            <button className="btn primary" onClick={onClose}>
              Вернуться к истории
            </button>
            <button className="btn" onClick={() => setSaveOpen(true)}>
              Сохранить / загрузить
            </button>
            <button className="btn ghost" onClick={() => { api.setScreen('codex'); onClose(); }}>
              Кодекс мира
            </button>
            <button className="btn ghost" onClick={() => { api.setScreen('journal'); onClose(); }}>
              Дневник и летопись
            </button>
            <button className="btn ghost" onClick={() => setSettings(true)}>
              Настройки и управление
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                api.exitToTitle();
                onClose();
              }}
            >
              В главное меню
            </button>
          </div>
          <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--salt-mute)', marginTop: 16 }}>
            Прогресс сохраняется автоматически на каждом шаге
          </p>
        </div>
      </div>
      {settings && <SettingsSheet inGame onClose={() => setSettings(false)} />}
      {saveOpen && <SaveSheet api={api} onClose={() => setSaveOpen(false)} />}
    </>
  );
}

