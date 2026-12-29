import { useRef, useState } from 'react';
import { X } from 'lucide-react';

export function Sheet({ open, onClose, title, children, full = false, footer }) {
  const [dy, setDy] = useState(0);
  const drag = useRef(null);
  if (!open) return null;
  // Drag the header down to close.
  const ts = (e) => (drag.current = e.touches[0].clientY);
  const tm = (e) => {
    if (drag.current == null) return;
    const d = Math.max(0, e.touches[0].clientY - drag.current);
    if (d > 90) {
      drag.current = null;
      setDy(0);
      onClose?.();
    } else setDy(d);
  };
  const te = () => {
    drag.current = null;
    setDy(0);
  };
  return (
    <div className="sheet-wrap">
      <div className="sheet-backdrop" onClick={onClose} />
      <div className={`sheet ${full ? 'sheet-full' : ''}`} role="dialog" aria-label={title} style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}>
        <div className="sheet-head" onTouchStart={ts} onTouchMove={tm} onTouchEnd={te} onTouchCancel={te}>
          <div className="sheet-grab" />
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
        {footer && <div className="sheet-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Stepper({ value, onChange, min = 1, max = 99, label }) {
  return (
    <div className="stepper">
      {label && <span className="stepper-label">{label}</span>}
      <button onClick={() => onChange(Math.max(min, value - 1))} aria-label={`less ${label || ''}`}>
        −
      </button>
      <span className="stepper-val">{value}</span>
      <button onClick={() => onChange(Math.min(max, value + 1))} aria-label={`more ${label || ''}`}>
        +
      </button>
    </div>
  );
}

export function Seg({ options, value, onChange }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o.value} className={`chip ${value === o.value ? 'on' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Minimal SVG line chart
export function LineChart({ points, height = 140, goal, unit = '', color = '#e8b923' }) {
  if (!points.length) return <div className="chart-empty">No data yet</div>;
  const W = 320, H = height, P = 26;
  const xs = points.map((p) => new Date(p.x).getTime());
  const ys = points.map((p) => p.y).concat(goal != null ? [goal] : []);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  if (y1 - y0 < 4) {
    y0 -= 2;
    y1 += 2;
  }
  const sx = (x) => (x1 === x0 ? W / 2 : P + ((x - x0) / (x1 - x0)) * (W - P * 1.5));
  const sy = (y) => H - P + 4 - ((y - y0) / (y1 - y0)) * (H - P * 1.6);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(new Date(p.x).getTime()).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
  const fmt = (d) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img">
      {goal != null && (
        <>
          <line x1={P} x2={W - 4} y1={sy(goal)} y2={sy(goal)} stroke="#4ade80" strokeDasharray="4 4" strokeWidth="1.2" />
          <text x={W - 6} y={sy(goal) - 4} fill="#4ade80" fontSize="10" textAnchor="end">
            goal {goal}
            {unit}
          </text>
        </>
      )}
      <text x={4} y={sy(y1) + 4} fill="#8b8b93" fontSize="10">
        {Math.round(y1)}
      </text>
      <text x={4} y={sy(y0) + 4} fill="#8b8b93" fontSize="10">
        {Math.round(y0)}
      </text>
      <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <circle key={i} cx={sx(new Date(p.x).getTime())} cy={sy(p.y)} r="3.2" fill={color} />
      ))}
      <text x={P} y={H - 4} fill="#8b8b93" fontSize="10">
        {fmt(points[0].x)}
      </text>
      {points.length > 1 && (
        <text x={W - 4} y={H - 4} fill="#8b8b93" fontSize="10" textAnchor="end">
          {fmt(points.at(-1).x)}
        </text>
      )}
    </svg>
  );
}

export function confirmAction(msg) {
  return window.confirm(msg);
}
