// Cover: a robotaxi's lidar view of a night street, drawn as a point cloud on a canvas.
(() => {
  const canvas = document.getElementById("lidar");
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LEN = 90, CAM_H = 1.9, SPEED = 10.7;   // metres of street kept in view, sensor height, 24 mph in m/s
  let W = 0, H = 0, F = 0, dpr = 1;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // static world points (x right, y up, z ahead); they scroll toward the camera and wrap around
  const pts = [];
  const add = (x, y, z, kind) => pts.push({ x, y, z, kind });
  for (let z = 0; z < LEN; z += 0.5) { add(-5.4, 0, z, "edge"); add(5.4, 0, z, "edge"); add(-5.6, 0.15, z, "curb"); add(5.6, 0.15, z, "curb"); }
  for (let z = 0; z < LEN; z += 6) for (let d = 0; d < 3; d += 0.35) { add(-1.8, 0, z + d, "lane"); add(1.8, 0, z + d, "lane"); }
  // building facades on both sides
  [-1, 1].forEach((side) => {
    let z = 0;
    while (z < LEN) {
      const len = rnd(7, 16), h = rnd(6, 22), x = side * rnd(11, 13.5);
      for (let zz = 0; zz < len; zz += 0.7) for (let y = 0; y < h; y += 0.9) if (Math.random() > 0.25) add(x, y, z + zz, "bldg");
      for (let y = 0; y < h; y += 0.45) { add(x, y, z, "bldg-edge"); add(x, y, z + len, "bldg-edge"); }
      z += len + rnd(1.5, 5);
    }
  });
  for (let z = 4; z < LEN; z += 18) [-7.5, 7.5].forEach((x) => { for (let y = 0; y < 6.5; y += 0.25) add(x, y, z, "pole"); add(x * 0.86, 6.4, z, "pole"); });
  // trees as fuzzy clusters on the sidewalk
  for (let z = 10; z < LEN; z += 13) [-9, 9].forEach((x) => { for (let i = 0; i < 40; i++) add(x + rnd(-1.2, 1.2), rnd(2.5, 5), z + rnd(-1.2, 1.2), "tree"); });

  // moving objects: cars in the other lanes and pedestrians on the sidewalk, each with a tracking box
  // speed = metres per second along the street (ours is SPEED); pedestrians walk slowly
  const objs = [
    { kind: "CAR", x: -3.6, z: 18, speed: 11.6, w: 1.9, h: 1.5, l: 4.6 }, { kind: "CAR", x: 3.6, z: 34, speed: 9.4, w: 1.9, h: 1.6, l: 4.4 },
    { kind: "CAR", x: -3.6, z: 55, speed: 12.2, w: 2.0, h: 1.8, l: 5.0 }, { kind: "CAR", x: 0, z: 24, speed: 10.6, w: 1.9, h: 1.5, l: 4.5 },
    { kind: "PED", x: -8.6, z: 22, speed: 1.3, w: 0.6, h: 1.75, l: 0.5 }, { kind: "PED", x: 8.8, z: 44, speed: -1.1, w: 0.6, h: 1.7, l: 0.5 },
    { kind: "PED", x: 9.2, z: 70, speed: 1.4, w: 0.6, h: 1.8, l: 0.5 }
  ];
  objs.forEach((o) => {   // surface points for each object, relative to its rear-centre
    o.cloud = [];
    const n = o.kind === "CAR" ? 260 : 45;
    for (let i = 0; i < n; i++) {
      const f = Math.random();
      if (o.kind === "PED") o.cloud.push([rnd(-o.w / 2, o.w / 2), rnd(0, o.h), rnd(0, o.l)]);
      else if (f < 0.4) o.cloud.push([rnd(-o.w / 2, o.w / 2), rnd(0.3, o.h), 0]);                 // rear face
      else if (f < 0.65) o.cloud.push([rnd(-o.w / 2, o.w / 2), o.h * (0.75 + 0.25 * Math.random()), rnd(0.8, o.l - 0.6)]);   // roof
      else o.cloud.push([o.x === 0 ? rnd(-o.w / 2, o.w / 2) : -Math.sign(o.x) * o.w / 2, rnd(0.3, o.h * 0.85), o.x === 0 ? 0 : rnd(0, o.l)]);   // side facing the road centre
    }
  });

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    F = Math.max(W, H * 1.4) * 0.62;
  }
  const proj = (x, y, z) => (z < 0.6 ? null : [W / 2 + (F * x) / z, H * 0.44 - (F * (y - CAM_H)) / z]);
  const COLORS = { edge: "120,230,255", curb: "90,200,240", lane: "245,250,255", bldg: "70,170,255", "bldg-edge": "130,215,255", pole: "160,220,255", tree: "90,220,190" };

  let offset = 0, last = 0, tracked = 0, running = true;
  function frame(t) {
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    offset = (offset + SPEED * dt) % LEN;
    ctx.fillStyle = "#06080c"; ctx.fillRect(0, 0, W, H);
    // ground scan rings, fixed to the sensor
    for (let r = 4; r < 60; r *= 1.16) {
      ctx.fillStyle = `rgba(60,170,200,${0.32 - r / 260})`;
      for (let a = -70; a <= 70; a += 140 / Math.max(30, r * 6)) {
        const p = proj(r * Math.sin((a * Math.PI) / 180), 0, r * Math.cos((a * Math.PI) / 180));
        if (p) ctx.fillRect(p[0], p[1], 1.2, 1.2);
      }
    }
    // static world
    for (const q of pts) {
      let z = q.z - offset; if (z < 0.6) z += LEN;
      const p = proj(q.x, q.y, z); if (!p || p[0] < -5 || p[0] > W + 5 || p[1] < -5 || p[1] > H + 5) continue;
      const a = Math.max(0.08, 1 - z / LEN), s = Math.max(1, 2.6 - z / 20);
      ctx.fillStyle = `rgba(${COLORS[q.kind]},${a.toFixed(2)})`; ctx.fillRect(p[0], p[1], s, s);
    }
    // moving objects with tracking boxes
    tracked = 0;
    ctx.font = "600 11px 'IBM Plex Mono', monospace";
    for (const o of objs) {
      o.z += (o.speed - SPEED) * dt;   // motion relative to our moving sensor
      if (o.z < 2) o.z += LEN - 10; if (o.z > LEN) o.z -= LEN - 10;
      let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
      ctx.fillStyle = o.kind === "CAR" ? "rgba(255,214,90,.9)" : "rgba(255,140,90,.95)";
      for (const [cx, cy, cz] of o.cloud) {
        const p = proj(o.x + cx, cy, o.z + cz); if (!p) continue;
        ctx.fillRect(p[0], p[1], 1.6, 1.6);
        minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]);
      }
      if (maxX > minX && o.z < 70 && maxX > 0 && minX < W) {
        tracked++;
        ctx.strokeStyle = o.kind === "CAR" ? "rgba(255,214,90,.85)" : "rgba(255,140,90,.9)"; ctx.lineWidth = 1;
        ctx.strokeRect(minX - 4, minY - 4, maxX - minX + 8, maxY - minY + 8);
        ctx.fillText(`${o.kind} ${o.z.toFixed(1)}m`, minX - 4, minY - 9);
      }
    }
    const el = document.getElementById("hud-objects"); if (el) el.textContent = 24 + tracked * 3;
    if (running && !reduce) requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener("resize", resize);
  if (reduce) { frame(16); return; }
  requestAnimationFrame(frame);
  // pause when the cover is off screen
  new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) { last = 0; requestAnimationFrame(frame); } }, { threshold: 0 }).observe(canvas);
})();
