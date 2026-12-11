import { useEffect, useState } from 'react';
import { deleteSlot, listSlots, loadSlot } from '../game/storage';
import { sound } from '../game/audio';
import type { GameApi } from '../game/useGame';
import { ACT_NAMES } from '../game/format';

/** Ручные сохранения: три именованных слота игрока плюс автосейв. */
export function SaveSheet({ api, onClose }: { api: GameApi; onClose: () => void }) {
  const [slots, setSlots] = useState(() => listSlots());
  const [names, setNames] = useState<Record<string, string>>({});
  // Своя кнопка «назад»: системный Back тоже должен закрывать именно этот лист.
  useEffect(() => {
    const onBack = () => onClose();
    window.addEventListener('ln-back', onBack);
    return () => window.removeEventListener('ln-back', onBack);
  }, [onClose]);

  const refresh = () => setSlots(listSlots());

  return (
    <div className="overlay overlay-top" role="dialog" aria-modal="true" aria-label="Сохранения">
      <div className="sheet">
        <h3>Сохранения</h3>
        <p style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--salt-mute)', marginTop: -8, marginBottom: 18 }}>
          Автосохранение уже работает. Слоты — для развилок, к которым хочется вернуться.
        </p>

        <button
          className="btn primary"
          style={{ width: '100%', marginBottom: 16 }}
          onClick={() => {
            const name = names['new']?.trim() || `Мера ${slots.length + 1}`;
            sound.choice();
            api.saveManual(name);
            refresh();
            setNames((p) => ({ ...p, new: '' }));
          }}
        >
          Сохранить в новый слот
        </button>

        {slots.length === 0 && <p className="empty">Слотов пока нет.</p>}

        {slots.map((s) => (
          <div key={s.id} style={{ marginBottom: 10 }}>
            <div className="slot" style={{ marginBottom: 4 }}>
              <div className="slot-body">
                <div className="slot-name">{s.name}</div>
                <div className="slot-meta">
                  {ACT_NAMES[s.act] ?? 'Пролог'} · {s.sceneTitle} ·{' '}
                  {new Date(s.savedAt).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <button
                className="btn ghost"
                style={{ minHeight: 36, padding: '6px 12px', fontSize: 11 }}
                onClick={() => {
                  const state = loadSlot(s.id);
                  if (state) {
                    sound.choice();
                    api.loadFrom(state);
                    onClose();
                  }
                }}
              >
                Загрузить
              </button>
              <button
                className="icon-btn"
                aria-label={`Удалить ${s.name}`}
                style={{ width: 34, height: 34 }}
                onClick={() => {
                  sound.bad();
                  deleteSlot(s.id);
                  refresh();
                }}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                  <path d="M2 2l8 8M10 2l-8 8" />
                </svg>
              </button>
            </div>
          </div>
        ))}

        <input
          value={names['new'] ?? ''}
          onChange={(e) => setNames((p) => ({ ...p, new: e.target.value.slice(0, 24) }))}
          placeholder="Название нового слота"
          aria-label="Название нового слота"
          style={{
            width: '100%',
            padding: '11px 12px',
            marginTop: 4,
            background: 'rgba(232,226,212,0.04)',
            border: '1px solid rgba(232,226,212,0.12)',
            color: 'var(--salt)',
            fontFamily: 'inherit',
            fontSize: 14,
          }}
        />

        <button className="btn ghost" style={{ width: '100%', marginTop: 16 }} onClick={onClose}>
          Назад к истории
        </button>
      </div>
    </div>
  );
}
