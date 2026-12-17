// Cut math: Mifflin-St Jeor BMR, activity multiplier, ~500 kcal deficit, adaptive tweaks from weigh-in trend.
const LB = 0.45359237;
const IN = 2.54;

export function bmr({ weight, heightIn, age, sex = 'male' }) {
  const kg = weight * LB, cm = heightIn * IN;
  return 10 * kg + 6.25 * cm - 5 * age + (sex === 'female' ? -161 : 5);
}

export function activityFactor(days = 4) {
  return days >= 5 ? 1.6 : days >= 4 ? 1.55 : days >= 3 ? 1.45 : 1.35;
}

export function currentWeight(profile, weighins = []) {
  if (weighins.length) return [...weighins].sort((a, b) => (a.date < b.date ? -1 : 1)).at(-1).w;
  return profile.weight;
}

export function targets(profile, weighins = [], calAdjust = 0) {
  if (!profile?.weight || !profile?.heightIn || !profile?.age) return null;
  const w = currentWeight(profile, weighins);
  const goal = profile.goalWeight || w;
  const tdee = bmr({ ...profile, weight: w }) * activityFactor(profile.days);
  const cutting = goal < w - 0.5;
  const bulking = goal > w + 0.5;
  const base = cutting ? tdee - 500 : bulking ? tdee + 250 : tdee;
  const floor = 1800;
  const calories = Math.max(floor, Math.round((base + calAdjust) / 10) * 10);
  const protein = Math.ceil(goal / 5) * 5; // ~1 g per lb of goal body weight
  const fat = Math.round((w * 0.35) / 5) * 5;
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4 / 5) * 5);
  return { tdee: Math.round(tdee), calories, protein, fat, carbs, cutting, bulking, current: w, goal };
}

// Linear regression of weight vs days over the last `days` days. Returns lb/week (negative = losing).
export function trend(weighins = [], days = 21, now = new Date()) {
  const cut = now.getTime() - days * 864e5;
  const pts = weighins.filter((x) => new Date(x.date).getTime() >= cut).map((x) => [new Date(x.date).getTime() / 864e5, x.w]);
  if (pts.length < 3) return null;
  const span = pts.at(-1)[0] - pts[0][0];
  if (Math.abs(span) < 7) return null;
  const n = pts.length;
  const mx = pts.reduce((a, p) => a + p[0], 0) / n;
  const my = pts.reduce((a, p) => a + p[1], 0) / n;
  let num = 0, den = 0;
  for (const [x, y] of pts) {
    num += (x - mx) * (y - my);
    den += (x - mx) ** 2;
  }
  if (!den) return null;
  return (num / den) * 7;
}

// Decide a calorie adjustment (at most every 14 days) when cutting.
export function adaptiveAdjust({ profile, weighins, calAdjust = 0, lastAdjust }, now = new Date()) {
  const t = targets(profile, weighins, calAdjust);
  if (!t || !t.cutting) return null;
  if (lastAdjust && now - new Date(lastAdjust) < 14 * 864e5) return null;
  const rate = trend(weighins, 21, now);
  if (rate == null) return null;
  if (rate > -0.4) return { delta: -150, reason: `Losing only ${Math.abs(rate).toFixed(1)} lb/week. Trimming 150 calories.` };
  if (rate < -1.6) return { delta: +150, reason: `Dropping ${Math.abs(rate).toFixed(1)} lb/week: too fast, you'll lose muscle. Adding 150 calories.` };
  return null;
}

export function eta(current, goal, ratePerWeek) {
  const r = Math.abs(ratePerWeek || 1);
  const weeks = Math.abs(current - goal) / r;
  const d = new Date(Date.now() + weeks * 7 * 864e5);
  return { weeks: Math.ceil(weeks), date: d };
}
