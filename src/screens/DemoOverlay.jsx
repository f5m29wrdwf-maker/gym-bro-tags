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
  const root = useRef(null);
  const gesture = useRef(null);

  useEffect(() => {
    if (!exId) return;
    // Listen on the whole document while the demo is open: the pop-up covers the
    // screen, and this still hears the finger if iOS re-targets the touch.
    const doc = document;
    const opt = { capture: true, passive: false };
    const ts = (e) => e.touches.length === 1 && gesture.current.start(e.touches[0].clientY);
    const tm = (e) => {
      if (e.touches.length !== 1) return;
      if (gesture.current.move(e.touches[0].clientY)) e.preventDefault(); // stop Safari from scrolling/cancelling
    };
    const te = () => gesture.current.end();
    const tc = () => gesture.current.cancel();
    doc.addEventListener('touchstart', ts, opt);
    doc.addEventListener('touchmove', tm, opt);
    doc.addEventListener('touchend', te, opt);
    doc.addEventListener('touchcancel', tc, opt);
    return () => {
      doc.removeEventListener('touchstart', ts, opt);
      doc.removeEventListener('touchmove', tm, opt);
      doc.removeEventListener('touchend', te, opt);
      doc.removeEventListener('touchcancel', tc, opt);
    };
  }, [exId]);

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

  // Swipe gesture. Fingers use native touch events (iPhone Safari cancels pointer
  // events mid-swipe); the mouse uses pointer events.
  const start = (y) => {
    if (leaving) return;
    drag.current = { y0: y, y, t: performance.now() };
    moved.current = false;
  };
  const move = (y) => {
    if (!drag.current) return false;
    drag.current.y = y;
    const d = y - drag.current.y0;
    if (Math.abs(d) > 8) moved.current = true;
    // Far enough: close right away instead of waiting for the finger to lift
    // (iPhone doesn't always tell us when it lifts).
    if (Math.abs(d) > 100) {
      drag.current = null;
      close(d < 0 ? -1 : 1);
      return true;
    }
    setDy(d);
    return true;
  };
  const end = () => {
    if (!drag.current) return;
    const y = drag.current.y;
    const d = y - drag.current.y0;
    const v = d / Math.max(1, performance.now() - drag.current.t);
    drag.current = null;
    if (Math.abs(d) > 70 || (Math.abs(d) > 25 && Math.abs(v) > 0.4)) close(d < 0 ? -1 : 1);
    else setDy(0);
  };
  // iOS cancels the touch when the system grabs the swipe (e.g. pulling down from the
  // top edge opens Notification Center). Count that as a swipe instead of snapping back.
  const cancel = () => {
    const g = drag.current;
    if (!g) return;
    const d = g.y - g.y0;
    drag.current = null;
    if (g.y0 < window.innerHeight * 0.25 || Math.abs(d) > 15) close(d < 0 ? -1 : 1);
    else setDy(0);
  };
  gesture.current = { start, move, end, cancel };

  const isMouse = (e) => e.pointerType === 'mouse';
  const onDown = (e) => isMouse(e) && start(e.clientY);
  const onMove = (e) => {
    if (!isMouse(e) || !drag.current) return;
    if (!moved.current && Math.abs(e.clientY - drag.current.y0) > 8) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
    move(e.clientY);
  };
  const onUp = (e) => {
    if (!isMouse(e) || !drag.current) return;
    drag.current.y = e.clientY;
    end();
  };
  const onCancel = (e) => isMouse(e) && cancel();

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
      ref={root}
      className="demo-overlay"
      role="dialog"
      aria-label={`${ex.name} demo`}
      style={style}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onCancel}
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
      <div className="do-hint">Swipe up or down anywhere to close</div>
    </div>
  );
}
