// Crash scene animations: top-down diagrams for pages 7-8, a realistic side view for page 4.
(() => {
  const D = 4.6;   // seconds per loop for the top-down scenes
  const rad = (d) => (d * Math.PI) / 180;

  // ---------- shapes, drawn pointing up and centred on (0, 0) ----------
  const SHAPE = {
    robotaxi: '<rect class="t-rt" x="-10" y="-17" width="20" height="34" rx="4"/><rect class="t-glass" x="-7" y="-11" width="14" height="6" rx="1.5"/><circle class="t-roof" cy="2" r="3.2"/>',
    car: '<rect class="t-car" x="-10" y="-17" width="20" height="34" rx="4"/><rect class="t-glass" x="-7" y="-11" width="14" height="6" rx="1.5"/>',
    van: '<rect class="t-car" x="-11" y="-20" width="22" height="40" rx="3"/><rect class="t-glass" x="-8" y="-15" width="16" height="6" rx="1.5"/>',
    truck: '<rect class="t-car" x="-12" y="-36" width="24" height="15" rx="2"/><rect class="t-truck" x="-13" y="-19" width="26" height="54" rx="1.5"/>',
    ped: '<circle class="t-ped" r="4.5"/>'
  };
  const hazards = (t0) => [[-8, -15], [8, -15], [-8, 15], [8, 15]].map(([x, y]) =>
    `<circle class="t-haz" cx="${x}" cy="${y}" r="2.6"><animate attributeName="opacity" values="0;0;1;0;1;0;1;0;1;0" keyTimes="0;${t0};${t0 + .06};${t0 + .12};${t0 + .18};${t0 + .24};${t0 + .3};${t0 + .36};${Math.min(t0 + .42, .95)};1" dur="${D}s" repeatCount="indefinite"/></circle>`).join("");

  // an actor follows keyframes [t, x, y, heading]; heading 0 = up, 90 = right
  function actor(shape, frames, extra = "") {
    const kt = frames.map((f) => f[0].toFixed(3)).join(";");
    const tr = frames.map((f) => `${f[1].toFixed(1)} ${f[2].toFixed(1)}`).join(";");
    const ro = frames.map((f) => f[3].toFixed(1)).join(";");
    const anim = (type, v) => `<animateTransform attributeName="transform" type="${type}" values="${v}" keyTimes="${kt}" dur="${D}s" repeatCount="indefinite"/>`;
    return `<g transform="translate(${frames[0][1]} ${frames[0][2]})">${anim("translate", tr)}<g transform="rotate(${frames[0][3]})">${anim("rotate", ro)}${SHAPE[shape]}${extra}</g></g>`;
  }
  const impact = (x, y, t) => `<circle class="t-imp" cx="${x}" cy="${y}" r="9" opacity="0"><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;${(t - .005).toFixed(3)};${t.toFixed(3)};${(t + .16).toFixed(3)};1" dur="${D}s" repeatCount="indefinite"/><animate attributeName="r" values="3;3;9;15;15" keyTimes="0;${(t - .005).toFixed(3)};${t.toFixed(3)};${(t + .16).toFixed(3)};1" dur="${D}s" repeatCount="indefinite"/></circle>`;
  const fade = `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.05;0.93;1" dur="${D}s" repeatCount="indefinite"/>`;
  // horizontal road between y0 and y1 with n lanes
  const hroad = (y0, y1, n, dashed = true) => {
    const lanes = Array.from({ length: n - 1 }, (_, i) => y0 + ((i + 1) * (y1 - y0)) / n)
      .map((y) => `<line class="t-lane" x1="0" y1="${y}" x2="240" y2="${y}" ${dashed ? "" : 'stroke-dasharray="0"'}/>`).join("");
    return `<rect class="t-curb" width="240" height="150"/><rect class="t-road" y="${y0}" width="240" height="${y1 - y0}"/><line class="t-edge" x1="0" y1="${y0 + 1.5}" x2="240" y2="${y0 + 1.5}"/><line class="t-edge" x1="0" y1="${y1 - 1.5}" x2="240" y2="${y1 - 1.5}"/>${lanes}`;
  };
  // points along a left turn: centre (cx, cy), radius r, from angle a0 to a1 (degrees, 0 = east of centre)
  const arc = (cx, cy, r, a0, a1, t0, t1, n = 7) => Array.from({ length: n }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / (n - 1);
    return [t0 + ((t1 - t0) * i) / (n - 1), cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a)), a];
  });
  const wrap = (body, cls = "") => `<svg class="tscene ${cls}" viewBox="0 0 240 150" role="img" aria-hidden="true"><g>${fade}${body}</g></svg>`;

  // ---------- the scenes ----------
  const S = {};
  S.queue = () => wrap(hroad(45, 110, 2) + '<line class="t-edge" x1="205" y1="78" x2="205" y2="110"/>' +
    '<rect class="t-signal" x="214" y="18" width="12" height="22" rx="2"/><circle cx="220" cy="29" r="4"><animate attributeName="fill" values="#d4572a;#3fa34d" keyTimes="0;0.3" calcMode="discrete" dur="' + D + 's" repeatCount="indefinite"/></circle>' +
    actor("car", [[0, 186, 94, 90], [.3, 186, 94, 90], [.55, 290, 94, 90], [1, 290, 94, 90]]) +
    actor("robotaxi", [[0, 150, 94, 90], [.3, 150, 94, 90], [.42, 166, 94, 90], [.62, 166, 94, 90], [.65, 171, 94, 90], [1, 169, 94, 90]]) +
    actor("car", [[0, 30, 94, 90], [.3, 70, 94, 90], [.62, 132, 94, 90], [.65, 129, 94, 90], [1, 129, 94, 90]]) + impact(149, 94, .62));
  S.stopsign = (night) => wrap(hroad(45, 110, 2) + '<line class="t-edge" x1="190" y1="78" x2="190" y2="110"/><polygon class="t-stop" points="198,24 206,24 212,30 212,38 206,44 198,44 192,38 192,30"/>' +
    actor("robotaxi", [[0, 20, 94, 90], [.35, 165, 94, 90], [.6, 165, 94, 90], [.63, 170, 94, 90], [1, 169, 94, 90]]) +
    actor("car", [[0, -40, 94, 90], [.35, 90, 94, 90], [.6, 131, 94, 90], [.63, 128, 94, 90], [1, 128, 94, 90]]) + impact(148, 94, .6), night ? "night" : "");
  S.narrow = () => wrap(hroad(52, 104, 2) +
    actor("robotaxi", [[0, 20, 91, 90], [.3, 105, 92, 90], [.4, 122, 95, 100], [.5, 128, 96, 90], [1, 128, 96, 90]]) +
    actor("truck", [[0, 340, 65, -90], [.45, 235, 66, -90], [.62, 180, 73, -90], [.66, 176, 73, -90], [1, 176, 73, -90]]) + impact(146, 85, .62));
  S.intrusion = () => wrap(hroad(38, 116, 3) +
    actor("robotaxi", [[0, 10, 103, 90], [.62, 128, 103, 90], [.66, 131, 104, 93], [1, 131, 104, 93]]) +
    actor("car", [[0, 40, 51, 90], [.3, 95, 53, 90], [.45, 122, 68, 115], [.62, 140, 86, 115], [.66, 143, 88, 105], [1, 143, 88, 105]]) + impact(137, 93, .62));
  S.dualleft = () => {
    const rt = arc(40, 140, 125, 0, -62, .25, .75, 7).map(([t, x, y, a]) => [t, x, y, a + 0]);
    const ot = arc(40, 140, 100, 0, -62, .25, .75, 7).map(([t, x, y, a], i) => { const r = 100 + i * 1.0; return [t, 40 + r * Math.cos(rad(a)), 140 + r * Math.sin(rad(a)), a]; });
    const head = (fr) => fr.map(([t, x, y, a]) => [t, x, y, a]);
    const rtF = [[0, 165, 175, 0], ...head(rt), [1, rt[6][1], rt[6][2], rt[6][3]]];
    const otF = [[0, 140, 175, 0], ...head(ot), [1, ot[6][1], ot[6][2], ot[6][3]]];
    const mx = (rt[6][1] + ot[6][1]) / 2, my = (rt[6][2] + ot[6][2]) / 2;
    return wrap('<rect class="t-curb" width="240" height="150"/><rect class="t-road" x="128" y="0" width="52" height="150"/><rect class="t-road" x="0" y="0" width="180" height="58"/>' +
      '<line class="t-lane" x1="152" y1="70" x2="152" y2="150"/><line class="t-edge" x1="127" y1="70" x2="181" y2="70"/>' +
      actor("robotaxi", rtF) + actor("car", otF) + impact(mx, my, .75));
  };
  S.pickup = () => wrap(hroad(42, 112, 2) + '<rect class="t-walk" y="112" width="240" height="38"/>' +
    `<g transform="translate(150 98) rotate(90)">${SHAPE.robotaxi}${hazards(.05)}</g>` +
    '<g transform="translate(144 88)"><rect class="t-door" x="0" y="-1.5" width="11" height="3"><animateTransform attributeName="transform" type="rotate" values="0;0;-58;-58" keyTimes="0;0.38;0.48;1" dur="' + D + 's" repeatCount="indefinite"/></rect></g>' +
    actor("van", [[0, 0, 96, 90], [.35, 80, 93, 90], [.5, 112, 80, 80], [.6, 136, 77, 90], [.64, 138, 77, 90], [1, 138, 77, 90]]) + impact(146, 82, .6));
  S.hazard = () => wrap(hroad(45, 110, 2) + '<circle class="t-pole" cx="150" cy="28" r="4"/><circle class="t-pole" cx="166" cy="128" r="4"/>' +
    `<path class="t-wire" d="M150,28 Q122,78 166,128"><animate attributeName="d" values="M150,28 Q122,78 166,128;M150,28 Q122,78 166,128;M150,28 Q150,78 166,128;M150,28 Q146,78 166,128" keyTimes="0;0.56;0.62;1" dur="${D}s" repeatCount="indefinite"/></path>` +
    actor("robotaxi", [[0, 10, 78, 90], [.56, 114, 78, 90], [.62, 120, 78, 90], [1, 120, 78, 90]]) + impact(136, 78, .58));
  S.lot = () => {
    const turn = Array.from({ length: 6 }, (_, i) => { const p = (90 * i) / 5; return [.38 + (.3 * i) / 5, 130 + 40 * Math.sin(rad(p)), 83 + 40 * Math.cos(rad(p)), 90 - p]; });
    const sparks = [0, 1, 2, 3].map((i) => `<circle class="t-spark" cx="${163 + i * 4}" cy="${82 - (i % 2) * 3}" r="1.6" opacity="0"><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;0.6;0.63;0.75;1" dur="${D}s" repeatCount="indefinite"/></circle>`).join("");
    return wrap('<rect class="t-curb" width="240" height="150"/><rect class="t-lotbg" x="110" y="0" width="130" height="78"/>' +
      [125, 150, 205, 230].map((x) => `<line class="t-stall" x1="${x}" y1="6" x2="${x}" y2="40"/>`).join("") +
      '<rect class="t-road" y="86" width="240" height="64"/><line class="t-lane" x1="0" y1="118" x2="240" y2="118"/><rect class="t-road" x="150" y="40" width="40" height="48"/><rect class="t-lip" x="150" y="79" width="40" height="7"/>' +
      actor("robotaxi", [[0, 0, 132, 90], [.38, 130, 132, 90], ...turn.slice(1).map(([t, x, y, a]) => [t, x, y + 9, a]), [.9, 170, 34, 0], [1, 170, 34, 0]]) + sparks);
  };
  S.backing = () => wrap('<rect class="t-curb" width="240" height="150"/><rect class="t-road" x="70" width="100" height="150"/><line class="t-lane" x1="120" y1="0" x2="120" y2="150"/>' +
    `<g transform="translate(95 100)">${SHAPE.robotaxi}</g>` +
    actor("car", [[0, 95, 30, 0], [.3, 95, 30, 0], [.6, 95, 63, 0], [.63, 95, 60, 0], [1, 95, 60, 0]]) + '<circle class="t-rev" cx="95" cy="30" r="0"/>' + impact(95, 81, .6));
  S.ped = () => wrap('<rect class="t-curb" width="240" height="150"/><rect class="t-road" x="70" width="100" height="150"/><line class="t-lane" x1="120" y1="0" x2="120" y2="150"/>' +
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect class="t-zebra" x="${74 + i * 12}" y="40" width="6" height="16"/>`).join("") +
    actor("robotaxi", [[0, 145, 170, 0], [.6, 145, 66, 0], [.64, 145, 64, 0], [1, 145, 64, 0]]) +
    actor("ped", [[0, 60, 48, 0], [.6, 140, 48, 0], [.64, 142, 46, 0], [1, 142, 46, 0]]) + impact(144, 49, .6));
  S.chase = (night) => wrap(hroad(45, 110, 2) +
    actor("robotaxi", [[0, 40, 94, 90], [.6, 136, 94, 90], [.63, 144, 94, 90], [1, 170, 94, 90]]) +
    actor("car", [[0, -70, 94, 90], [.6, 102, 94, 90], [.63, 104, 94, 90], [1, 130, 94, 90]]) + impact(119, 94, .6), night ? "night" : "");
  S.report = () => '<svg class="tscene" viewBox="0 0 240 150" role="img" aria-hidden="true"><rect class="t-curb" width="240" height="150"/>' +
    '<rect x="70" y="14" width="100" height="122" fill="#fffdf8" stroke="#1b1b19" stroke-width="1.5"/>' +
    [34, 46, 58, 70, 82, 94].map((y, i) => `<line x1="82" y1="${y}" x2="${i % 2 ? 140 : 158}" y2="${y}" stroke="#c9c8c2" stroke-width="3"/>`).join("") +
    '<g transform="rotate(-12 120 112)"><rect x="80" y="100" width="82" height="22" fill="none" stroke="#d4572a" stroke-width="2"/><text x="121" y="115" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8.5" font-weight="600" fill="#d4572a">OPERATOR NOTE</text></g></svg>';

  const TOPIC_SCENES = ["queue", "narrow", "intrusion", "stopsign", "dualleft", "pickup", "report", "hazard", "lot"];
  const RULE_SCENES = [["backing"], ["stopsign"], ["narrow"], ["ped"], ["chase"], ["chase", true]];

  // ---------- realistic side views (pages 5 and 6) ----------
  const DEFS = `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1524"/><stop offset="1" stop-color="#28344a"/></linearGradient>
    <linearGradient id="asphalt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2d33"/><stop offset="1" stop-color="#17191d"/></linearGradient>
    <linearGradient id="bodyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e3e6ea"/><stop offset="1" stop-color="#a9afb7"/></linearGradient>
    <linearGradient id="sedanG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a8796"/><stop offset="1" stop-color="#36404c"/></linearGradient>
    <linearGradient id="beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2c4" stop-opacity=".55"/><stop offset="1" stop-color="#fff2c4" stop-opacity="0"/></linearGradient>
    <radialGradient id="brakeGlow"><stop offset="0" stop-color="#ff3b30" stop-opacity=".7"/><stop offset="1" stop-color="#ff3b30" stop-opacity="0"/></radialGradient>
    <radialGradient id="redGlow"><stop offset="0" stop-color="#ff4d3d" stop-opacity=".8"/><stop offset="1" stop-color="#ff4d3d" stop-opacity="0"/></radialGradient>
    <radialGradient id="lampGlow"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient>
    <radialGradient id="flashG"><stop offset="0" stop-color="#fff7d6"/><stop offset=".4" stop-color="#ffd25a" stop-opacity=".9"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient>
  </defs>`;
  const win = (x0, y0, cols, rows, w, h, gx, gy) => Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols, r = Math.floor(i / cols), lit = (c * 7 + r * 3) % 5 !== 0;
    const tw = (c + r) % 6 === 0 ? `<animate attributeName="opacity" values="1;.25;1" dur="${3 + (i % 4)}s" repeatCount="indefinite"/>` : "";
    return lit ? `<rect x="${x0 + c * (w + gx)}" y="${y0 + r * (h + gy)}" width="${w}" height="${h}" fill="#f6d27a" opacity="${.45 + ((c + r) % 3) * .2}">${tw}</rect>` : "";
  }).join("");
  const wheel = (cx, cy, r, spin) => `<g transform="translate(${cx} ${cy})"><g class="${spin ? "r-spin" : ""}"><circle r="${r}" fill="#15171a"/><circle r="${r * .55}" fill="#9aa0a8"/><path d="M0,${-r * .5} L0,${r * .5} M${-r * .5},0 L${r * .5},0" stroke="#5f656d" stroke-width="2"/></g></g>`;
  // white robotaxi facing right (hood on the right, rear on the left), blue roof sensor
  const taxi = (spin) => `<g transform="translate(158 0) scale(-1 1)">
      <path class="r-body" d="M0,40 L3,25 Q6,19 17,18 L42,16 L60,3 Q64,0 71,0 L116,0 Q124,0 130,6 L144,18 Q154,20 156,28 L158,40 Q158,47 151,47 L7,47 Q0,47 0,40 Z"/>
      <path class="r-win" d="M46,16 L62,5 L94,5 L94,16 Z"/><path class="r-win" d="M98,5 L120,5 Q125,5 128,9 L135,16 L98,16 Z"/>
      <path d="M2,31 L156,31" stroke="#c9ccd1" stroke-width="1"/></g>
    <rect class="r-sensor" x="62" y="-8" width="26" height="6" rx="2"/><ellipse class="r-dome" cx="75" cy="-11" rx="8" ry="5"/>
    <rect class="r-dome" x="152" y="22" width="5" height="5" rx="1"/><rect class="r-dome" x="2" y="20" width="5" height="5" rx="1"/>
    <rect x="0" y="27" width="5" height="8" rx="1" fill="#ff3b30"/><circle cx="1" cy="31" r="9" fill="url(#brakeGlow)"/>
    <rect x="153" y="27" width="5" height="5" rx="1" fill="#fff6d6"/>
    <rect class="r-haz" x="0" y="37" width="4" height="4"/><rect class="r-haz" x="154" y="36" width="4" height="4"/>
    ${wheel(34, 47, 12.5, spin)}${wheel(126, 47, 12.5, spin)}`;
  // grey sedan facing right, headlights on
  const sedan = `<g transform="translate(142 0) scale(-1 1)">
      <path class="r-sedan" d="M0,38 L2,26 Q6,20 20,19 L44,17 L64,5 Q68,3 74,3 L102,3 Q110,3 116,9 L126,19 Q140,21 142,30 L142,38 Q142,44 136,44 L6,44 Q0,44 0,38 Z"/>
      <path class="r-win" d="M48,17 L65,7 L88,7 L88,17 Z"/><path class="r-win" d="M92,7 L106,7 Q111,7 114,11 L119,17 L92,17 Z"/></g>
    <rect x="137" y="25" width="6" height="5" rx="1" fill="#fff6d6"/><polygon points="143,24 270,8 270,64 143,32" fill="url(#beam)"/>
    <rect x="0" y="26" width="4" height="6" rx="1" fill="#b3261e"/>
    ${wheel(30, 44, 11.5, true)}${wheel(112, 44, 11.5, true)}`;
  const skyline = `<rect width="480" height="300" fill="url(#sky)"/>
    <g fill="#1d2636">${[[0, 70, 60], [55, 40, 50], [100, 90, 70], [165, 55, 45], [205, 30, 80], [280, 75, 55], [330, 45, 70], [395, 85, 85]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${230 - y}"/>`).join("")}</g>
    <g>${win(108, 100, 6, 9, 6, 6, 5, 7)}${win(212, 42, 7, 13, 6, 6, 4, 7)}${win(338, 58, 6, 11, 6, 6, 5, 8)}</g>
    <g fill="#121925">${[[20, 120, 90], [150, 150, 70], [300, 130, 100], [420, 160, 60]].map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${230 - y}"/>`).join("")}</g>
    <rect y="228" width="480" height="10" fill="#3a3e45"/><rect y="238" width="480" height="62" fill="url(#asphalt)"/>`;

  // page 5: rear-end at a red light
  function realistic() {
    return `<svg class="real" viewBox="0 0 480 300" role="img" aria-hidden="true">${DEFS}${skyline}
      ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${i * 72 + 10}" y="286" width="40" height="3" fill="#d9d4c3" opacity=".6"/>`).join("")}
      <rect x="418" y="236" width="4" height="40" fill="#e8e3d3" opacity=".85"/>
      <rect x="440" y="120" width="5" height="120" fill="#3c4048"/><rect x="430" y="96" width="25" height="52" rx="4" fill="#111316"/>
      <circle cx="442.5" cy="110" r="6.5" fill="#ff4d3d"/><circle cx="442.5" cy="110" r="22" fill="url(#redGlow)"/><circle cx="442.5" cy="126" r="6" fill="#2a2d26"/><circle cx="442.5" cy="140" r="6" fill="#20291f"/>
      <ellipse cx="327" cy="262" rx="88" ry="6" fill="#000" opacity=".45"/>
      <g class="r-scene">
        <g transform="translate(250 205)"><g class="r-jolt">${taxi(false)}</g></g>
        <g transform="translate(108 210)"><g class="r-v2">${sedan}</g></g>
        <circle class="r-flash" cx="250" cy="236" r="30" fill="url(#flashG)"/>
        <text class="r-label" x="262" y="184">ROBOTAXI · STOPPED AT RED →</text>
        <text class="r-label r-v2lab" x="100" y="196">VEHICLE 2 →</text>
      </g>
    </svg>`;
  }

  // page 6: pedestrian in a crosswalk at night; the scene stops at the moment of contact
  function realisticPed() {
    const stripes = [0, 1, 2, 3, 4, 5].map((i) => `<polygon points="${330 + i * 13},244 ${338 + i * 13},244 ${348 + i * 16},298 ${336 + i * 16},298" fill="#e9e4d4" opacity=".75"/>`).join("");
    const person = `<g class="p-walk"><circle cx="0" cy="-58" r="7" fill="#d9d6cc"/><path d="M-6,-50 Q0,-53 6,-50 L8,-24 L-8,-24 Z" fill="#c7542d"/>
      <path class="p-leg1" d="M-3,-25 L-6,0" stroke="#2b2f36" stroke-width="5" stroke-linecap="round"/><path class="p-leg2" d="M3,-25 L6,0" stroke="#2b2f36" stroke-width="5" stroke-linecap="round"/>
      <path d="M-7,-46 L-11,-30 M7,-46 L11,-30" stroke="#c7542d" stroke-width="4" stroke-linecap="round"/></g>`;
    return `<svg class="real ped-real" viewBox="0 0 480 300" role="img" aria-hidden="true">${DEFS}${skyline}
      <rect x="300" y="60" width="4" height="178" fill="#3c4048"/><path d="M302,62 Q330,58 344,66" stroke="#3c4048" stroke-width="4" fill="none"/>
      <circle cx="344" cy="70" r="5" fill="#fff1c9"/><ellipse cx="350" cy="250" rx="90" ry="40" fill="url(#lampGlow)"/>
      ${stripes}
      <ellipse cx="200" cy="262" rx="80" ry="6" fill="#000" opacity=".45"/>
      <g class="r-scene">
        <g transform="translate(372 260)"><g class="p-hit">${person}</g></g>
        <g transform="translate(206 205)"><g class="p-taxi">${taxi(true)}</g></g>
        <circle class="r-flash" cx="368" cy="232" r="26" fill="url(#flashG)"/>
        <text class="r-label" x="200" y="186">ROBOTAXI →</text>
        <text class="r-label" x="380" y="178">PEDESTRIAN</text>
      </g>
    </svg>`;
  }

  window.SCENES = {
    topic: (i) => S[TOPIC_SCENES[i]](),
    rule: (i) => { const [k, night] = RULE_SCENES[i]; return S[k](night); },
    realistic,
    realisticPed,
    scene: (name, night) => S[name](night),
    // respect reduced motion: freeze SMIL scenes on their crash frame
    freeze: (root) => {
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      root.querySelectorAll("svg.tscene").forEach((svg) => { if (svg.pauseAnimations) { svg.setCurrentTime(D * .7); svg.pauseAnimations(); } });
    }
  };
})();
