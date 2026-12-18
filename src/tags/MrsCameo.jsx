import { useEffect, useMemo, useRef, useState } from 'react';
import { useCameo, useMrsPack, endCameo, loadMrsPack } from './mrsPack.js';
import { usePhotoPack } from './photoPack.js';
import { quip } from '../logic/quips.js';
import { getState } from '../store.js';

if (typeof window !== 'undefined') loadMrsPack();

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Where his screen-left cheek sits in each photo pose (pack pixels), for poses that leave it clear.
const CHEEK = { thumbsUp: [142, 95], armsCrossed: [85, 95] };

// What she does at each moment: [her pose, the line pool]
function plan(moment, hasTags, mrs) {
  const can = (p) => !!mrs.poses[p] && (p !== 'kiss' || hasTags);
  const options = {
    set: [['kiss', 'mrsHype'], ['flex', 'mrsHype'], ['heart', 'mrsSet'], ['blowKiss', 'mrsSet'], ['cheer', 'mrsSet']],
    done: [['kiss', 'mrsDone'], ['cheer', 'mrsDone'], ['heart', 'mrsDone'], ['kiss', 'mrsHype']],
    hello: [['kiss', 'mrsHype']],
  }[moment] || [['smile', 'mrsHype']];
  let ok = options.filter(([p]) => can(p));
  if (!ok.length) ok = [[can('blowKiss') ? 'blowKiss' : Object.keys(mrs.poses)[0], options[0][1]]];
  return pick(ok);
}

// Mrs. Tags pops in beside photo Tags for a few seconds: a cheek kiss, a flex-off, a cheer.
export function MrsCameo() {
  const c = useCameo();
  const mrs = useMrsPack();
  const tags = usePhotoPack();
  const [shown, setShown] = useState(null); // keep the last cameo for the exit animation
  const [size, setSize] = useState({ w: 0, h: 0 });
  const ref = useRef(null);

  useEffect(() => {
    if (c) setShown(c);
    else if (shown) {
      const t = setTimeout(() => setShown(null), 320);
      return () => clearTimeout(t);
    }
  }, [c?.id]);

  const scene = useMemo(() => {
    if (!shown || !mrs) return null;
    const [pose, pool] = plan(shown.moment, !!tags, mrs);
    const savage = getState().profile?.savage !== false;
    let tagsPose = !tags?.poses.doubleBiceps ? 'flex' : pick(['flex', 'doubleBiceps']);
    if (pose === 'kiss') tagsPose = pick(Object.keys(CHEEK).filter((k) => tags?.poses[k])) || 'flex';
    return { pose, text: quip(pool, savage).text, tagsPose };
  }, [shown?.id, !!mrs]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [!!scene]);

  if (!shown || !scene || !mrs) return null;
  const { w: W, h: H } = size;
  const s = (H * 1.3) / (tags?.ref || 902); // pixels -> screen
  const headTop = H * 0.12;
  const floor = headTop + (tags?.ref || 902) * s;
  const q = mrs.poses[scene.pose];
  let tagsEl = null;
  let her = null;
  let kissAt = null;

  if (tags && W) {
    const p = tags.poses[scene.tagsPose] || tags.poses.flex;
    const cx = W * 0.68;
    const tLeft = cx - p.hx * p.w * s;
    const tTop = headTop - p.top * s;
    tagsEl = <img className="mc-tags" src={p.url} alt="" draggable={false} style={{ left: tLeft, top: tTop, width: p.w * s, height: p.h * s }} />;
    if (scene.pose === 'kiss') {
      // her lips land on his cheek (the left edge of his face on screen)
      const [ckx, cky] = CHEEK[scene.tagsPose] || [p.hx * p.w - 45, 95];
      const cheekX = tLeft + ckx * s;
      const cheekY = tTop + cky * s;
      // her reaching hand ends behind his head instead of poking out the other side
      const cut = Math.max(0, q.w - (q.lipX * q.w + 70));
      her = { left: cheekX - q.lipX * q.w * s, top: cheekY - q.lipY * s, behind: true, clip: `inset(0 ${cut * s}px 0 0)` };
      kissAt = { x: cheekX, y: cheekY };
    } else {
      her = { left: W * 0.27 - q.hx * q.w * s, top: floor - q.h * s };
    }
  } else if (W) {
    her = { left: W * 0.5 - q.hx * q.w * s, top: floor - q.h * s };
  }
  const herHeadX = her ? her.left + q.hx * q.w * s : W / 2;
  const herHeadY = her ? her.top + (q.top || 0) * s : headTop;
  const bubbleLeft = Math.max(10, Math.min(W - 250, herHeadX - 110));
  const leaving = !c;

  return (
    <div ref={ref} className={`mrs-cameo ${leaving ? 'out' : ''}`} onClick={endCameo} role="status" aria-label={`Mrs. Tags: ${scene.text}`}>
      <div className="mc-fade" />
      {W > 0 && her && (
        <>
          <img
            key={shown.id}
            className={`mc-her ${scene.pose === 'kiss' ? 'kiss' : ''} ${her.behind ? 'behind' : ''}`}
            src={q.url}
            alt="Mrs. Tags"
            draggable={false}
            style={{ left: her.left, top: her.top, width: q.w * s, height: q.h * s, clipPath: her.clip }}
          />
          {tagsEl}
          {kissAt && (
            <div className="mc-kiss" style={{ left: kissAt.x, top: kissAt.y }}>
              <span className="mc-mwah">MWAH!</span>
              {[0, 1, 2, 3, 4].map((k) => (
                <span key={k} className="mc-heart" style={{ '--dx': `${(k - 2) * 18}px`, animationDelay: `${0.55 + k * 0.12}s` }}>
                  ❤️
                </span>
              ))}
            </div>
          )}
          {!kissAt && (
            <div className="mc-kiss" style={{ left: herHeadX, top: herHeadY + 40 }}>
              {[0, 1, 2].map((k) => (
                <span key={k} className="mc-heart" style={{ '--dx': `${(k - 1) * 26}px`, animationDelay: `${0.4 + k * 0.15}s` }}>
                  {scene.pose === 'cheer' || scene.pose === 'flex' ? '✨' : '💕'}
                </span>
              ))}
            </div>
          )}
          <div className="mc-bubble" style={{ left: bubbleLeft, bottom: H - Math.min(herHeadY, headTop) + 12 }}>
            <span className="mc-name">Mrs. Tags</span>
            {scene.text}
          </div>
        </>
      )}
    </div>
  );
}
