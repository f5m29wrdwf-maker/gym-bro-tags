// Start / finish photos for exercises Tags doesn't animate.
// Photos: Free Exercise DB (public domain), resized into public/steps/.
const MISSING = new Set(["Aqua_Jogging", "Burpees", "Fan_Bike", "Jumping_Jacks", "Kettlebell_Halo", "Kettlebell_Halo_With_Overhead_Extension", "Kettlebell_Overhead_Triceps_Extension", "Kickboard_Swimming", "Rowing_On_Water", "Shadow_Boxing", "Swimming_Backstroke", "Swimming_Breaststroke", "Swimming_Butterfly", "Swimming_Freestyle"]);

// Core exercises without a Tags animation, matched to the closest database photos.
const CORE_PICS = {
  legPress: 'Leg_Press',
  legCurl: 'Lying_Leg_Curls',
  legExtension: 'Leg_Extensions',
  cableFly: 'Cable_Crossover',
  latPulldown: 'Wide-Grip_Lat_Pulldown',
  seatedCableRow: 'Seated_Cable_Rows',
  invertedRow: 'Inverted_Row',
  underhandInvertedRow: 'Inverted_Row_with_Straps',
  benchDip: 'Bench_Dips',
  wallHandstandHold: 'Handstand_Push-Ups',
  rower: 'Rowing_Stationary',
  bike: 'Bicycling_Stationary',
  inclineWalk: 'Walking_Treadmill',
};

export function stepPics(ex) {
  if (!ex) return null;
  const d = CORE_PICS[ex.id] || (ex.id?.startsWith('db:') && !MISSING.has(ex.id.slice(3)) ? ex.id.slice(3) : null);
  if (!d) return null;
  return [0, 1].map((k) => `steps/${encodeURIComponent(d)}-${k}.webp`);
}

const BACK = /\b(return|lower|back to|reverse|repeat|starting position|start position|recommended amount)\b/i;

// Which photo (0 = start, 1 = finish) goes with each coaching tip.
export function picsForTips(tips) {
  const out = [];
  let cur = 0;
  const steps = tips.map((t, i) => (t.k === 'step' ? i : -1)).filter((i) => i >= 0);
  const setupEnd = steps.find((i) => /starting position|start position|begin/i.test(tips[i].text));
  let seenMove = false;
  tips.forEach((t, i) => {
    if (t.k === 'step') {
      if (setupEnd != null ? i <= setupEnd : i === steps[0]) cur = 0;
      else if (!seenMove) {
        cur = 1;
        seenMove = true;
      } else cur = BACK.test(t.text) ? 0 : 1;
    } else if (t.k === 'note') cur = 0;
    else if (t.k === 'end') cur = 1;
    out.push(cur);
  });
  return out;
}
