// Small bar at the bottom for quick outcomes, mostly "Removed · Undo".
// Stays 5 s, pauses while touched, max 3 on screen.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Undo2 } from 'lucide-react';

let toasts = [];
let nextId = 1;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

export function toast(text, { undo } = {}) {
  toasts = [...toasts, { id: nextId++, text, undo }].slice(-3);
  emit();
}
const dismiss = (id) => {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
};

function Item({ t }) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return;
    const h = setTimeout(() => dismiss(t.id), 5000);
    return () => clearTimeout(h);
  }, [held, t.id]);
  return (
    <div className="toast" role="status" onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}>
      <span>{t.text}</span>
      {t.undo && (
        <button
          className="toast-act"
          onClick={() => {
            t.undo();
            dismiss(t.id);
          }}
        >
          <Undo2 size={16} strokeWidth={2} aria-hidden="true" /> Undo
        </button>
      )}
    </div>
  );
}

export function Toaster({ inWorkout }) {
  const list = useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => toasts);
  if (!list.length) return null;
  return (
    <div className={`toaster ${inWorkout ? 'in-workout' : ''}`} aria-live="polite">
      {list.map((t) => (
        <Item key={t.id} t={t} />
      ))}
    </div>
  );
}
