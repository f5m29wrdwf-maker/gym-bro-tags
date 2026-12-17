import { getEngine } from './tags/engine.js';
const q = new URLSearchParams(location.search);
const e = getEngine();
e.mount(document.getElementById('host'), q.get('mode') || 'demo');
if (q.get('eye')) e.setEyeColor(q.get('eye'));
const cam = q.get('cam') ? JSON.parse(q.get('cam')) : null;
window.__show = (clip, t, c) => { e.freeze(clip, t, c || cam); e.renderNow(); };
window.__show(q.get('clip') || 'idle', parseFloat(q.get('t') || '0'));
window.__ready = true;
