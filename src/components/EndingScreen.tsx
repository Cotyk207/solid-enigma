import { useMemo } from 'react';
import { ENDINGS, ENDING_ORDER } from '../game/story/endings';
import { BRANCH_SCENES, SCENES } from '../game/story/scenes';
import { listEndings } from '../game/storage';
import { SceneArt } from '../game/art/Art';
import { ACT_NAMES } from '../game/format';
import { sound } from '../game/audio';
import type { GameApi } from '../game/useGame';

/** Финальный экран: концовка, статистика, подсказки о других путях. */
export function EndingScreen({ api }: { api: GameApi }) {
  const state = api.state;
  const endingId = api.pendingEnding ?? state?.finishedEnding ?? 'salt_throne';
  const ending = ENDINGS[endingId] ?? ENDINGS.salt_throne;
  const opened = listEndings();

  const branches = useMemo(() => {
    const visited = new Set(state?.visited ?? []);
    const picked = new Set(state?.picked ?? []);
    return BRANCH_SCENES.map((b) => {
      const scene = SCENES[b.id];
      const seen = !!scene && visited.has(b.id);
      const choices = scene ? (typeof scene.choices === 'function' ? [] : scene.choices ?? []) : [];
      return { ...b, seen, total: choices.length, taken: choices.filter((c) => picked.has(c.id)).length };
    });
  }, [state?.picked, state?.visited]);

  const seen = branches.filter((b) => b.seen).length;
  const minutes = state ? Math.max(1, Math.round((Date.now() - state.startedAt) / 60000)) : 1;

  return (
    <div className="screen ending-screen texture">
      <div style={{ position: 'absolute', inset: 0, opacity: 0.55 }}>
        <SceneArt art={ending.art} />
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(8,7,6,0.72) 0%, rgba(8,7,6,0.9) 45%, #080706 100%)',
        }}
      />

      <div className="ending-body">
        <div className="ending-title rise">
          <div className="kicker">{ending.grim ? 'Мрачный финал' : 'Финал'} · {opened.length} из {ENDING_ORDER.length} открыто</div>
          <h1>{ending.title}</h1>
          <div className="sub">{ending.subtitle}</div>
        </div>

        <div className="rule" style={{ margin: '18px 0 22px' }} />

        <div className="rise">
          {ending.lines.map((l, i) => {
            if (l.t === 'say') {
              return (
                <p key={i} className="line" style={{ fontStyle: 'italic' }}>
                  «{l.text}»
                </p>
              );
            }
            if (l.t === 'think') {
              return (
                <p key={i} className="line think">
                  {l.text}
                </p>
              );
            }
            if (l.t === 'beat') {
              return (
                <p key={i} className="line beat">
                  {l.text}
                </p>
              );
            }
            return (
              <p key={i} className="line p">
                {(l as { text: string }).text}
              </p>
            );
          })}
        </div>

        <div className="ending-stats">
          <div className="ending-stat">
            <div className="k">Время в долине</div>
            <div className="v">{minutes} мин</div>
          </div>
          <div className="ending-stat">
            <div className="k">Тайн раскрыто</div>
            <div className="v">{state?.secrets.length ?? 0}</div>
          </div>
          <div className="ending-stat">
            <div className="k">Статей в кодексе</div>
            <div className="v">{state?.codex.length ?? 0}</div>
          </div>
          <div className="ending-stat">
            <div className="k">Развилок пройдено</div>
            <div className="v">
              {seen}/{branches.length}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 8 }}>
          <div className="kicker" style={{ marginBottom: 6 }}>
            Ваша мера на конец зимы
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['influence', 'honor', 'fear', 'salt'] as const).map((k) => (
              <div key={k} style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontSize: 20, color: 'var(--gold)' }}>{state?.stats[k] ?? 0}</div>
                <div className="kicker" style={{ fontSize: 8 }}>
                  {k === 'influence' ? 'влияние' : k === 'honor' ? 'честь' : k === 'fear' ? 'страх' : 'соль'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rule" style={{ margin: '26px 0 16px' }} />

        <div className="kicker" style={{ marginBottom: 4 }}>
          Пути, которых вы не прошли
        </div>
        <ul className="branch-list">
          {branches
            .filter((b) => !b.seen || b.taken < b.total)
            .slice(0, 7)
            .map((b) => (
              <li key={b.id} className={b.seen ? 'seen' : ''}>
                <span className="mark">{b.seen ? '◆' : '◇'}</span>
                <span>{b.hint}</span>
              </li>
            ))}
        </ul>

        <div style={{ padding: '6px 0 10px', textAlign: 'center', fontSize: 12, color: 'var(--salt-mute)', fontStyle: 'italic' }}>
          Зима закончилась. Другая — начнётся, если вы решите иначе.
        </div>
      </div>

      <div className="bottom-bar">
        <button
          className="btn primary"
          onClick={() => {
            sound.unlock().then(() => sound.good());
            api.restart();
          }}
        >
          Новый забег
        </button>
        <button
          className="btn ghost"
          style={{ flex: '0 0 40%' }}
          onClick={() => {
            sound.softTap();
            api.setScreen('journal');
          }}
        >
          Летопись
        </button>
        <button
          className="btn ghost"
          style={{ flex: '0 0 22%', padding: '12px 8px' }}
          aria-label="В главное меню"
          onClick={() => {
            sound.softTap();
            api.exitToTitle();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="M3 9.5L10 3l7 6.5" />
            <path d="M5 9v8h10V9" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export { ACT_NAMES };
