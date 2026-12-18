// Curated core exercises. These are what the plan generator uses, and most have a
// Gym Bro Tags 3D demo (`demo` = clip id). `pattern` groups exercises that can be swapped.
// equip: barbell | dumbbell | kettlebell | cable | machine | bodyweight | bar (pull-up bar) | cardio-machine | medball

const E = (id, name, o) => ({ id, name, ...o });

export const CORE = [
  // ---------------- LEGS ----------------
  E('squat', 'Barbell Back Squat', {
    demo: 'squat', pattern: 'squat', group: 'legs', muscles: ['quads', 'glutes', 'core'], equip: 'barbell', inc: 10,
    cues: ['Bar sits on your upper traps, not your neck.', 'Big breath into your belly, brace like someone is about to punch you.', 'Knees track over your toes, sit between your heels.', 'Drive the floor away and lead with your chest on the way up.'],
    mistakes: ['Knees caving in on the way up.', 'Good-morning-ing the weight (hips shoot up first).'],
  }),
  E('frontSquat', 'Front Squat', {
    demo: 'frontSquat', pattern: 'squat', group: 'legs', muscles: ['quads', 'glutes', 'core'], equip: 'barbell', inc: 5,
    cues: ['Bar rests on your front delts; fingertips just keep it there.', 'Elbows HIGH the whole rep.', 'Stay tall: torso more upright than a back squat.', 'Sit straight down between your heels.'],
    mistakes: ['Elbows dropping so the bar rolls forward.', 'Death-gripping the bar with your wrists.'],
  }),
  E('gobletSquat', 'Goblet Squat', {
    demo: 'gobletSquat', pattern: 'squat', group: 'legs', muscles: ['quads', 'glutes'], equip: 'dumbbell', inc: 5,
    cues: ['Hold the dumbbell vertical against your chest.', 'Elbows go inside your knees at the bottom.', 'Chest up, sit deep.', 'Pause 1 second at the bottom for extra burn.'],
    mistakes: ['Letting the weight drift away from your chest.', 'Heels lifting off the floor.'],
  }),
  E('airSquat', 'Bodyweight Squat', {
    demo: 'jumpSquat', pattern: 'squat', group: 'legs', muscles: ['quads', 'glutes'], equip: 'bodyweight', bw: true,
    cues: ['Arms forward for balance.', 'Hips back and down, below parallel if you can.', 'Control the way down, stand up fast.', 'Too easy? Slow 3-second lowering or go to jump squats.'],
    mistakes: ['Half reps.', 'Rounding your lower back at the bottom.'],
    demoNote: 'Same as the jump squat minus the jump: stand up instead of taking off.',
  }),
  E('jumpSquat', 'Jump Squat', {
    demo: 'jumpSquat', pattern: 'power', group: 'legs', muscles: ['quads', 'glutes', 'calves'], equip: 'bodyweight', bw: true,
    cues: ['Quarter-to-half squat, then explode up.', 'Swing your arms to help you jump.', 'Land soft, absorb through your hips and knees.', 'Reset each rep: quality over speed.'],
    mistakes: ['Landing with stiff, locked knees.', 'Knees caving when you land.'],
  }),
  E('deadlift', 'Deadlift', {
    demo: 'deadlift', pattern: 'hinge', group: 'legs', muscles: ['hamstrings', 'glutes', 'back'], equip: 'barbell', inc: 10,
    cues: ['Bar over mid-foot, shins close to the bar.', 'Pull the slack out of the bar before it leaves the floor.', 'Push the floor away, keep the bar dragging up your legs.', 'Finish tall: squeeze your glutes, don’t lean back.'],
    mistakes: ['Rounding your lower back.', 'Jerking the bar off the floor.'],
  }),
  E('rdl', 'Romanian Deadlift', {
    demo: 'rdl', pattern: 'hinge', group: 'legs', muscles: ['hamstrings', 'glutes'], equip: 'barbell', inc: 10,
    cues: ['Soft knees, then push your hips straight BACK.', 'Bar slides down your thighs to mid-shin.', 'Feel the hamstring stretch, then drive your hips forward.', 'Neutral spine the whole time.'],
    mistakes: ['Squatting it down instead of hinging.', 'Letting the bar drift away from your legs.'],
  }),
  E('dbRdl', 'Dumbbell Romanian Deadlift', {
    demo: 'rdl', pattern: 'hinge', group: 'legs', muscles: ['hamstrings', 'glutes'], equip: 'dumbbell', inc: 5,
    cues: ['Dumbbells slide down the front of your legs.', 'Hips back, slight knee bend, flat back.', 'Stop when your hamstrings say stop.', 'Squeeze your glutes to stand.'],
    mistakes: ['Rounding your back to get deeper.', 'Turning it into a squat.'],
    demoNote: 'Tags demos it with a barbell. Same movement with dumbbells.',
  }),
  E('kbSwing', 'Kettlebell Swing', {
    demo: 'kbSwing', pattern: 'hinge', group: 'legs', muscles: ['glutes', 'hamstrings', 'core'], equip: 'kettlebell', inc: 9,
    cues: ['It’s a hinge, not a squat: hips back.', 'Hike the bell back between your legs.', 'SNAP your hips forward; your arms just guide it.', 'Bell floats to chest height, glutes and abs tight at the top.'],
    mistakes: ['Lifting the bell with your arms or shoulders.', 'Leaning back at the top.'],
  }),
  E('hipThrust', 'Barbell Hip Thrust', {
    demo: 'hipThrust', pattern: 'glute', group: 'legs', muscles: ['glutes', 'hamstrings'], equip: 'barbell', inc: 10,
    cues: ['Upper back on the bench edge, bar padded over your hips.', 'Feet flat, shins vertical at the top.', 'Chin tucked, ribs down.', 'Squeeze your glutes hard for 1 second at the top.'],
    mistakes: ['Arching your lower back instead of using your glutes.', 'Feet too far away (all hamstrings).'],
  }),
  E('gluteBridge', 'Glute Bridge', {
    demo: 'gluteBridge', pattern: 'glute', group: 'legs', muscles: ['glutes', 'hamstrings'], equip: 'bodyweight', bw: true,
    cues: ['Feet flat, about a foot from your butt.', 'Drive through your heels.', 'Squeeze your glutes at the top: straight line knees to shoulders.', 'Single-leg version when this gets easy.'],
    mistakes: ['Over-arching your lower back.', 'Rushing reps.'],
  }),
  E('reverseLunge', 'Reverse Lunge', {
    demo: 'reverseLunge', pattern: 'lunge', group: 'legs', muscles: ['quads', 'glutes'], equip: 'dumbbell', bwOk: true, inc: 5,
    cues: ['Step BACK, drop your back knee toward the floor.', 'Front shin stays fairly vertical.', 'Drive through your front heel to stand.', 'Alternate legs or finish one side first.'],
    mistakes: ['Front knee caving inward.', 'Short steps that turn it into a calf exercise.'],
  }),
  E('walkingLunge', 'Walking Lunge', {
    demo: 'reverseLunge', pattern: 'lunge', group: 'legs', muscles: ['quads', 'glutes'], equip: 'dumbbell', bwOk: true, inc: 5,
    cues: ['Long stride forward, back knee kisses the floor.', 'Torso tall, dumbbells hanging at your sides.', 'Push through the front heel into the next step.', 'Count each leg as one rep.'],
    mistakes: ['Wobbling: slow down and own each step.', 'Slamming your back knee.'],
    demoNote: 'Tags shows the stationary version. Same bottom position, just keep walking.',
  }),
  E('bulgarianSplitSquat', 'Bulgarian Split Squat', {
    demo: 'bulgarianSplitSquat', pattern: 'lunge', group: 'legs', muscles: ['quads', 'glutes'], equip: 'dumbbell', bwOk: true, inc: 5,
    cues: ['Rear foot laces-down on the bench.', 'Most of your weight on the front leg.', 'Drop straight down, slight forward lean for glutes.', 'Drive up through the front heel.'],
    mistakes: ['Front foot too close to the bench.', 'Pushing off the back foot.'],
  }),
  E('stepUp', 'Box Step-Up', {
    demo: 'stepUp', pattern: 'lunge', group: 'legs', muscles: ['quads', 'glutes'], equip: 'dumbbell', bwOk: true, inc: 5,
    cues: ['Whole foot on the box.', 'Drive through the working leg, don’t push off the floor leg.', 'Stand all the way up at the top.', 'Lower under control.'],
    mistakes: ['Bouncing off the bottom foot.', 'Box too high so your knee caves.'],
  }),
  E('legPress', 'Leg Press', {
    demo: 'legPress', pattern: 'squat', group: 'legs', muscles: ['quads', 'glutes'], equip: 'machine', inc: 20,
    cues: ['Feet shoulder-width, middle of the platform.', 'Lower until your knees hit about 90 degrees.', 'Lower back stays glued to the pad.', 'Don’t lock your knees out hard at the top.'],
    mistakes: ['Butt lifting off the seat at the bottom.', 'Ego weight with 3-inch reps.'],
  }),
  E('legCurl', 'Lying Leg Curl', {
    demo: 'legCurl', pattern: 'hamstringIso', group: 'legs', muscles: ['hamstrings'], equip: 'machine', inc: 5,
    cues: ['Pad just above your heels.', 'Hips pressed into the bench.', 'Curl hard, squeeze, then 2-3 seconds down.', 'Point toes up for more hamstring.'],
    mistakes: ['Hips popping up.', 'Swinging the weight.'],
  }),
  E('legExtension', 'Leg Extension', {
    demo: 'legExtension', pattern: 'quadIso', group: 'legs', muscles: ['quads'], equip: 'machine', inc: 5,
    cues: ['Knee lined up with the machine pivot.', 'Kick up and squeeze your quads for a second.', 'Slow on the way down.', 'Grab the handles and stay in the seat.'],
    mistakes: ['Swinging the weight up.', 'Partial reps.'],
  }),
  E('calfRaise', 'Standing Calf Raise', {
    demo: 'calfRaise', pattern: 'calves', group: 'legs', muscles: ['calves'], equip: 'dumbbell', bwOk: true, inc: 5,
    cues: ['Get on the balls of your feet.', 'Pause at the top AND the bottom.', 'Full stretch on every rep.', 'Use a step for extra range.'],
    mistakes: ['Bouncing.', 'Quarter reps.'],
  }),
  E('boxJump', 'Box Jump', {
    demo: 'boxJump', pattern: 'power', group: 'legs', muscles: ['quads', 'glutes', 'calves'], equip: 'bodyweight', bw: true,
    cues: ['Quick dip and arm swing, then explode.', 'Land softly in a quarter squat, quiet feet.', 'Stand tall on the box.', 'STEP down. Don’t jump down.'],
    mistakes: ['Box so high you land in a full squat.', 'Jumping down (that wrecks your Achilles).'],
  }),
  E('skaterJumps', 'Skater Jumps', {
    demo: 'skaterJumps', pattern: 'power', group: 'cardio', muscles: ['glutes', 'quads', 'calves'], equip: 'bodyweight', bw: true, unit: 'reps',
    cues: ['Bound sideways off one leg onto the other.', 'Stick the landing for a beat.', 'Back leg swings behind you.', 'Arms swing like a speed skater.'],
    mistakes: ['Landing with your knee caving in.', 'Tiny hops: cover some ground.'],
  }),

  // ---------------- CHEST ----------------
  E('benchPress', 'Barbell Bench Press', {
    demo: 'benchPress', pattern: 'hpush', group: 'chest', muscles: ['chest', 'triceps', 'front delts'], equip: 'barbell', inc: 5,
    cues: ['Shoulder blades pinched back and down.', 'Feet planted, slight arch, butt on the bench.', 'Lower to your lower chest, elbows about 45 degrees.', 'Press up and slightly back toward your face.'],
    mistakes: ['Elbows flared to 90 degrees.', 'Bouncing the bar off your chest.'],
  }),
  E('dbBenchPress', 'Dumbbell Bench Press', {
    demo: 'dbBenchPress', pattern: 'hpush', group: 'chest', muscles: ['chest', 'triceps'], equip: 'dumbbell', inc: 5,
    cues: ['Kick the dumbbells up with your knees to get set.', 'Lower until the bells are beside your chest.', 'Press up and slightly together.', 'Control the stretch at the bottom.'],
    mistakes: ['Dumbbells drifting too high toward your face.', 'Clanking them together at the top.'],
  }),
  E('inclineDbPress', 'Incline Dumbbell Press', {
    demo: 'inclineDbPress', pattern: 'hpush', group: 'chest', muscles: ['upper chest', 'front delts', 'triceps'], equip: 'dumbbell', inc: 5,
    cues: ['Bench at about 30 degrees, not higher.', 'Shoulder blades back, chest proud.', 'Lower to your upper chest.', 'Press up over your upper chest.'],
    mistakes: ['Bench too steep: it turns into a shoulder press.', 'Arching off the bench.'],
  }),
  E('dbFly', 'Dumbbell Fly', {
    demo: 'dbFly', pattern: 'fly', group: 'chest', muscles: ['chest'], equip: 'dumbbell', inc: 5,
    cues: ['Slight bend in your elbows and keep it locked.', 'Open wide like hugging a giant tree.', 'Feel the stretch, then squeeze your chest to bring them together.', 'Go light. This is about the stretch.'],
    mistakes: ['Turning it into a press by bending your elbows.', 'Going too heavy and too deep.'],
  }),
  E('pushUp', 'Push-Up', {
    demo: 'pushUp', pattern: 'hpush', group: 'chest', muscles: ['chest', 'triceps', 'core'], equip: 'bodyweight', bw: true,
    cues: ['Hands just outside your shoulders.', 'Squeeze your glutes: body in one straight line.', 'Chest to an inch off the floor.', 'Elbows about 45 degrees, not flared.'],
    mistakes: ['Hips sagging.', 'Half reps with your head dipping.'],
  }),
  E('dips', 'Dips', {
    demo: 'dips', pattern: 'hpush', group: 'chest', muscles: ['chest', 'triceps'], equip: 'bar', bw: true, inc: 10,
    cues: ['Lock out at the top, shoulders down.', 'Lean forward slightly for chest, stay upright for triceps.', 'Lower until your upper arms are about parallel to the floor.', 'Drive up hard.'],
    mistakes: ['Shrugging your shoulders to your ears.', 'Going too deep if your shoulders hate it.'],
  }),
  E('cableFly', 'Cable Fly', {
    demo: 'cableFly', pattern: 'fly', group: 'chest', muscles: ['chest'], equip: 'cable', inc: 5,
    cues: ['Pulleys at shoulder height, step forward to a staggered stance.', 'Soft elbows, arms open wide.', 'Bring your hands together in a hugging arc.', 'Squeeze 1 second.'],
    mistakes: ['Pressing instead of hugging.', 'Using your body to swing.'],
  }),

  // ---------------- BACK ----------------
  E('pullUp', 'Pull-Up', {
    demo: 'pullUp', pattern: 'vpull', group: 'back', muscles: ['lats', 'biceps', 'upper back'], equip: 'bar', bw: true, inc: 5,
    cues: ['Overhand grip, a bit wider than your shoulders.', 'Start from a dead hang, pull your shoulder blades down first.', 'Drive your elbows down to your ribs, chin over the bar.', 'Control the way down.'],
    mistakes: ['Kipping or swinging.', 'Half reps that never reach a full hang.'],
  }),
  E('chinUp', 'Chin-Up', {
    demo: 'chinUp', pattern: 'vpull', group: 'back', muscles: ['lats', 'biceps'], equip: 'bar', bw: true, inc: 5,
    cues: ['Palms facing you, shoulder-width.', 'Chest to the bar, not just your chin.', 'Squeeze your biceps and lats at the top.', 'Slow 2-second lower.'],
    mistakes: ['Craning your neck to “reach” the bar.', 'Swinging.'],
  }),
  E('latPulldown', 'Lat Pulldown', {
    demo: 'latPulldown', pattern: 'vpull', group: 'back', muscles: ['lats', 'biceps'], equip: 'cable', inc: 10,
    cues: ['Thighs locked under the pad.', 'Slight lean back, chest up.', 'Pull the bar to your upper chest, elbows down and back.', 'Let it stretch all the way up.'],
    mistakes: ['Pulling behind your neck.', 'Rocking your whole body to move the weight.'],
  }),
  E('barbellRow', 'Barbell Row', {
    demo: 'barbellRow', pattern: 'hpull', group: 'back', muscles: ['upper back', 'lats', 'rear delts'], equip: 'barbell', inc: 5,
    cues: ['Hinge to about 45 degrees, flat back.', 'Pull the bar to your lower ribs.', 'Squeeze your shoulder blades together at the top.', 'Lower under control: no bouncing.'],
    mistakes: ['Standing up more with every rep.', 'Yanking with your lower back.'],
  }),
  E('dbRow', 'Dumbbell Row', {
    demo: 'dbRow', pattern: 'hpull', group: 'back', muscles: ['lats', 'upper back'], equip: 'dumbbell', inc: 5,
    cues: ['Flat back, hinge at the hips.', 'Row the dumbbells toward your hips, not your chest.', 'Elbows close to your body.', 'Full stretch at the bottom.'],
    mistakes: ['Shrugging the weight up.', 'Twisting your torso.'],
  }),
  E('seatedCableRow', 'Seated Cable Row', {
    demo: 'seatedCableRow', pattern: 'hpull', group: 'back', muscles: ['upper back', 'lats'], equip: 'cable', inc: 10,
    cues: ['Chest tall, slight knee bend.', 'Pull the handle to your belly button.', 'Squeeze your shoulder blades together.', 'Reach forward for the stretch without rounding.'],
    mistakes: ['Rocking back and forth.', 'Shrugging.'],
  }),
  E('invertedRow', 'Inverted Row', {
    demo: 'invertedRow', pattern: 'hpull', group: 'back', muscles: ['upper back', 'lats', 'biceps'], equip: 'bar', bw: true,
    cues: ['Hang under a bar or rings at waist height, heels on the floor.', 'Body in a straight plank line.', 'Pull your chest to the bar.', 'Feet further forward = harder.'],
    mistakes: ['Hips sagging.', 'Reaching with your chin.'],
  }),
  E('facePull', 'Face Pull', {
    demo: 'facePull', pattern: 'rearDelt', group: 'shoulders', muscles: ['rear delts', 'upper back'], equip: 'cable', inc: 5,
    cues: ['Rope at face height.', 'Pull toward your face, splitting the rope apart.', 'Finish like a double-biceps pose.', 'Light weight, perfect reps.'],
    mistakes: ['Too heavy so you lean back.', 'Pulling to your chest.'],
  }),

  // ---------------- SHOULDERS ----------------
  E('overheadPress', 'Overhead Press', {
    demo: 'overheadPress', pattern: 'vpush', group: 'shoulders', muscles: ['shoulders', 'triceps', 'core'], equip: 'barbell', inc: 5,
    cues: ['Bar on your front delts, grip just outside your shoulders.', 'Squeeze your glutes and abs: no leaning back.', 'Move your head back, press, then head through at the top.', 'Lock out with the bar over mid-foot.'],
    mistakes: ['Leaning back into a standing incline press.', 'Pressing the bar out in front of you.'],
  }),
  E('dbShoulderPress', 'Dumbbell Shoulder Press', {
    demo: 'dbShoulderPress', pattern: 'vpush', group: 'shoulders', muscles: ['shoulders', 'triceps'], equip: 'dumbbell', inc: 5,
    cues: ['Dumbbells at ear height, palms forward.', 'Press up and slightly in.', 'Ribs down: don’t arch.', 'Control the way down.'],
    mistakes: ['Lowering only halfway.', 'Arching your back.'],
  }),
  E('pikePushUp', 'Pike Push-Up', {
    demo: 'pikePushUp', pattern: 'vpush', group: 'shoulders', muscles: ['shoulders', 'triceps'], equip: 'bodyweight', bw: true,
    cues: ['Hips high, body in an upside-down V.', 'Lower the top of your head toward the floor in front of your hands.', 'Press back up.', 'Feet on a box to make it harder.'],
    mistakes: ['Turning it into a regular push-up.', 'Elbows flared straight out.'],
  }),
  E('wallHandstandHold', 'Wall Handstand Hold', {
    demo: 'wallHandstandHold', pattern: 'vpush', group: 'shoulders', muscles: ['shoulders', 'triceps', 'core'], equip: 'bodyweight', bw: true, unit: 'sec',
    cues: ['Kick up with your chest facing the wall, or walk your feet up the wall.', 'Lock your elbows, push the floor away, shrug up toward your ears.', 'Squeeze your glutes and abs: no banana back.', 'Come down under control.'],
    mistakes: ['Bent elbows.', 'Collapsing into your lower back.'],
  }),
  E('ytwRaise', 'Prone Y-T-W Raise', {
    demo: 'ytwRaise', pattern: 'rearDelt', group: 'shoulders', muscles: ['rear delts', 'upper back'], equip: 'bodyweight', bw: true,
    cues: ['Lie face down, arms overhead, thumbs up.', 'Lift into a Y, then a T, then a W. That’s 1 rep.', 'Squeeze your shoulder blades on every letter.', 'Slow and strict. Holding light plates makes it harder.'],
    mistakes: ['Lifting with your lower back.', 'Rushing through the letters.'],
  }),
  E('lateralRaise', 'Lateral Raise', {
    demo: 'lateralRaise', pattern: 'sideDelt', group: 'shoulders', muscles: ['side delts'], equip: 'dumbbell', inc: 5,
    cues: ['Slight lean forward, soft elbows.', 'Lead with your elbows out to the side.', 'Stop at shoulder height.', '2-3 seconds down.'],
    mistakes: ['Swinging with your whole body.', 'Shrugging with your traps.'],
  }),

  // ---------------- ARMS ----------------
  E('bicepCurl', 'Dumbbell Curl', {
    demo: 'bicepCurl', pattern: 'biceps', group: 'arms', muscles: ['biceps'], equip: 'dumbbell', inc: 5,
    cues: ['Elbows pinned at your sides.', 'Turn your pinky up as you curl.', 'Squeeze at the top.', 'Slow 2-3 second lower.'],
    mistakes: ['Swinging your back.', 'Elbows drifting forward.'],
  }),
  E('hammerCurl', 'Hammer Curl', {
    demo: 'hammerCurl', pattern: 'biceps', group: 'arms', muscles: ['biceps', 'forearms'], equip: 'dumbbell', inc: 5,
    cues: ['Palms facing each other the whole rep.', 'Elbows stay at your sides.', 'Curl to shoulder height.', 'Control the lower.'],
    mistakes: ['Using momentum.', 'Short reps.'],
  }),
  E('barbellCurl', 'Barbell Curl', {
    demo: 'barbellCurl', pattern: 'biceps', group: 'arms', muscles: ['biceps'], equip: 'barbell', inc: 5,
    cues: ['Shoulder-width underhand grip.', 'Elbows pinned, stand tall.', 'Curl to the top and squeeze.', 'Don’t let your elbows swing forward.'],
    mistakes: ['Leaning back to swing it up.', 'Dropping the bar on the way down.'],
  }),
  E('skullCrusher', 'Skull Crusher', {
    demo: 'skullCrusher', pattern: 'triceps', group: 'arms', muscles: ['triceps'], equip: 'barbell', inc: 5,
    cues: ['Arms angled slightly back toward your head.', 'Only your elbows bend: upper arms stay still.', 'Lower to just above your forehead.', 'Extend and squeeze your triceps.'],
    mistakes: ['Elbows flaring out wide.', 'Turning it into a pullover.'],
  }),
  E('overheadExtension', 'Overhead Triceps Extension', {
    demo: 'overheadExtension', pattern: 'triceps', group: 'arms', muscles: ['triceps'], equip: 'dumbbell', inc: 5,
    cues: ['Hold one dumbbell overhead with both hands.', 'Elbows point forward and stay narrow.', 'Lower behind your head for a deep stretch.', 'Extend fully.'],
    mistakes: ['Elbows flaring way out.', 'Arching your lower back.'],
  }),
  E('tricepPushdown', 'Triceps Pushdown', {
    demo: 'tricepPushdown', pattern: 'triceps', group: 'arms', muscles: ['triceps'], equip: 'cable', inc: 5,
    cues: ['Elbows pinned to your sides.', 'Push down until your arms are locked.', 'Squeeze 1 second.', 'Only your forearms move.'],
    mistakes: ['Leaning over the weight.', 'Elbows drifting forward.'],
  }),
  E('diamondPushUp', 'Diamond Push-Up', {
    demo: 'diamondPushUp', pattern: 'triceps', group: 'arms', muscles: ['triceps', 'chest'], equip: 'bodyweight', bw: true,
    cues: ['Hands together under your chest in a diamond.', 'Elbows track back along your sides.', 'Body in one straight line.', 'Chest to your hands.'],
    mistakes: ['Elbows flaring.', 'Hips sagging.'],
  }),
  E('underhandInvertedRow', 'Underhand Inverted Row', {
    demo: 'underhandInvertedRow', pattern: 'biceps', group: 'arms', muscles: ['biceps', 'upper back'], equip: 'bar', bw: true,
    cues: ['Palms facing you on a low bar, heels on the floor.', 'Body in a straight plank line.', 'Pull your chest to the bar, think “curl with your whole body”.', 'Slow 3-second lower to torch the biceps.'],
    mistakes: ['Hips sagging.', 'Short reps.'],
  }),
  E('benchDip', 'Bench Dip', {
    demo: 'benchDip', pattern: 'triceps', group: 'arms', muscles: ['triceps'], equip: 'bodyweight', bw: true,
    cues: ['Hands on a bench or chair behind you, fingers forward.', 'Keep your butt close to the bench.', 'Lower until your elbows hit 90 degrees.', 'Feet up on another chair to make it harder.'],
    mistakes: ['Shoulders rolling forward at the bottom.', 'Elbows flaring out.'],
  }),
  E('closeGripPushUp', 'Close-Grip Push-Up', {
    demo: 'diamondPushUp', pattern: 'triceps', group: 'arms', muscles: ['triceps', 'chest'], equip: 'bodyweight', bw: true,
    cues: ['Hands just inside shoulder width.', 'Elbows brush your ribs on the way down.', 'Squeeze your glutes: straight line.', 'Lock out hard at the top.'],
    mistakes: ['Elbows flaring.', 'Hips sagging.'],
    demoNote: 'Tags shows the diamond version: same elbow path, just bring your hands a little wider.',
  }),
  E('farmerCarry', 'Farmer Carry', {
    demo: 'farmerCarry', pattern: 'carry', group: 'arms', muscles: ['forearms', 'traps', 'core'], equip: 'dumbbell', inc: 10, unit: 'sec',
    cues: ['Heavy dumbbells or kettlebells, one in each hand.', 'Shoulders back, chest up.', 'Short, quick steps.', 'Crush the handles.'],
    mistakes: ['Leaning to one side.', 'Shrugging the weights up.'],
  }),

  // ---------------- ABS / CORE ----------------
  E('plank', 'Plank', {
    demo: 'plank', pattern: 'core', group: 'abs', muscles: ['abs', 'core'], equip: 'bodyweight', bw: true, unit: 'sec',
    cues: ['Elbows under your shoulders.', 'Squeeze your glutes and quads.', 'Pull your elbows toward your toes without moving them.', 'Breathe. Don’t hold your breath.'],
    mistakes: ['Butt in the air.', 'Hips sagging.'],
  }),
  E('sidePlank', 'Side Plank', {
    demo: 'sidePlank', pattern: 'core', group: 'abs', muscles: ['obliques', 'core'], equip: 'bodyweight', bw: true, unit: 'sec',
    cues: ['Elbow under your shoulder.', 'Hips up: straight line head to feet.', 'Top arm to the sky.', 'Do both sides.'],
    mistakes: ['Hips dropping.', 'Rolling forward.'],
  }),
  E('hangingLegRaise', 'Hanging Leg Raise', {
    demo: 'hangingLegRaise', pattern: 'core', group: 'abs', muscles: ['lower abs', 'hip flexors'], equip: 'bar', bw: true,
    cues: ['Dead hang, shoulders active.', 'Raise your legs to at least parallel, tilting your pelvis up.', 'No swinging: pause at the bottom.', 'Bend your knees to make it easier.'],
    mistakes: ['Swinging for momentum.', 'Only lifting with your hip flexors.'],
  }),
  E('crunch', 'Crunch', {
    demo: 'crunch', pattern: 'core', group: 'abs', muscles: ['abs'], equip: 'bodyweight', bw: true,
    cues: ['Hands lightly behind your head.', 'Curl your ribs toward your hips.', 'Exhale hard at the top.', 'Lower slowly.'],
    mistakes: ['Yanking on your neck.', 'Using momentum.'],
  }),
  E('bicycleCrunch', 'Bicycle Crunch', {
    demo: 'bicycleCrunch', pattern: 'core', group: 'abs', muscles: ['obliques', 'abs'], equip: 'bodyweight', bw: true,
    cues: ['Opposite elbow toward opposite knee.', 'Extend the other leg long.', 'Rotate through your ribs, not just your elbows.', 'Slow and controlled wins.'],
    mistakes: ['Pedaling fast with no rotation.', 'Pulling your head.'],
  }),
  E('russianTwist', 'Russian Twist', {
    demo: 'russianTwist', pattern: 'core', group: 'abs', muscles: ['obliques'], equip: 'medball',
    cues: ['Lean back about 45 degrees, chest up.', 'Feet up for harder, down for easier.', 'Rotate your shoulders, not just your arms.', 'Touch the ball beside each hip.'],
    mistakes: ['Rounding your back.', 'Only moving your arms.'],
  }),
  E('deadBug', 'Dead Bug', {
    demo: 'deadBug', pattern: 'core', group: 'abs', muscles: ['deep core'], equip: 'bodyweight', bw: true,
    cues: ['Lower back pressed INTO the floor.', 'Extend opposite arm and leg slowly.', 'Exhale as you extend.', 'Back to the start, switch sides.'],
    mistakes: ['Lower back arching off the floor.', 'Rushing.'],
  }),
  E('hollowHold', 'Hollow Hold', {
    demo: 'hollowHold', pattern: 'core', group: 'abs', muscles: ['abs', 'core'], equip: 'bodyweight', bw: true, unit: 'sec',
    cues: ['Lower back glued to the floor.', 'Shoulders and legs a few inches off the ground.', 'Arms overhead, squeeze everything.', 'Bend your knees to make it easier.'],
    mistakes: ['Lower back popping up.', 'Holding your breath.'],
  }),
  E('abRollout', 'Ab Wheel Rollout', {
    demo: 'abRollout', pattern: 'core', group: 'abs', muscles: ['abs', 'core'], equip: 'bodyweight', bw: true,
    cues: ['Start on your knees, hands on the wheel under your shoulders.', 'Squeeze your glutes, tuck your pelvis.', 'Roll out as far as you can without your back sagging.', 'Pull back with your abs.'],
    mistakes: ['Lower back sagging (back pain incoming).', 'Leading with your hips on the way back.'],
  }),
  E('mountainClimbers', 'Mountain Climbers', {
    demo: 'mountainClimbers', pattern: 'conditioning', group: 'abs', muscles: ['core', 'shoulders', 'cardio'], equip: 'bodyweight', bw: true, unit: 'sec',
    cues: ['Push-up position, hands under your shoulders.', 'Drive your knees to your chest fast.', 'Keep your hips low and level.', 'Stay light on your toes.'],
    mistakes: ['Butt in the air.', 'Hands drifting forward.'],
  }),

  // ---------------- CARDIO / CONDITIONING ----------------
  E('burpee', 'Burpee', {
    demo: 'burpee', pattern: 'conditioning', group: 'cardio', muscles: ['full body', 'cardio'], equip: 'bodyweight', bw: true,
    cues: ['Squat, hands down, jump your feet back.', 'Chest to the floor.', 'Jump your feet in, explode up with arms overhead.', 'Find a rhythm you can hold.'],
    mistakes: ['Sagging push-up.', 'Landing hard on locked knees.'],
  }),
  E('jumpingJacks', 'Jumping Jacks', {
    demo: 'jumpingJacks', pattern: 'conditioning', group: 'cardio', muscles: ['cardio'], equip: 'bodyweight', bw: true, unit: 'sec',
    cues: ['Light on the balls of your feet.', 'Arms all the way overhead.', 'Stay rhythmic.', 'Use as a warm-up or a finisher.'],
    mistakes: ['Flat-footed landings.', 'Lazy half arms.'],
  }),
  E('highKnees', 'High Knees', {
    demo: 'highKnees', pattern: 'conditioning', group: 'cardio', muscles: ['cardio', 'hip flexors'], equip: 'bodyweight', bw: true, unit: 'sec',
    cues: ['Drive your knees to hip height.', 'Pump your arms.', 'Stay tall, quick feet.', 'Go all out for short bursts.'],
    mistakes: ['Leaning back.', 'Knees barely rising.'],
  }),
  E('jumpRope', 'Jump Rope', {
    demo: 'jumpRope', pattern: 'conditioning', group: 'cardio', muscles: ['calves', 'cardio'], equip: 'bodyweight', bw: true, unit: 'sec',
    cues: ['Small hops, just high enough to clear the rope.', 'Turn the rope with your wrists, not your arms.', 'Elbows close to your sides.', 'Stay on the balls of your feet.'],
    mistakes: ['Big donkey-kick jumps.', 'Swinging from your shoulders.'],
  }),
  E('medBallSlam', 'Med Ball Slam', {
    demo: 'medBallSlam', pattern: 'conditioning', group: 'cardio', muscles: ['full body', 'core'], equip: 'medball',
    cues: ['Ball overhead, rise up on your toes.', 'SLAM it down with your whole body.', 'Hinge and squat to pick it up.', 'Every rep is violent.'],
    mistakes: ['Rounding your back to pick it up.', 'Using only your arms.'],
  }),
  E('rower', 'Rower Intervals', {
    demo: null, pattern: 'machineCardio', group: 'cardio', muscles: ['full body', 'cardio'], equip: 'cardio-machine', unit: 'min',
    cues: ['Legs, then hips, then arms. Reverse on the way back.', 'Drive hard with your legs.', 'Keep your stroke rate around 24-30.', 'Watch your 500m split.'],
    mistakes: ['Pulling with your arms first.', 'Rushing the slide forward.'],
  }),
  E('bike', 'Assault / Air Bike Sprints', {
    demo: null, pattern: 'machineCardio', group: 'cardio', muscles: ['legs', 'cardio'], equip: 'cardio-machine', unit: 'min',
    cues: ['Push AND pull with your arms.', 'All out on the work intervals.', 'Easy pedaling during rest.', 'Track calories per interval.'],
    mistakes: ['Pacing the sprints.', 'Skipping the cooldown.'],
  }),
  E('treadmillSprint', 'Treadmill / Track Sprints', {
    demo: 'highKnees', pattern: 'machineCardio', group: 'cardio', muscles: ['legs', 'cardio'], equip: 'cardio-machine', unit: 'min',
    cues: ['Warm up 5 minutes first.', 'Sprint 15-30 seconds, walk 60-90.', 'Tall posture, drive your knees.', 'Stop when your speed drops off.'],
    mistakes: ['Holding the rails.', 'No warm-up (hamstring pull speedrun).'],
    demoNote: 'Tags shows high knees: same knee drive and arm pump you want when you sprint.',
  }),
  E('inclineWalk', 'Incline Walk (Zone 2)', {
    demo: null, pattern: 'machineCardio', group: 'cardio', muscles: ['legs', 'cardio'], equip: 'cardio-machine', unit: 'min',
    cues: ['Incline 10-12%, speed 3.0-3.5 mph.', 'You should be able to talk in full sentences.', 'Don’t hold the rails.', '30-45 minutes burns fat without killing your legs.'],
    mistakes: ['Hanging on the handrails.', 'Going so hard it becomes HIIT.'],
  }),
];

export const CORE_BY_ID = Object.fromEntries(CORE.map((e) => [e.id, e]));

export const GROUPS = [
  { id: 'abs', label: 'Abs', emoji: '🔥' },
  { id: 'arms', label: 'Arms', emoji: '💪' },
  { id: 'legs', label: 'Legs', emoji: '🦵' },
  { id: 'chest', label: 'Chest', emoji: '🛡️' },
  { id: 'back', label: 'Back', emoji: '🪽' },
  { id: 'shoulders', label: 'Shoulders', emoji: '🥥' },
  { id: 'full', label: 'Full Body', emoji: '⚡' },
  { id: 'cardio', label: 'Cardio', emoji: '🫀' },
  { id: 'quick', label: 'Quick 20', emoji: '⏱️' },
];
