import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { quip } from '../logic/quips.js';
import { getState } from '../store.js';
import { loadPhotoPack, usePhotoPack, usePhotoPose, photoReact } from './photoPack.js';

if (typeof window !== 'undefined') loadPhotoPack();

// ---- engine access ----
// The drawn Tags (and three.js under it) loads on demand, so the app opens without it.
// If the canvas fails, Tags is text-only.
let engine = null;
let engineFailed = false;
let enginePromise = null;
const engineSubs = new Set();
export function loadEngine() {
  enginePromise ||= import('./engine.js')
    .then(({ getEngine }) => {
      engine = getEngine();
      const eye = getState().profile?.eyeColor;
      if (eye) engine.setEyeColor(eye);
    })
    .catch((e) => {
      console.warn('3D unavailable', e);
      engineFailed = true;
    })
    .finally(() => {
      engineSubs.forEach((f) => f());
      activate();
    });
  return enginePromise;
}
// The engine if it's ready; otherwise null (and starts loading it).
export function tagsEngine() {
  if (!engine && !engineFailed) loadEngine();
  return engine;
}
const engineState = () => (engine ? 'ready' : engineFailed ? 'failed' : 'loading');
function useEngineState() {
  return useSyncExternalStore(
    (f) => {
      engineSubs.add(f);
      loadEngine();
      return () => engineSubs.delete(f);
    },
    engineState
  );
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
  if (reaction || q.reaction) photoReact(reaction || q.reaction);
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

// Where the photo version of Tags sits in each kind of stage:
// body = how many stage-heights tall his whole body is, head = head top (fraction of height), x = head center (fraction of width)
const PHOTO_LAYOUT = {
  hero: { body: 1.45, head: 0.07, x: 0.7 },
  dock: { body: 2.5, head: 0.07, x: 0.5 },
  coach: { body: 1.9, head: 0.05, x: 0.5 },
};

function PhotoTags({ pack, mode, onTap }) {
  const ref = useRef(null);
  const pose = usePhotoPose();
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const L = PHOTO_LAYOUT[mode] || PHOTO_LAYOUT.hero;
  const s = (size.h * L.body) / pack.ref;
  const current = pack.poses[pose.name] ? pose.name : 'flex';
  return (
    <div ref={ref} className="tags-photo" onClick={() => (onTap ? onTap() : say('poke'))}>
      {size.h > 0 &&
        Object.entries(pack.poses).map(([name, p]) => (
          <img
            key={name}
            src={p.url}
            alt={name === current ? 'Gym Bro Tags' : ''}
            draggable={false}
            className={`tags-pose${name === current ? ' on' : ''}${name === current && pose.id ? ' bump' : ''}`}
            style={{
              width: p.w * s,
              height: p.h * s,
              left: L.x * size.w - p.hx * p.w * s,
              top: L.head * size.h - p.top * s,
              transformOrigin: `${p.hx * 100}% ${((p.top + pack.ref * 0.9) / p.h) * 100}%`,
            }}
          />
        ))}
    </div>
  );
}

export function TagsStage(props) {
  const pack = usePhotoPack();
  const b = useBubble();
  const { mode = 'hero', className = '', showBubble = true, bubbleSide = 'top', onTap } = props;
  if (pack && (mode === 'hero' || mode === 'dock' || mode === 'coach')) {
    return (
      <div className={`tags-stage tags-${mode} tags-photo-stage ${className}`}>
        <PhotoTags pack={pack} mode={mode} onTap={onTap} />
        {showBubble && b && (
          <div key={b.id} className={`bubble bubble-${bubbleSide}`} onClick={hush}>
            {b.text}
          </div>
        )}
      </div>
    );
  }
  return <DrawnTagsStage {...props} />;
}

function DrawnTagsStage({ mode = 'hero', demo = null, className = '', showBubble = true, bubbleSide = 'top', onTap }) {
  const ref = useRef(null);
  const b = useBubble();
  const state = useEngineState();
  const failed = state === 'failed';

  useEffect(() => {
    if (state !== 'ready') return;
    const entry = { el: ref.current, mode, demo };
    stack.push(entry);
    activate();
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      tagsEngine()?.unmount(entry.el);
      activate();
    };
  }, [mode, demo, state]);

  useEffect(() => {
    const e = tagsEngine();
    if (!e) return;
    return e.onTap(() => {
      if (stack.at(-1)?.el !== ref.current) return;
      if (onTap) onTap();
      else if (mode !== 'demo') say('poke');
    });
  }, [onTap, mode, state]);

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
