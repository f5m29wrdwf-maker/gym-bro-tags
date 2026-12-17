import { useState } from 'react';
import { Sheet, Seg } from '../components/ui.jsx';
import { alternativesFor, getExercise } from '../data/exercises.js';

export default function SwapSheet({ data, onClose }) {
  const [mode, setMode] = useState(null);
  if (!data) return <Sheet open={false} />;
  const m = mode || data.mode || 'gym';
  const ex = getExercise(data.exId);
  const alts = alternativesFor(data.exId, m);
  const pick = (id) => {
    data.onPick(id);
    setMode(null);
    onClose();
  };
  const close = () => {
    setMode(null);
    onClose();
  };
  const Row = ({ e }) => (
    <li>
      <button className="lib-row" onClick={() => pick(e.id)}>
        <span>
          <b>{e.name}</b>
          <small>
            {e.equip}
            {e.muscles?.length ? ` · ${e.muscles.slice(0, 2).join(', ')}` : ''}
          </small>
        </span>
        {e.demo ? <span className="badge gold">▶ Tags</span> : <span className="chev">›</span>}
      </button>
    </li>
  );
  return (
    <Sheet open onClose={close} title={`Swap ${ex.name}`} full>
      <Seg options={[{ value: 'gym', label: 'Gym' }, { value: 'bodyweight', label: 'Bodyweight' }]} value={m} onChange={setMode} />
      {alts.similar.length > 0 && (
        <>
          <h4 className="section">Same movement</h4>
          <ul className="lib-list">
            {alts.similar.map((e) => (
              <Row key={e.id} e={e} />
            ))}
          </ul>
        </>
      )}
      {alts.sameGroup.length > 0 && (
        <>
          <h4 className="section">Same muscle group</h4>
          <ul className="lib-list">
            {alts.sameGroup.map((e) => (
              <Row key={e.id} e={e} />
            ))}
          </ul>
        </>
      )}
      {alts.more.length > 0 && (
        <>
          <h4 className="section">More from the library</h4>
          <ul className="lib-list">
            {alts.more.map((e) => (
              <Row key={e.id} e={e} />
            ))}
          </ul>
        </>
      )}
      {!alts.similar.length && !alts.sameGroup.length && !alts.more.length && <p className="muted">No alternatives found. Try the other equipment option.</p>}
    </Sheet>
  );
}
