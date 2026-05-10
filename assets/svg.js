/* Hyrox Trainer — SVG stick-figure illustrations
 * Simple, theme-aware (uses currentColor) drawings for each Hyrox station
 * plus generic icons for the workout categories.
 */
(function () {
  "use strict";

  // Common SVG wrapper. All shapes use currentColor stroke so they inherit theme.
  function wrap(inner, viewBox) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox || "0 0 120 80"}"
      fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      ${inner}
    </svg>`;
  }

  // Reusable stick figure parts
  function head(cx, cy, r) { return `<circle cx="${cx}" cy="${cy}" r="${r}" />`; }
  function line(x1, y1, x2, y2, w) { return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${w ? `stroke-width="${w}"` : ""}/>`; }
  function rect(x, y, w, h, rx) { return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx || 1}"/>`; }
  function path(d) { return `<path d="${d}"/>`; }

  // --- Station-specific SVGs ---
  const SVG = {

    // SkiErg — figure pulling cables straight down
    "ski-erg": wrap(`
      ${line(20, 4, 20, 70, 1)}            <!-- cable column -->
      ${line(28, 6, 50, 22)}                <!-- left cable -->
      ${line(28, 6, 70, 18)}                <!-- right cable -->
      ${head(60, 24, 6)}                    <!-- head -->
      ${line(60, 30, 60, 50)}               <!-- torso -->
      ${line(60, 32, 50, 22)}               <!-- left arm to handle -->
      ${line(60, 32, 70, 18)}               <!-- right arm to handle -->
      ${line(60, 50, 50, 70)}               <!-- left leg -->
      ${line(60, 50, 72, 70)}               <!-- right leg -->
    `),

    // Sled Push — leaning forward into a rectangle
    "sled-push": wrap(`
      ${rect(78, 50, 36, 14, 2)}            <!-- sled -->
      ${line(80, 64, 86, 72)} ${line(106, 64, 112, 72)} <!-- runners -->
      ${head(50, 22, 6)}                    <!-- head -->
      ${line(48, 28, 70, 50)}               <!-- torso lean -->
      ${line(54, 30, 78, 52)}               <!-- arms forward to sled -->
      ${line(70, 50, 60, 70)}               <!-- back leg -->
      ${line(70, 50, 78, 70)}               <!-- front leg -->
    `),

    // Sled Pull — leaning back, rope to sled behind
    "sled-pull": wrap(`
      ${rect(82, 50, 32, 14, 2)}            <!-- sled (right) -->
      ${line(84, 64, 90, 72)} ${line(106, 64, 112, 72)}
      ${path("M82 56 Q60 50 40 40")}        <!-- rope curve -->
      ${head(34, 22, 6)}                    <!-- head -->
      ${line(36, 28, 30, 56)}               <!-- torso lean back -->
      ${line(36, 32, 40, 40)}               <!-- arms grabbing rope -->
      ${line(30, 56, 18, 70)}               <!-- back leg -->
      ${line(30, 56, 36, 72)}               <!-- front leg -->
    `),

    // Burpee Broad Jump — mid jump pose
    "burpee-broad-jump": wrap(`
      ${line(8, 70, 112, 70)}               <!-- floor -->
      ${head(40, 26, 6)}                    <!-- head -->
      ${line(40, 32, 50, 50)}               <!-- torso -->
      ${line(40, 36, 28, 30)}               <!-- back arm -->
      ${line(40, 36, 56, 32)}               <!-- front arm -->
      ${line(50, 50, 40, 64)}               <!-- back leg tucked -->
      ${line(50, 50, 64, 60)}               <!-- front leg forward -->
      ${path("M68 64 q8 -4 16 0")}          <!-- arc landing dust -->
    `),

    // Rowing — seated, knees bent
    "row": wrap(`
      ${line(8, 60, 112, 60)}               <!-- rail -->
      ${rect(40, 56, 18, 8, 2)}             <!-- seat -->
      ${rect(8, 56, 12, 12, 1)}             <!-- flywheel -->
      ${line(20, 62, 36, 56)}               <!-- chain -->
      ${head(56, 38, 6)}                    <!-- head -->
      ${line(56, 44, 64, 56)}               <!-- torso -->
      ${line(56, 46, 36, 56)}               <!-- arms to handle -->
      ${line(64, 56, 80, 50)}               <!-- thigh -->
      ${line(80, 50, 96, 64)}               <!-- shin to footplate -->
      ${line(94, 60, 110, 60)}              <!-- footplate -->
    `),

    // Farmers Carry — walking with weights at sides
    "farmers-carry": wrap(`
      ${head(60, 18, 6)}                    <!-- head -->
      ${line(60, 24, 60, 52)}               <!-- torso -->
      ${line(60, 28, 46, 50)}               <!-- left arm -->
      ${line(60, 28, 74, 50)}               <!-- right arm -->
      ${rect(40, 50, 12, 8, 1)}             <!-- left KB -->
      ${rect(68, 50, 12, 8, 1)}             <!-- right KB -->
      ${line(60, 52, 52, 72)}               <!-- left leg -->
      ${line(60, 52, 70, 72)}               <!-- right leg -->
    `),

    // Sandbag Lunges — lunge with bar across shoulders
    "sandbag-lunges": wrap(`
      ${line(8, 72, 112, 72)}               <!-- floor -->
      ${head(54, 18, 6)}                    <!-- head -->
      ${rect(38, 12, 36, 8, 2)}             <!-- sandbag on shoulders -->
      ${line(54, 24, 56, 50)}               <!-- torso -->
      ${line(56, 50, 38, 72)}               <!-- back leg -->
      ${line(56, 50, 78, 60)}               <!-- front thigh -->
      ${line(78, 60, 78, 72)}               <!-- front shin -->
    `),

    // Wall Balls — squat with ball thrown up
    "wall-balls": wrap(`
      ${line(8, 72, 112, 72)}               <!-- floor -->
      ${line(102, 4, 102, 72, 1)}           <!-- wall -->
      ${head(48, 24, 6)}                    <!-- head -->
      ${line(48, 30, 56, 52)}               <!-- torso -->
      ${line(48, 32, 70, 18)}               <!-- arms launching ball -->
      ${`<circle cx="78" cy="14" r="6"/>`}  <!-- ball mid-air -->
      ${path("M78 8 l-3 -4 M78 8 l3 -4")}   <!-- motion lines -->
      ${line(56, 52, 44, 72)}               <!-- back leg squat -->
      ${line(56, 52, 64, 72)}               <!-- front leg squat -->
    `),
  };

  // Generic icons by exercise category (fallback)
  const CAT_SVG = {
    upper: wrap(`
      ${line(20, 40, 100, 40, 4)}           <!-- bar -->
      ${`<circle cx="20" cy="40" r="10"/>`}
      ${`<circle cx="100" cy="40" r="10"/>`}
      ${`<circle cx="32" cy="40" r="6"/>`}
      ${`<circle cx="88" cy="40" r="6"/>`}
    `),
    lower: wrap(`
      ${head(60, 16, 6)}
      ${line(60, 22, 60, 42)}                <!-- torso -->
      ${line(60, 28, 48, 40)} ${line(60, 28, 72, 40)}
      ${line(60, 42, 46, 64)} ${line(60, 42, 74, 64)}  <!-- squat legs -->
      ${line(40, 64, 52, 64)} ${line(68, 64, 80, 64)}  <!-- feet -->
    `),
    cardio: wrap(`
      ${head(34, 18, 6)}
      ${line(36, 24, 50, 44)}                <!-- torso lean -->
      ${line(40, 28, 28, 36)} ${line(48, 32, 64, 22)} <!-- arms swing -->
      ${line(50, 44, 36, 64)} ${line(50, 44, 70, 60)} <!-- running legs -->
      ${path("M76 60 q6 -4 12 0")}            <!-- motion -->
      ${path("M84 64 q6 -4 12 0")}
    `),
    core: wrap(`
      ${line(20, 56, 100, 56)}               <!-- floor -->
      ${head(28, 50, 5)}                     <!-- plank head -->
      ${line(34, 52, 96, 52)}                <!-- straight body -->
      ${line(34, 52, 30, 60)}                <!-- forearm -->
      ${line(96, 52, 96, 64)}                <!-- back leg -->
      ${line(40, 52, 40, 64)}                <!-- forearm down -->
    `),
    mobility: wrap(`
      ${head(60, 18, 6)}
      ${path("M60 24 q-12 14 -20 24")}        <!-- torso curve -->
      ${path("M60 24 q12 6 20 -2")}           <!-- arm reach -->
      ${line(40, 48, 40, 64)} ${line(40, 64, 50, 64)}
      ${line(60, 50, 70, 64)} ${line(70, 64, 80, 64)}
    `),
    hyrox: wrap(`
      ${rect(20, 30, 80, 30, 4)}
      `+`<text x="60" y="52" font-family="system-ui" font-weight="700" font-size="18" text-anchor="middle" fill="currentColor" stroke="none">HYROX</text>`+`
    `),
  };

  function forExercise(ex) {
    if (!ex) return CAT_SVG.hyrox;
    if (SVG[ex.id]) return SVG[ex.id];
    return CAT_SVG[ex.category] || CAT_SVG.hyrox;
  }
  function forStation(stationId) {
    return SVG[stationId] || CAT_SVG.hyrox;
  }
  function forCategory(cat) {
    return CAT_SVG[cat] || CAT_SVG.hyrox;
  }

  window.HXSVG = { SVG, CAT_SVG, forExercise, forStation, forCategory };
})();
