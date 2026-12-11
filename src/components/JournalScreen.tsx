import { useMemo, useState } from 'react';
import { SECRETS } from '../game/story/codex';
import { CHARACTERS, HOUSES } from '../game/story/characters';
import { BRANCH_SCENES } from '../game/story/scenes';
import { SCENES } from '../game/story/scenes';
import { sound } from '../game/audio';
import type { GameApi } from '../game/useGame';

/**
 * Дневник: тайны, которые знает героиня, её клятвы и летопись решений.
 * Здесь же — «следы» непройденных развилок без спойлеров.
 */
/** Миниатюра гербовых цветов дома — без внешних картинок. */
function CrestSmall({ colors }: { colors: [string, string] }) {
  return (
    <svg viewBox="0 0 40 46" width={26} height={30} aria-hidden="true" style={{ flex: 'none' }}>
      <path d="M20 2 L37 8 V24 C37 34 29 41 20 44 C11 41 3 34 3 24 V8Z" fill={colors[0]} stroke={colors[1]} strokeWidth="1.4" />
    </svg>
  );
}

export function JournalScreen({ api, onClose }: { api: GameApi; onClose: () => void }) {
  const [tab, setTab] = useState<'secrets' | 'trail' | 'people' | 'branches'>('secrets');
  const state = api.state;

  const visited = useMemo(() => new Set(state?.visited ?? []), [state?.visited]);
  const picked = useMemo(() => new Set(state?.picked ?? []), [state?.picked]);

  const branches = useMemo(
    () =>
      BRANCH_SCENES.map((b) => {
        const scene = SCENES[b.id];
        const seen = !!scene && visited.has(b.id);
        const choices = scene ? (typeof scene.choices === 'function' ? [] : scene.choices ?? []) : [];
        const taken = choices.filter((c) => picked.has(c.id)).length;
        return { ...b, seen, total: choices.length, taken };
      }),
    [picked, visited]
  );

  return (
    <div className="screen texture">
      <div className="page-head">
        <button className="icon-btn" aria-label="Назад" onClick={() => { sound.softTap(); onClose(); }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M10 3L5 8l5 5" />
          </svg>
        </button>
        <h1>Дневник</h1>
        <span className="kicker" style={{ letterSpacing: '0.14em' }}>
          {state?.secrets.length ?? 0} тайн
        </span>
      </div>

      <div className="tabs" role="tablist">
        {(
          [
            ['secrets', 'Тайны'],
            ['trail', 'Летопись'],
            ['people', 'Дома'],
            ['branches', 'Развилки'],
          ] as const
        ).map(([k, label]) => (
          <button key={k} className="tab" role="tab" aria-selected={tab === k} onClick={() => { sound.softTap(); setTab(k); }}>
            {label}
          </button>
        ))}
      </div>

      <div className="scroll" style={{ flex: 1 }}>
        {tab === 'secrets' &&
          (state && state.secrets.length > 0 ? (
            state.secrets.map((id) => {
              const sec = SECRETS[id];
              if (!sec) return null;
              return (
                <div key={id} className="entry">
                  <h4>
                    {sec.title}
                    <span className="cat">тайна</span>
                  </h4>
                  <p>{sec.text}</p>
                </div>
              );
            })
          ) : (
            <p className="empty">Вы пока ничего не поняли до конца. Это нормально — зима только началась.</p>
          ))}

        {tab === 'trail' && (
          <>
            {state && state.trail.length > 0 && (
              <div className="trail-summary">
                Пройдено сцен: {state.visited.length}. Сейчас: {state.place}.
              </div>
            )}
            {state && state.log.length > 0 ? (
              [...state.log].reverse().map((l, i) => (
                <div key={i} className="trail-row">
                  <span className="trail-icon">◆</span>
                  <span className="trail-text">{l.text}</span>
                </div>
              ))
            ) : (
              <p className="empty">Летопись пуста. Первое решение ещё впереди.</p>
            )}
            {state && state.trail.length > 0 && (
              <>
                <div className="kicker" style={{ padding: '16px 16px 8px' }}>
                  Главы
                </div>
                {state.trail.map((t, i) => (
                  <div key={i} className="trail-row">
                    <span className="trail-icon">{String(i + 1).padStart(2, '0')}</span>
                    <span className="trail-text">{t}</span>
                  </div>
                ))}
              </>
            )}
          </>
        )}

        {tab === 'people' && (
          <>
            {Object.values(HOUSES)
              .filter((h) => h.sigil !== 'none')
              .map((h) => (
                <div key={h.name} className="house-row">
                  <CrestSmall colors={h.colors} />
                  <div className="house-body">
                    <h4>
                      Дом {h.name}
                      <span>{h.motto}</span>
                    </h4>
                    <div className="house-swatches">
                      <i className="house-swatch" style={{ background: h.colors[0] }} />
                      <i className="house-swatch" style={{ background: h.colors[1] }} />
                    </div>
                  </div>
                </div>
              ))}
            <div className="entry">
              <h4>Ваши люди</h4>
              <p>
                {Object.values(CHARACTERS)
                  .filter((c) => state?.flags.kidsInHouse && (c.id === 'tess' || c.id === 'ill'))
                  .map((c) => c.name)
                  .join(', ') || 'Под вашей крышей пока только соль.'}
              </p>
            </div>
          </>
        )}

        {tab === 'branches' && (
          <>
            <p style={{ padding: '14px 18px 4px', fontSize: 12.5, color: 'var(--salt-mute)', fontStyle: 'italic', margin: 0 }}>
              Дороги, которые вы прошли, и те, что остались в стороне. Без спойлеров — только намёки.
            </p>
            <ul className="branch-list" style={{ padding: '0 18px' }}>
              {branches.map((b) => (
                <li key={b.id} className={b.seen ? 'seen' : ''}>
                  <span className="mark">{b.seen ? '◆' : '◇'}</span>
                  <span>
                    {b.hint}
                    {b.seen && b.total > 0 && (
                      <span style={{ display: 'block', color: 'var(--salt-mute)', fontSize: 11.5, marginTop: 2 }}>
                        выбрано {b.taken} из {b.total} путей
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
