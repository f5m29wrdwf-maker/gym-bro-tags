import { useEffect, useMemo, useRef, useState } from 'react';
import { TagsStage } from '../tags/TagsStage.jsx';
import { usePhotoPack, photoReact } from '../tags/photoPack.js';
import { getExercise } from '../data/exercises.js';

const KIND = {
  note: { label: '🎬 Heads up', pose: 'point' },
  tip: { label: '✅ Form tip', pose: 'thumbsUp' },
  step: { label: '👣 Step', pose: 'point' },
  bad: { label: '🚫 Don’t do this', pose: 'facepalm' },
  end: { label: '💪 That’s it', pose: 'flex' },
};

export function coachTips(ex) {
  const t = [];
  if (ex.demoNote) t.push({ k: 'note', text: ex.demoNote });
  (ex.cues || []).forEach((text) => t.push({ k: 'tip', text }));
  (ex.steps || []).forEach((text) => t.push({ k: 'step', text }));
  (ex.mistakes || []).forEach((text) => t.push({ k: 'bad', text }));
  if (!t.length) t.push({ k: 'tip', text: 'Control the weight, full range of motion, zero ego. You know the drill.' });
  t.push({ k: 'end', text: 'Now go do it right. Tap me to start over.' });
  return t;
}

// Full-screen demo: drawn animation + Tags coaching in a bubble. Close with ✕ or a swipe up/down.
export default function DemoOverlay({ exId, onClose }) {
  const ex = exId ? getExercise(exId) : null;
  const pack = usePhotoPack();
  const tips = useMemo(() => (ex ? coachTips(ex) : []), [exId]);
  const [i, setI] = useState(0);
  const [dy, setDy] = useState(0);
  const [leaving, setLeaving] = useState(0); // -1 up, 1 down
  const drag = useRef(null);
  const moved = useRef(false);

  useEffect(() => {
    setI(0);
    setDy(0);
    setLeaving(0);
    if (exId) photoReact('point');
  }, [exId]);

  useEffect(() => {
    if (!exId) return;
    const onKey = (e) => e.key === 'Escape' && close(0);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [exId]);

  if (!ex) return null;

  function close(dir) {
    if (!dir) return onClose();
    setLeaving(dir);
    setTimeout(onClose, 240);
  }

  const next = () => {
    const n = (i + 1) % tips.length;
    setI(n);
    photoReact(KIND[tips[n].k].pose);
  };

  const onDown = (e) => {
    if (leaving) return;
    drag.current = { y: e.clientY, t: performance.now() };
    moved.current = false;
  };
  const onMove = (e) => {
    if (!drag.current) return;
    const d = e.clientY - drag.current.y;
    if (Math.abs(d) > 8 && !moved.current) {
      moved.current = true;
      // Keep tracking even if the finger leaves the screen edge.
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
    setDy(d);
  };
  const onUp = (e) => {
    if (!drag.current) return;
    const d = e.clientY - drag.current.y;
    const v = d / Math.max(1, performance.now() - drag.current.t);
    drag.current = null;
    if (Math.abs(d) > 110 || (Math.abs(d) > 30 && Math.abs(v) > 0.6)) close(d < 0 ? -1 : 1);
    else setDy(0);
  };

  const tip = tips[i];
  const k = KIND[tip.k];
  const nOf = tips.filter((t) => t.k === tip.k);
  const pos = nOf.indexOf(tip) + 1;
  const photoCoach = !!pack;
  const hasDemo = !!ex.demo;

  const style = leaving
    ? { transform: `translateY(${leaving * 110}%)`, opacity: 0.4, transition: 'transform 0.24s ease-in, opacity 0.24s' }
    : dy
    ? { transform: `translateY(${dy}px)`, opacity: Math.max(0.5, 1 - Math.abs(dy) / 600) }
    : { transform: 'translateY(0)', transition: 'transform 0.2s ease-out' };

  return (
    <div
      className="demo-overlay"
      role="dialog"
      aria-label={`${ex.name} demo`}
      style={style}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onClickCapture={(e) => {
        if (moved.current) {
          e.stopPropagation();
          e.preventDefault();
          moved.current = false;
        }
      }}
    >
      <header className="do-head">
        <div className="do-grab" />
        <h2>{ex.name}</h2>
        <button className="do-x" onClick={() => close(0)} aria-label="Close demo">
          ✕
        </button>
      </header>

      {hasDemo ? (
        <div className="do-demo">
          <TagsStage mode="demo" demo={ex.demo} showBubble={false} className="do-stage" onTap={next} />
        </div>
      ) : (
        <p className="do-nodemo muted small">No animation for this one yet. Tags will walk you through it.</p>
      )}

      <div className={`do-coach ${hasDemo ? '' : 'big'}`}>
        <div className="do-tags">
          {photoCoach ? (
            <TagsStage mode="coach" showBubble={false} onTap={next} className="do-coach-stage" />
          ) : hasDemo ? (
            <button className="do-tags-badge" onClick={next} aria-label="Next tip">
              💪
            </button>
          ) : (
            <TagsStage mode="hero" showBubble={false} onTap={next} className="do-coach-stage" />
          )}
        </div>
        <button className="do-bubble" onClick={next} aria-label="Next tip">
          <span className="do-bubble-k">
            {k.label}
            {tip.k !== 'end' && nOf.length > 1 ? ` ${pos}/${nOf.length}` : ''}
          </span>
          <span key={i} className="do-bubble-t">
            {tip.text}
          </span>
          <span className="do-bubble-more">
            {i + 1}/{tips.length} · tap for {i === tips.length - 1 ? 'the start' : 'next'} ›
          </span>
        </button>
      </div>
      <div className="do-hint">Swipe up or down to close</div>
    </div>
  );
}
