import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getEngine } from './engine.js';
import { quip } from '../logic/quips.js';
import { getState } from '../store.js';

// ---- engine access (WebGL can fail on very old devices; then Tags is text-only) ----
let engine = null;
let engineFailed = false;
export function tagsEngine() {
  if (engine || engineFailed) return engine;
  try {
    engine = getEngine();
    const eye = getState().profile?.eyeColor;
    if (eye) engine.setEyeColor(eye);
  } catch (e) {
    console.warn('3D unavailable', e);
    engineFailed = true;
  }
  return engine;
}

// ---- speech bubble bus ----
let bubble = null;
let bubbleTimer = null;
const bubbleSubs = new Set();
const emit = () => bubbleSubs.forEach((f) => f());

export function say(kindOrText, { raw = false, reaction, ms } = {}) {
  const savage = getState().profile?.savage !== false;
  const q = raw ? { text: kindOrText, reaction } : quip(kindOrText, savage);
  bubble = { text: q.text, id: Math.random() };
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => {
    bubble = null;
    emit();
  }, ms || Math.max(3200, q.text.length * 70));
  emit();
  const e = tagsEngine();
  if (e) {
    if (reaction || q.reaction) e.react(reaction || q.reaction);
    e.talk(Math.min(2.4, 0.6 + q.text.length * 0.03));
  }
}

export function hush() {
  bubble = null;
  emit();
}

export function useBubble() {
  return useSyncExternalStore(
    (f) => {
      bubbleSubs.add(f);
      return () => bubbleSubs.delete(f);
    },
    () => bubble
  );
}

// ---- host stack: the single canvas lives in the most recently mounted stage ----
const stack = [];
function activate() {
  const e = tagsEngine();
  const top = stack.at(-1);
  if (!e || !top) return;
  e.mount(top.el, top.mode);
  if (top.demo) e.playDemo(top.demo);
  else e.stopDemo();
}

export function TagsStage({ mode = 'hero', demo = null, className = '', showBubble = true, bubbleSide = 'top', onTap }) {
  const ref = useRef(null);
  const b = useBubble();
  const [failed] = useState(() => !tagsEngine());

  useEffect(() => {
    if (failed) return;
    const entry = { el: ref.current, mode, demo };
    stack.push(entry);
    activate();
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      tagsEngine()?.unmount(entry.el);
      activate();
    };
  }, [mode, demo, failed]);

  useEffect(() => {
    const e = tagsEngine();
    if (!e) return;
    return e.onTap(() => {
      if (stack.at(-1)?.el !== ref.current) return;
      if (onTap) onTap();
      else if (mode !== 'demo') say('poke');
    });
  }, [onTap, mode]);

  return (
    <div className={`tags-stage tags-${mode} ${className}`}>
      <div ref={ref} className="tags-host" />
      {failed && (
        <div className="tags-fallback" onClick={() => say('poke')}>
          💪
        </div>
      )}
      {showBubble && b && (
        <div key={b.id} className={`bubble bubble-${bubbleSide}`} onClick={hush}>
          {b.text}
        </div>
      )}
    </div>
  );
}
