import { useMemo, useState } from 'react';
import { CODEX, type CodexCategory } from '../game/story/codex';
import { CHARACTERS } from '../game/story/characters';
import { STAT_HINTS, STAT_LABELS, STAT_MAX } from '../game/format';
import { sound } from '../game/audio';
import type { GameApi } from '../game/useGame';

const CATEGORIES: CodexCategory[] = ['Места', 'Дома', 'Вера', 'Люди', 'Иное', 'Хроники'];

/** Кодекс мира: только то, что героиня действительно узнала. */
export function CodexScreen({ api, onClose }: { api: GameApi; onClose: () => void }) {
  const [tab, setTab] = useState<CodexCategory>('Места');
  const [expanded, setExpanded] = useState<string | null>(null);
  const state = api.state;

  const known = useMemo(() => new Set(state?.codex ?? []), [state?.codex]);
  const entries = CODEX.filter((e) => e.category === tab);
  const total = CODEX.length;
  const found = CODEX.filter((e) => known.has(e.id)).length;

  return (
    <div className="screen texture">
      <div className="page-head">
        <button className="icon-btn" aria-label="Назад" onClick={() => { sound.softTap(); onClose(); }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M10 3L5 8l5 5" />
          </svg>
        </button>
        <h1>Кодекс</h1>
        <span className="kicker" style={{ letterSpacing: '0.14em' }}>
          {found}/{total}
        </span>
      </div>

      <div className="tabs" role="tablist">
        {CATEGORIES.map((c) => (
          <button key={c} className="tab" role="tab" aria-selected={tab === c} onClick={() => { sound.softTap(); setTab(c); }}>
            {c}
          </button>
        ))}
      </div>

      <div className="scroll" style={{ flex: 1 }}>
        {tab === 'Люди' && (
          <div style={{ paddingTop: 6 }}>
            {Object.values(CHARACTERS).map((ch) => {
              const unlocked = known.has(`char_${ch.id}`) || known.size > 3;
              return (
                <div key={ch.id} className={`entry ${unlocked ? '' : 'locked'}`} onClick={() => unlocked && setExpanded(expanded === ch.id ? null : ch.id)}>
                  <h4>
                    {unlocked ? ch.name : ch.title}
                    {ch.epithet && unlocked && <span className="cat">{ch.epithet}</span>}
                  </h4>
                  <p>{unlocked ? ch.role : 'Вы ещё не знаете, кто это. Или не хотите знать.'}</p>
                </div>
              );
            })}
          </div>
        )}

        {tab !== 'Люди' &&
          entries.map((e) => {
            const unlocked = known.has(e.id);
            const open = expanded === e.id;
            return (
              <div
                key={e.id}
                className={`entry ${unlocked ? '' : 'locked'}`}
                onClick={() => unlocked && setExpanded(open ? null : e.id)}
                role={unlocked ? 'button' : undefined}
                tabIndex={unlocked ? 0 : undefined}
              >
                <h4>
                  {unlocked ? e.title : 'Запись не открыта'}
                  <span className="cat">{e.category}</span>
                </h4>
                {unlocked ? (
                  <>
                    <p>{open ? e.body[0] : `${e.body[0].slice(0, 78)}…`}</p>
                    {open && e.body.slice(1).map((b, i) => <p key={i}>{b}</p>)}
                    {e.body.length > 1 && (
                      <span className="kicker" style={{ color: 'var(--gold-dim)' }}>
                        {open ? 'свернуть' : 'читать далее'}
                      </span>
                    )}
                  </>
                ) : (
                  <p>Откроется по ходу истории.</p>
                )}
              </div>
            );
          })}
      </div>

      <div style={{ flex: 'none', borderTop: '1px solid rgba(232,226,212,0.08)', padding: '10px 16px calc(var(--safe-bottom) + 12px)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {(['influence', 'honor', 'fear', 'salt'] as const).map((k) => (
            <div key={k} style={{ border: '1px solid rgba(232,226,212,0.1)', padding: '7px 10px' }}>
              <div className="stat-label">
                <span>{STAT_LABELS[k]}</span>
                <span style={{ color: 'var(--gold)' }}>
                  {state?.stats[k] ?? 0}/{STAT_MAX[k]}
                </span>
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--salt-mute)', marginTop: 3, lineHeight: 1.4 }}>{STAT_HINTS[k]}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
