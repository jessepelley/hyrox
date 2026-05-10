/* Hyrox Trainer — data
 * All defaults below are CONFIGURABLE in Settings or by editing this file.
 * Exact official Hyrox station weights/distances should be verified against
 * the current rulebook at hyrox.com — they are reproduced here as best-effort
 * defaults to be proof-read by the user.
 */
(function () {
  "use strict";

  // ---------- Hyrox race format ----------
  // Race = 8 x 1km runs alternating with 8 functional stations, in order.
  // Divisions: open / pro / doubles / mixed-doubles. We model open + pro for both genders.
  const RACE_FORMAT = {
    runDistanceM: 1000,
    runs: 8,
    totalDistanceKm: 8, // run distance; station distances are extra
  };

  // Station defaults. weight* are in kg. Distance/reps as published by Hyrox.
  // Each station has multiple division variants for default targets.
  const STATIONS = [
    {
      id: "ski-erg",
      name: "SkiErg",
      order: 1,
      target: { distanceM: 1000 },
      variants: {
        "open-male":   { distanceM: 1000 },
        "open-female": { distanceM: 1000 },
        "pro-male":    { distanceM: 1000 },
        "pro-female":  { distanceM: 1000 },
      },
      cues: [
        "Drive with hips and core, not just arms.",
        "Pull cables down past your hips, then let them rise smoothly.",
        "Aim for a damper setting around 5–7 to start; adjust to feel."
      ]
    },
    {
      id: "sled-push",
      name: "Sled Push",
      order: 2,
      target: { distanceM: 50 },
      variants: {
        "open-male":   { distanceM: 50, weightKg: 152 },  // total sled weight
        "open-female": { distanceM: 50, weightKg: 102 },
        "pro-male":    { distanceM: 50, weightKg: 202 },
        "pro-female":  { distanceM: 50, weightKg: 152 },
      },
      cues: [
        "Hands high on the poles, arms straight, drive through legs.",
        "Stay low with a flat back; chest near the sled.",
        "Take short, choppy steps — keep the sled moving."
      ]
    },
    {
      id: "sled-pull",
      name: "Sled Pull",
      order: 3,
      target: { distanceM: 50 }, // 25m pull, walk back, pull again
      variants: {
        "open-male":   { distanceM: 50, weightKg: 103 },
        "open-female": { distanceM: 50, weightKg: 78 },
        "pro-male":    { distanceM: 50, weightKg: 153 },
        "pro-female":  { distanceM: 50, weightKg: 103 },
      },
      cues: [
        "Sit back in your hips, lean back, alternate hand-over-hand.",
        "Keep elbows tight, drive heels into floor.",
        "After the pull, jog back fast with the rope to reset."
      ]
    },
    {
      id: "burpee-broad-jump",
      name: "Burpee Broad Jumps",
      order: 4,
      target: { distanceM: 80 },
      variants: {
        "open-male":   { distanceM: 80 },
        "open-female": { distanceM: 80 },
        "pro-male":    { distanceM: 80 },
        "pro-female":  { distanceM: 80 },
      },
      cues: [
        "Chest must touch the floor at the bottom of every burpee.",
        "Two-foot takeoff, two-foot landing on every jump.",
        "Pace: don't blow up. Stay tall and breathe between reps."
      ]
    },
    {
      id: "row",
      name: "Rowing",
      order: 5,
      target: { distanceM: 1000 },
      variants: {
        "open-male":   { distanceM: 1000 },
        "open-female": { distanceM: 1000 },
        "pro-male":    { distanceM: 1000 },
        "pro-female":  { distanceM: 1000 },
      },
      cues: [
        "Drive: legs, then back, then arms. Recover: arms, back, legs.",
        "Strap feet so balls of feet stay rooted at the catch.",
        "Damper 4–6 is plenty for most athletes."
      ]
    },
    {
      id: "farmers-carry",
      name: "Farmers Carry",
      order: 6,
      target: { distanceM: 200 },
      variants: {
        "open-male":   { distanceM: 200, weightKgEach: 24 },
        "open-female": { distanceM: 200, weightKgEach: 16 },
        "pro-male":    { distanceM: 200, weightKgEach: 32 },
        "pro-female":  { distanceM: 200, weightKgEach: 24 },
      },
      cues: [
        "Stand tall, shoulders back, ribcage stacked over hips.",
        "Use kettlebells — grip is usually the limiter, not legs.",
        "Break it into segments mentally: 4 x 50m chunks."
      ]
    },
    {
      id: "sandbag-lunges",
      name: "Sandbag Lunges",
      order: 7,
      target: { distanceM: 100 },
      variants: {
        "open-male":   { distanceM: 100, weightKg: 20 },
        "open-female": { distanceM: 100, weightKg: 10 },
        "pro-male":    { distanceM: 100, weightKg: 30 },
        "pro-female":  { distanceM: 100, weightKg: 20 },
      },
      cues: [
        "Sandbag rides high on shoulders/upper back, not the neck.",
        "Back knee must touch the floor for the rep to count.",
        "Long, controlled steps — no half-reps when fatigued."
      ]
    },
    {
      id: "wall-balls",
      name: "Wall Balls",
      order: 8,
      target: { reps: 100 },
      variants: {
        "open-male":   { reps: 100, weightKg: 6, targetHeightFt: 10 },
        "open-female": { reps: 100, weightKg: 4, targetHeightFt: 9 },
        "pro-male":    { reps: 100, weightKg: 9, targetHeightFt: 10 },
        "pro-female":  { reps: 100, weightKg: 6, targetHeightFt: 9 },
      },
      cues: [
        "Hip crease below knee at the bottom; stand fully at the top.",
        "Catch the ball low and ride it into the next squat.",
        "Break early into manageable sets (e.g. 25/25/25/25)."
      ]
    },
  ];

  // ---------- Exercise library (training, not race stations) ----------
  // Categories: upper, lower, cardio, core, mobility, hyrox (race-specific)
  const EXERCISES = [
    // Upper
    { id: "push-up", name: "Push-up", category: "upper",
      desc: "Classic body-weight pressing movement. Keep elbows at ~45°, body in a straight line.",
      defaults: { sets: 3, reps: 10 } },
    { id: "bench-press", name: "Bench Press", category: "upper",
      desc: "Barbell or dumbbell. Lower with control to mid-chest, drive up with feet planted.",
      defaults: { sets: 4, reps: 8, weightKg: 40 } },
    { id: "overhead-press", name: "Overhead Press", category: "upper",
      desc: "Press a barbell or dumbbells overhead from the shoulders. Brace abs hard.",
      defaults: { sets: 3, reps: 8, weightKg: 25 } },
    { id: "pull-up", name: "Pull-up", category: "upper",
      desc: "Body-weight vertical pull. Use bands or jumping pull-ups if needed.",
      defaults: { sets: 3, reps: 5 } },
    { id: "bent-row", name: "Bent-over Row", category: "upper",
      desc: "Hinge at hips, flat back. Pull bar/dumbbells to lower ribs.",
      defaults: { sets: 4, reps: 8, weightKg: 35 } },
    { id: "db-row", name: "Single-arm Dumbbell Row", category: "upper",
      desc: "One knee on a bench, opposite hand pulls a dumbbell from floor to hip.",
      defaults: { sets: 3, reps: 10, weightKg: 16 } },
    { id: "dip", name: "Tricep Dip", category: "upper",
      desc: "Bench or parallel bars. Lower until arms are ~90°, press back up.",
      defaults: { sets: 3, reps: 10 } },

    // Lower
    { id: "back-squat", name: "Back Squat", category: "lower",
      desc: "Barbell on upper back. Hip crease below knee, drive heels through floor.",
      defaults: { sets: 4, reps: 8, weightKg: 60 } },
    { id: "front-squat", name: "Front Squat", category: "lower",
      desc: "Bar racked on front shoulders. Upright torso, elbows high.",
      defaults: { sets: 4, reps: 6, weightKg: 45 } },
    { id: "goblet-squat", name: "Goblet Squat", category: "lower",
      desc: "Hold one dumbbell or kettlebell at chest. Great squat builder.",
      defaults: { sets: 3, reps: 12, weightKg: 20 } },
    { id: "deadlift", name: "Deadlift", category: "lower",
      desc: "Lift bar from floor to standing. Neutral spine, push the floor away.",
      defaults: { sets: 4, reps: 5, weightKg: 80 } },
    { id: "rdl", name: "Romanian Deadlift", category: "lower",
      desc: "Hip hinge with slight knee bend. Bar travels close to legs.",
      defaults: { sets: 3, reps: 10, weightKg: 50 } },
    { id: "walking-lunge", name: "Walking Lunge", category: "lower",
      desc: "Long step, back knee taps floor, drive through front heel.",
      defaults: { sets: 3, reps: 20, weightKg: 0 } },
    { id: "bss", name: "Bulgarian Split Squat", category: "lower",
      desc: "Rear foot elevated. Lower with control, drive up through front heel.",
      defaults: { sets: 3, reps: 10 } },
    { id: "step-up", name: "Box Step-up", category: "lower",
      desc: "Drive through the heel of the planted foot to stand up onto the box.",
      defaults: { sets: 3, reps: 12 } },
    { id: "glute-bridge", name: "Hip Thrust", category: "lower",
      desc: "Shoulders on bench, drive hips up to lockout. Squeeze glutes hard.",
      defaults: { sets: 3, reps: 10, weightKg: 60 } },

    // Cardio
    { id: "easy-run", name: "Easy Run", category: "cardio",
      desc: "Conversational pace. Should be able to talk in full sentences.",
      defaults: { distanceKm: 5 } },
    { id: "tempo-run", name: "Tempo Run", category: "cardio",
      desc: "Comfortably hard pace, sustainable for 20–40 min. Builds Hyrox-relevant aerobic capacity.",
      defaults: { distanceKm: 6 } },
    { id: "intervals", name: "Run Intervals", category: "cardio",
      desc: "e.g. 6 x 800m at 5K pace with equal recovery jog. Build top-end speed.",
      defaults: { sets: 6, distanceM: 800 } },
    { id: "long-run", name: "Long Run", category: "cardio",
      desc: "Slow, long aerobic effort. Builds the engine that carries you between stations.",
      defaults: { distanceKm: 10 } },
    { id: "row-cardio", name: "Row (Conditioning)", category: "cardio",
      desc: "Off-station rowing. Steady state or intervals.",
      defaults: { distanceM: 2000 } },
    { id: "ski-cardio", name: "SkiErg (Conditioning)", category: "cardio",
      desc: "Off-station SkiErg work. Great for upper-body endurance carryover.",
      defaults: { distanceM: 1500 } },
    { id: "bike-cardio", name: "Bike Erg / Assault Bike", category: "cardio",
      desc: "Low-impact engine work. Use when you need to spare your legs from running.",
      defaults: { distanceKm: 8 } },
    { id: "jump-rope", name: "Jump Rope", category: "cardio",
      desc: "Single-unders or doubles. Cheap conditioning and ankle stiffness.",
      defaults: { sets: 5, reps: 100 } },

    // Core
    { id: "plank", name: "Plank", category: "core",
      desc: "Straight line from heels to head. Squeeze glutes and abs.",
      defaults: { sets: 3, timeSec: 45 } },
    { id: "side-plank", name: "Side Plank", category: "core",
      desc: "Hold each side. Hips up, body in one line.",
      defaults: { sets: 3, timeSec: 30 } },
    { id: "hollow-hold", name: "Hollow Hold", category: "core",
      desc: "Lower back pressed to floor, legs and shoulders off the ground.",
      defaults: { sets: 4, timeSec: 30 } },
    { id: "deadbug", name: "Dead Bug", category: "core",
      desc: "Opposite arm/leg extends slowly while keeping low back glued to floor.",
      defaults: { sets: 3, reps: 12 } },

    // Mobility / recovery
    { id: "mobility-flow", name: "Mobility Flow", category: "mobility",
      desc: "10–15 min flow: hips, ankles, T-spine, shoulders. Find a routine you'll actually do.",
      defaults: { timeSec: 600 } },
    { id: "easy-walk", name: "Easy Walk", category: "mobility",
      desc: "30–45 min Zone 1 walk. Excellent recovery between hard days.",
      defaults: { timeSec: 1800 } },

    // Hyrox-specific (training versions of stations)
    { id: "hyrox-sim-half", name: "Hyrox Half Simulation", category: "hyrox",
      desc: "Half-distance sim: 4 x 500m run + 4 stations at half volume. Race-specific session.",
      defaults: {} },
    { id: "hyrox-sim-full", name: "Hyrox Full Simulation", category: "hyrox",
      desc: "Full race simulation. Do these sparingly (every 3–4 weeks at most).",
      defaults: {} },
    { id: "hyrox-station-blocks", name: "Station Block Practice", category: "hyrox",
      desc: "Drill 2–3 stations back-to-back with a short run between. Builds transitions.",
      defaults: {} },
    { id: "compromised-running", name: "Compromised Running", category: "hyrox",
      desc: "Run intervals with a station between each rep (e.g. 5 x [400m run + 25 wall balls]).",
      defaults: { sets: 5 } },
  ];

  function exercisesByCategory(cat) {
    return EXERCISES.filter(e => e.category === cat);
  }
  function findExercise(id) {
    return EXERCISES.find(e => e.id === id);
  }
  function findStation(id) {
    return STATIONS.find(s => s.id === id);
  }

  // ---------- Templates ----------
  // A template is a function that, given a race date, generates a plan: an array
  // of { dayOffsetFromToday, workout } where workout = { title, items, focus }.
  // Plans here are anchored backward from race date so the user trains TOWARD it.

  function makeWorkout(title, focus, items) {
    return { title, focus, items };
  }
  // Workout item shape:
  //   { exerciseId, sets, reps, weightKg, distanceM, distanceKm, timeSec, notes }

  // 8-week beginner program (3 lifts/week + 2-3 cardio + 1 hyrox-specific + 1 rest)
  function beginner8Week() {
    const weeks = [];
    for (let w = 1; w <= 8; w++) {
      const week = [];
      // Mon — Upper
      week.push(makeWorkout(`W${w} Mon · Upper Body`, "upper", [
        { exerciseId: "push-up",       sets: 3, reps: 10 },
        { exerciseId: "bench-press",   sets: 4, reps: 8,  weightKg: 40 + (w - 1) * 2 },
        { exerciseId: "db-row",        sets: 3, reps: 10, weightKg: 16 },
        { exerciseId: "overhead-press",sets: 3, reps: 8,  weightKg: 25 },
        { exerciseId: "plank",         sets: 3, timeSec: 45 + (w - 1) * 5 },
      ]));
      // Tue — Cardio (easy/tempo alternating)
      const isTempoDay = w % 2 === 0;
      week.push(makeWorkout(`W${w} Tue · ${isTempoDay ? "Tempo" : "Easy"} Run`, "cardio", [
        { exerciseId: isTempoDay ? "tempo-run" : "easy-run", distanceKm: 4 + Math.floor(w / 2) },
      ]));
      // Wed — Lower
      week.push(makeWorkout(`W${w} Wed · Lower Body`, "lower", [
        { exerciseId: "back-squat",  sets: 4, reps: 8, weightKg: 60 + (w - 1) * 2.5 },
        { exerciseId: "rdl",         sets: 3, reps: 10, weightKg: 50 + (w - 1) * 2.5 },
        { exerciseId: "walking-lunge", sets: 3, reps: 20 },
        { exerciseId: "deadbug",     sets: 3, reps: 12 },
      ]));
      // Thu — Hyrox specific
      week.push(makeWorkout(`W${w} Thu · Hyrox Stations`, "hyrox", [
        { exerciseId: "hyrox-station-blocks", notes: "3 rounds: 400m run + 25 wall balls + 50m sled push (light)." },
      ]));
      // Fri — Rest / mobility
      week.push(makeWorkout(`W${w} Fri · Mobility`, "mobility", [
        { exerciseId: "mobility-flow", timeSec: 900 },
        { exerciseId: "easy-walk", timeSec: 1800 },
      ]));
      // Sat — Long run
      week.push(makeWorkout(`W${w} Sat · Long Run`, "cardio", [
        { exerciseId: "long-run", distanceKm: 6 + w },
      ]));
      // Sun — Compromised running
      week.push(makeWorkout(`W${w} Sun · Compromised Running`, "hyrox", [
        { exerciseId: "compromised-running", sets: 4 + Math.floor(w / 4),
          notes: `${4 + Math.floor(w / 4)} x [400m run + 20 burpees]` },
      ]));
      weeks.push(week);
    }
    return weeks;
  }

  // 8-week intermediate program — heavier and more Hyrox-specific
  function intermediate8Week() {
    const weeks = [];
    for (let w = 1; w <= 8; w++) {
      const week = [];
      week.push(makeWorkout(`W${w} Mon · Upper Strength`, "upper", [
        { exerciseId: "bench-press",   sets: 5, reps: 5,  weightKg: 60 + (w - 1) * 2.5 },
        { exerciseId: "pull-up",       sets: 4, reps: 6 },
        { exerciseId: "overhead-press",sets: 4, reps: 6,  weightKg: 35 },
        { exerciseId: "bent-row",      sets: 4, reps: 8,  weightKg: 50 },
        { exerciseId: "hollow-hold",   sets: 4, timeSec: 40 },
      ]));
      week.push(makeWorkout(`W${w} Tue · Run Intervals`, "cardio", [
        { exerciseId: "intervals", sets: 6, distanceM: 800, notes: "6x800m at 5K pace, equal recovery." },
      ]));
      week.push(makeWorkout(`W${w} Wed · Lower Strength`, "lower", [
        { exerciseId: "back-squat",  sets: 5, reps: 5,  weightKg: 90 + (w - 1) * 2.5 },
        { exerciseId: "deadlift",    sets: 4, reps: 5,  weightKg: 110 + (w - 1) * 2.5 },
        { exerciseId: "bss",         sets: 3, reps: 10 },
        { exerciseId: "glute-bridge",sets: 3, reps: 10, weightKg: 80 },
      ]));
      week.push(makeWorkout(`W${w} Thu · Hyrox Sim (Half)`, "hyrox", [
        { exerciseId: "hyrox-sim-half", notes: "4 x 500m run + 4 stations at half volume." },
      ]));
      week.push(makeWorkout(`W${w} Fri · Recovery`, "mobility", [
        { exerciseId: "mobility-flow", timeSec: 900 },
        { exerciseId: "easy-walk", timeSec: 2400 },
      ]));
      week.push(makeWorkout(`W${w} Sat · Long Run`, "cardio", [
        { exerciseId: "long-run", distanceKm: 10 + w },
      ]));
      week.push(makeWorkout(`W${w} Sun · Compromised Running`, "hyrox", [
        { exerciseId: "compromised-running", sets: 6,
          notes: "6 x [400m run + 25 wall balls + 50m farmers carry]" },
      ]));
      weeks.push(week);
    }
    return weeks;
  }

  // 1-week race-week taper. Only one week of content, anchored to race date.
  function raceWeek() {
    return [[
      makeWorkout("Mon · Easy Mobility", "mobility", [
        { exerciseId: "mobility-flow", timeSec: 600 },
        { exerciseId: "easy-walk", timeSec: 1800 },
      ]),
      makeWorkout("Tue · Short Activation", "hyrox", [
        { exerciseId: "easy-run", distanceKm: 3 },
        { exerciseId: "hyrox-station-blocks", notes: "1 round: 400m + 20 wall balls + 100m farmers carry, easy." },
      ]),
      makeWorkout("Wed · Shake-out Run", "cardio", [
        { exerciseId: "easy-run", distanceKm: 4 },
      ]),
      makeWorkout("Thu · Mobility & Mental Prep", "mobility", [
        { exerciseId: "mobility-flow", timeSec: 900 },
      ]),
      makeWorkout("Fri · Race Primer", "hyrox", [
        { exerciseId: "easy-run", distanceKm: 2 },
        { exerciseId: "hyrox-station-blocks", notes: "5 wall balls + 20 burpees + 200m run. Wake the system, don't tax it." },
      ]),
      makeWorkout("Sat · Travel / Rest", "mobility", [
        { exerciseId: "easy-walk", timeSec: 1800 },
      ]),
      makeWorkout("Sun · 🏁 RACE DAY", "hyrox", [
        { exerciseId: "hyrox-sim-full", notes: "Race day! Eat, hydrate, warm up well, then send it." },
      ]),
    ]];
  }

  const TEMPLATES = {
    "beginner-8wk":     { name: "Beginner — 8 weeks", weeks: 8, build: beginner8Week },
    "intermediate-8wk": { name: "Intermediate — 8 weeks", weeks: 8, build: intermediate8Week },
    "race-week":        { name: "Race Week (taper)", weeks: 1, build: raceWeek },
  };

  // ---------- Helpers ----------
  function categoryLabel(c) {
    return ({
      upper:  "Upper Body",
      lower:  "Lower Body",
      cardio: "Cardio",
      core:   "Core",
      mobility: "Mobility",
      hyrox:  "Hyrox-specific",
    })[c] || c;
  }

  // Expose
  window.HX = {
    RACE_FORMAT,
    STATIONS,
    EXERCISES,
    TEMPLATES,
    findExercise,
    findStation,
    exercisesByCategory,
    categoryLabel,
  };
})();
