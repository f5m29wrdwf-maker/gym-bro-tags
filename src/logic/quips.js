// Gym Bro Tags's mouth. Lines starting with "!" contain cursing and are hidden when Savage Mode is off.
// Each pool maps to a body reaction Tags plays while saying it.

export const QUIPS = {
  morning: [
    'Morning. The weights don’t lift themselves, sadly.',
    '!Rise and grind, bitch. Coffee, then iron.',
    'Early lift? Look at you being a whole role model.',
    '!Morning workouts hit different. So does my disappointment when you skip them.',
  ],
  afternoon: [
    'Afternoon pump hours. Let’s get it.',
    '!Lunch is digested. No more fucking excuses.',
    'You’re looking at a shredded future. It’s me. I’m the future.',
  ],
  evening: [
    'Evening session? The gym is quieter and so are your excuses.',
    '!Long day? Cool. Lift the fucking day off your shoulders.',
    'Night lift. Main character energy.',
  ],
  late: [
    'It’s late, bro. Train tomorrow, sleep now. Muscles grow when you sleep.',
    '!Go to bed. Shredded dudes sleep 8 hours, not scroll for 3.',
  ],
  poke: [
    'Stop poking me. I’m flexing.',
    '!Yeah, these are real. Touch your own damn biceps.',
    'This physique? Built, not bought.',
    '!You poke me one more time and we’re doing burpees. Fucking 50 of them.',
    'I’m literally you at 177. Respect your elders. Or your youngers. Whatever.',
    'Tap me again and I’ll flex harder. That’s a threat.',
    '!I didn’t get this shredded to be your goddamn fidget toy.',
    'V-taper loading… 87%.',
  ],
  workoutStart: [
    'Let’s eat. Plates, not pizza.',
    '!Phone down. Headphones in. Fuck it up.',
    'Warm up first. Your hamstrings are not 19 anymore.',
    '!Time to go to war with some iron. Don’t be a bitch about it.',
    'Remember: weight and reps. Write it down or it didn’t happen.',
  ],
  setDone: [
    'Clean.',
    'Logged. Next.',
    '!That was fucking crispy.',
    'Easy money.',
    'Rest up. Not TikTok up. REST.',
    '!Sheesh. Okay, beast.',
    'Form looked good from here.',
    'One more set closer to 177.',
    '!Was that a warm-up or are you actually that weak? Kidding. Mostly.',
    'Strong.',
    '!Hell yes.',
  ],
  setBeatLast: [
    'You beat last time. That’s literally how you grow.',
    '!Progressive overload, motherfucker!',
    'New numbers. Old you is shaking.',
  ],
  setMissed: [
    'Missed the target? Fine. Same weight next time, and you OWN it.',
    '!Shit happens. Reset, breathe, go again.',
  ],
  workoutDone: [
    'Workout done. Go eat some protein, champ.',
    '!That was a fucking session. Proud of you.',
    'Another brick in the shredded wall.',
    '!You showed up and did the shit. That’s the whole secret.',
    'Done. Now go drink water like it’s your job.',
  ],
  streak: [
    'Look at that streak. Consistency is sexier than abs. (You’re getting both.)',
    '!You’re on a damn heater.',
  ],
  missed: [
    'Haven’t seen you in a few days. The bench misses you.',
    '!3 days off? Your muscles are filing a missing persons report.',
    '!Where the fuck have you been? Get in here.',
  ],
  longGone: [
    'A week?! I’ve been flexing alone this whole time.',
    '!Seven days, bro. SEVEN. I started doing my own goddamn workouts.',
  ],
  legDay: [
    'Last leg day was over a week ago. Don’t become a chicken-legs bro.',
    '!Skip legs again and I’m drawing your legs as toothpicks. I swear to god.',
    '!Nice upper body. Shame about the fucking stilts.',
  ],
  backup: [
    'You haven’t backed up in over a week. Tap “Back up to iCloud” on the Me tab.',
    '!Back up your shit. If you lose your PRs because of an iPhone update I’ll cry.',
  ],
  weighDown: [
    'Down again. The cut is cutting.',
    '!Look at you, getting shredded as fuck.',
    'Every pound closer to looking like me.',
  ],
  weighUp: [
    'Up a little. Water, salt, carbs. One weigh-in means nothing. Trend matters.',
    '!Relax. One weigh-in doesn’t mean shit. Stay the course.',
  ],
  weighSame: ['Holding steady. Keep the protein high and the steps up.'],
  swap: [
    'Swapped. Same muscles, different flavor.',
    '!Machine taken? Fuck that guy. We swap.',
  ],
  demo: [
    'Watch the form, then copy me. Simple.',
    '!Watch closely. I’m only this fucking good once.',
    'Slow and controlled. Ego lifting is for people with physical therapists.',
  ],
  noDemo: [
    'No 3D demo for this one yet. Follow the steps below and keep it clean.',
    '!I haven’t learned this one yet. Read the damn steps.',
  ],
  abs: ['Abs are made in the kitchen, but also right here, right now.', '!Six-pack loading. Don’t fucking quit.'],
  cardio: ['Cardio time. Your heart is a muscle too.', '!Cardio sucks. Do it anyway. Shredded doesn’t happen by accident.'],
  plan: ['New plan, same goal: athletic as hell.', '!Fresh program. Let’s fucking go.'],
  idle: [
    'Hit 177 and I’ll pose for you all day.',
    'Protein check: are you at 180 g today?',
    'Lean, strong, athletic. That’s the mission.',
    '!Stop staring at me and go lift something.',
    'Pro tip: walk 8-10k steps a day. Fat loss cheat code.',
    'Sleep is free gains.',
    '!Your excuses are heavier than your squat.',
  ],
};

const REACT = {
  poke: ['flex', 'mostMuscular', 'latSpread', 'point', 'flex'],
  setDone: ['thumbsUp', 'point', 'flex'],
  setBeatLast: ['celebrate', 'flex'],
  setMissed: ['facepalm'],
  workoutDone: ['celebrate', 'mostMuscular'],
  workoutStart: ['flex', 'point'],
  missed: ['facepalm'],
  longGone: ['facepalm'],
  legDay: ['facepalm', 'point'],
  backup: ['point'],
  weighDown: ['celebrate', 'flex'],
  weighUp: ['thumbsUp'],
  streak: ['latSpread', 'flex'],
  swap: ['thumbsUp'],
  plan: ['flex'],
  default: ['wave', 'flex', 'thumbsUp'],
};

const lastPicked = {};
export function quip(kind, savage = true) {
  let pool = (QUIPS[kind] || QUIPS.idle).filter((l) => savage || !l.startsWith('!'));
  if (!pool.length) pool = QUIPS.idle.filter((l) => !l.startsWith('!'));
  let line = pool[Math.floor(Math.random() * pool.length)];
  if (pool.length > 1 && line === lastPicked[kind]) line = pool[(pool.indexOf(line) + 1) % pool.length];
  lastPicked[kind] = line;
  const r = REACT[kind] || REACT.default;
  return { text: line.replace(/^!/, ''), reaction: r[Math.floor(Math.random() * r.length)] };
}

export function greetingKind(d = new Date()) {
  const h = d.getHours();
  if (h >= 23 || h < 4) return 'late';
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}
