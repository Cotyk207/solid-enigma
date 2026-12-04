import { useToasts } from '../lib/toast';

export default function Toaster() {
  const toasts = useToasts();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[70] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="toast-in glass-strong max-w-md rounded-2xl px-5 py-3 text-center text-sm font-bold shadow-2xl"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
