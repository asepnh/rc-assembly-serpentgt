/* Parts + assembly steps. Every part: final position + explode offset (where it comes from). */
(function (G) {
  const { T, MAT, al, at, group, cyl, box, sphere, lathe, tube, bearing, gear, screw, rod, pipe, coil, link, plateXZ, plateYZ, plateXY, wheel } = G.GEO;
  const PARTS = [], STEPS = [], SECTIONS = [];
  let sec = null, st = null;
  const LR = (fn) => [1, -1].forEach(fn);
  const AY = 40, GY = 32, EZ = -32.5;

  function section(id, title, page, view) { sec = { id, title, page, view, first: STEPS.length }; SECTIONS.push(sec); }
  function step(title, text, view) { st = { i: STEPS.length, sec: sec.id, title, text, view: view || sec.view, parts: [] }; STEPS.push(st); }
  function add(no, obj, pos = [0, 0, 0], ex = [0, 0, 0], note) {
    const g = new T.Group(); g.add(obj); g.position.set(pos[0], pos[1], pos[2]);
    const p = { id: PARTS.length, no: String(no), obj: g, base: g.position.clone(), ex: new T.Vector3(ex[0], ex[1], ex[2]), step: st.i, sec: sec.id, note };
    g.userData.pid = p.id; PARTS.push(p); st.parts.push(p.id); return p;
  }
  const V = (t, d, dir = [1, 0.75, 1.1]) => ({ t, d, dir });

  /* ---------- reusable sub-builders ---------- */
  // differential centred at x=cx, axis Z. Returns list of [no, obj, pos, ex] so it can be added piecewise or as one unit.
  function diffParts(cx) {
    const c = [cx, AY, 0];
    const L = [];
    L.push(['600425', lathe([[6, -14], [15, -14], [17, -10], [17, 12], [14, 14], [6, 14], [6, -14]], MAT.black, 'z'), c, [0, 0, 0]]);
    L.push(['600623', gear(44, 23.5, 5, MAT.steel, 'z', 14, 2), [cx, AY, -13], [0, 0, -40]]);
    L.push(['600215', tube(10, 7, 0.8, MAT.white, 'z'), [cx, AY, 15], [0, 0, 40]]);
    L.push(['600215', tube(10, 7, 0.8, MAT.white, 'z'), [cx, AY, -16.5], [0, 0, -55]]);
    L.push(['1394', bearing(5, 9, 4, 'z'), [cx, AY, 17.5], [0, 0, 62]]);
    L.push(['1394', bearing(5, 9, 4, 'z'), [cx, AY, -19], [0, 0, -75]]);
    const od = () => lathe([[0.01, 0], [4.5, 0], [4.5, 13], [9, 13], [9.5, 26], [6.5, 26], [6.5, 16], [0.01, 16], [0.01, 0]], MAT.bronze, 'y');
    L.push(['600562', al(od(), 'z'), [cx, AY, 15.5], [0, 0, 90]]);
    L.push(['600562', al(od(), '-z'), [cx, AY, -17], [0, 0, -100]]);
    return L;
  }
  // shock built along its own axis from top point (local y=0) downward
  function shockParts() {
    const P = [];
    const seg = (no, obj, y, out) => P.push([no, obj, y, out]);
    seg('600574', tube(9, 6, 6, MAT.alu), -3, 70);
    seg('600573', lathe([[3, 0], [9, 0], [9, -5], [8, -9], [3, -9]], MAT.black), -6, 52);
    seg('600111', tube(8, 2, 1, MAT.red), -16, 36);
    seg('600689', tube(9.5, 8, 38, MAT.gold), -36, 0);
    seg('600145', cyl(7.5, 2, MAT.black), -40, -26);
    seg('600180', tube(4, 1.5, 0.6, MAT.steel), -42, -34);
    seg('110407', cyl(2.6, 2.2, MAT.steel, 'y', 6), -38, -18);
    seg('600592', cyl(1.75, 44, MAT.chrome), -62, -46);
    seg('600234', tube(4, 1.8, 3, MAT.white), -53, -60);
    seg('600235', tube(4, 1.8, 3, MAT.white), -56, -68);
    seg('600112', tube(4, 1.8, 1, MAT.red), -54.5, -64);
    seg('600158', tube(10.5, 8, 6, MAT.black), -56, -78);
    seg('600118', group(cyl(4, 10, MAT.black), at(sphere(5, MAT.black), [0, -7, 0])), -85, -96);
    seg('600597', coil(12.5, 62, 1.2, 8, MAT.red), -48, -20);
    return P;
  }
  function placeShock(top, bot, idxFilter, asUnit, sideNote) {
    const A = new T.Vector3(...top), B = new T.Vector3(...bot);
    const dir = B.clone().sub(A).normalize(); // downwards
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), dir);
    const P = shockParts();
    const mkObj = (o) => { const g = new T.Group(); g.add(o); g.quaternion.copy(q); return g; };
    if (asUnit) {
      const g = new T.Group();
      P.forEach(([no, obj, y]) => { obj.position.y += y; g.add(obj); });
      g.quaternion.copy(q);
      return add('600689', g, top, [0, 70, 0], 'Complete shock — build as in the shock steps' + (sideNote || ''));
    }
    P.forEach(([no, obj, y, out]) => {
      if (idxFilter && !idxFilter(no)) return;
      const pos = A.clone().add(dir.clone().multiplyScalar(-y));
      const ex = dir.clone().multiplyScalar(-out * 1.4);
      add(no, mkObj(obj), pos.toArray(), ex.toArray());
    });
  }

  /* ===================== 1. 2-SPEED GEARBOX (p.14) ===================== */
  section('gb', '2-speed gearbox', 14, V([0, GY, 0], 190, [0.5, 0.6, 1.2]));
  step('Shaft and adaptor', 'Slide the 2-speed adaptor 600594 onto the 2-speed shaft 600593 and lock it with pin 3x15 (110214). The adaptor carries the 2-speed shoes.');
  add('600593', cyl(4, 92, MAT.white, 'x'), [0, GY, 0], [0, 0, 0]);
  add('600594', group(cyl(10, 8, MAT.black, 'x'), at(cyl(5.5, 4, MAT.black, 'x'), [-5, 0, 0])), [-15, GY, 0], [-40, 0, 0]);
  add('110214', cyl(1.5, 15, MAT.steel, 'z'), [-15, GY, 0], [0, 0, 45]);
  step('2-speed shoes', 'Fit both shoes 902416 over the adaptor with pins 5x5 (110202). Drop a 2-speed spring 6626 on each shoe and set the engagement with the M3x12 screws 110112 — equal turns on both.');
  LR((s) => {
    add('902416', lathe([[8, -4], [12, -4], [12, 4], [8, 4], [8, -4]], MAT.black, 'x', 18, (s > 0 ? Math.PI : 0) + 0.12, Math.PI - 0.24), [-5, GY, 0], [0, s * 45, 0]);
    add('110202', cyl(2.5, 5, MAT.white, 'y'), [-5, GY + s * 10, 0], [0, s * 30, 0]);
    add('6626', coil(2.2, 6, 0.4, 5, MAT.steel), [-5, GY + s * 15, 0], [0, s * 55, 0]);
    add('110112', screw(12, 3, s > 0 ? '-y' : 'y', 'button'), [-5, GY + s * 20, 0], [0, s * 70, 0]);
  });
  step('Gearbox housing', 'Slide the housing 903362 over the shoes. The shoes grip the inside of this drum when the second gear engages.');
  add('903362', tube(14, 12.5, 12, MAT.alu, 'x'), [-5, GY, 0], [-70, 0, 0]);
  step('45T gear, flange and 49T gear', 'Bolt the 45T gear 903375 to the housing with M3x5 countersunk screws 110157. Add the spacer 903365 and drive flange 903363 (fixed with M3x6 screws 110122), then the 49T gear 903372.');
  add('903375', gear(45, 23, 5, MAT.black, 'x', 4), [3, GY, 0], [20, 0, 0]);
  [0, 1, 2].forEach((k) => { const a = (k / 3) * Math.PI * 2; add('110157', screw(5, 3, 'x', 'flat'), [-0.5, GY + 8 * Math.cos(a), 8 * Math.sin(a)], [-25, 0, 0]); });
  add('903365', tube(7, 4, 2, MAT.alu, 'x'), [8, GY, 0], [30, 0, 0]);
  add('903363', group(cyl(9, 4, MAT.alu, 'x'), at(cyl(5, 6, MAT.alu, 'x'), [3, 0, 0])), [11, GY, 0], [40, 0, 0]);
  [0, 1, 2].forEach((k) => { const a = (k / 3) * Math.PI * 2 + 1; add('110122', screw(6, 3, '-x', 'flat'), [17, GY + 6 * Math.cos(a), 6 * Math.sin(a)], [70, 0, 0]); });
  add('903372', gear(49, 25, 5, MAT.black, 'x', 4), [16, GY, 0], [55, 0, 0]);
  step('Bearings, shims and outdrives', 'Fit a shim 110432 and flanged bearing 1394 at each end, then slide on the centre outdrives 600590 and lock them on the shaft flats with M4x4 setscrews 110118.');
  LR((s) => {
    add('110432', tube(5.5, 4, 0.4, MAT.steel, 'x'), [s * 29.5, GY, 0], [s * 40, 0, 0]);
    add('1394', bearing(4, 7, 4, 'x'), [s * 32, GY, 0], [s * 55, 0, 0]);
    add('600590', al(lathe([[0.01, 0], [5, 0], [5, 10], [8.5, 10], [9, 22], [6, 22], [6, 13], [0.01, 13], [0.01, 0]], MAT.bronze), s > 0 ? 'x' : '-x'), [s * 36, GY, 0], [s * 80, 0, 0]);
    add('110118', screw(4, 4, '-y', 'set', MAT.steel), [s * 41, GY + 6, 0], [s * 80, 30, 0]);
  });

  /* ===================== 2. DIFFERENTIAL (p.14) ===================== */
  section('diff', 'Differential (front shown, rear identical)', 14, V([165, AY, 0], 170, [0.9, 0.5, 0.6]));
  const D = diffParts(165);
  step('Diff housing and 44T gear', 'Start with the diff housing 600425 (internals pre-assembled — complete diff 600501). Fit the 44T diff gear 600623 to the housing with its gasket and shim 600215.');
  D.slice(0, 3).forEach((d) => add(...d));
  step('Bearings and outdrives', 'Add a shim 600215 and bearing 1394 to each side, then push the diff outdrives 600562 through. Build the rear diff exactly the same way.');
  D.slice(3).forEach((d) => add(...d));

  /* ===================== 3. TRANSMISSION CENTRE (p.14) ===================== */
  section('tc', 'Transmission centre', 14, V([0, 20, 0], 280, [0.7, 0.9, 1.1]));
  step('Chassis', 'Lay the chassis 600692 flat on the bench, countersunk holes facing down. Everything else is built on this plate.', V([0, 0, 0], 520, [0.7, 1, 1]));
  add('600692', plateXZ([[-205, -38], [-180, -52], [-60, -58], [60, -58], [175, -50], [208, -36], [208, 36], [175, 50], [60, 58], [-60, 58], [-180, 52], [-205, 38]], 0, 3, MAT.alu,
    [[0, 0, 9], [40, 0, 9], [-40, 0, 9], [120, 0, 6], [-120, 0, 6]]), [0, 0, 0], [0, -60, 0]);
  step('Centre diff holders', 'Screw the two centre holders 600119 to the chassis from underneath with M4x10 countersunk screws 110102.');
  LR((s) => {
    add('600119', plateYZ([[-18, 3], [18, 3], [16, 40], [10, 46], [-10, 46], [-16, 40]], s * 32, 8, MAT.nylon, [[0, GY, 7.5]]), [0, 0, 0], [s * 15, 50, 0]);
    add('110102', screw(10, 4, 'y', 'flat'), [s * 32, 0, 10], [0, -40, 0]);
    add('110102', screw(10, 4, 'y', 'flat'), [s * 32, 0, -10], [0, -40, 0]);
  });
  step('Fit the 2-speed unit', 'Drop the assembled 2-speed (with its bearings) into the holders. Slide a brake disk 600524 onto each outdrive.');
  LR((s) => add('600524', tube(17, 5, 2, MAT.yellow, 'x'), [s * 40, GY, 0], [s * 25, 40, 0]));
  step('Brake assembly', 'Fit the brake piston 600526 and brake plates 600203 either side of the front disk on the mount pins 600528, secured with M3x16 flanged screws 110146. Insert the brake excenter 600527 with lever insert 600525 and the brake lever 600121 (M3x6 screw 110122).', V([40, 20, 20], 140, [0.8, 0.8, 1.2]));
  [37, 43].forEach((x, k) => add('600203', box(2, 18, 12, MAT.steel), [x, GY - 2, 14], [k ? 20 : -20, 30, 25]));
  add('600526', cyl(3.5, 6, MAT.white, 'x'), [32, GY - 2, 14], [-25, 20, 25]);
  [-1, 1].forEach((k) => add('600528', cyl(1.5, 16, MAT.steel, 'x'), [40, GY - 2 + k * 6, 20], [0, 15, 45]));
  [-1, 1].forEach((k) => add('110146', screw(16, 3, '-x', 'button'), [50, GY - 2 + k * 6, 20], [35, 15, 45]));
  add('600527', group(cyl(3, 14, MAT.steel, 'y'), at(box(4, 3, 6, MAT.steel), [0, 7, 0])), [28, 16, 14], [0, -10, 40]);
  add('600525', cyl(2.5, 5, MAT.black, 'y'), [28, 9, 14], [0, -20, 40]);
  add('600121', group(box(18, 3, 4, MAT.black), at(cyl(2, 4, MAT.black), [8, 0, 0])), [36, 8, 14], [0, -30, 45]);
  add('110122', screw(6, 3, '-y', 'flat'), [28, 12, 14], [0, 20, 55]);
  step('Brake link', 'Thread the brake link 600333 through the lever and fit the alu collar 1639 with its setscrew 110116 — this sets the brake travel. The other end goes to the throttle servo later.');
  add('600333', rod([44, 8, 14], [56, 26, 22], 0.9, MAT.steel), [0, 0, 0], [20, 0, 30]);
  add('1639', cyl(2.6, 4, MAT.alu, [12, 18, 8]), [46.5, 11.5, 15.5], [25, 10, 35]);
  add('110116', screw(3, 3, '-y', 'set', MAT.steel), [46.5, 14.5, 15.5], [25, 25, 35]);
  step('Gear cover', 'Close the gears with the 2-speed gear cover 600615 using M3x10 screws 110109.');
  add('600615', lathe([[0.01, -22], [26, -22], [28, -18], [28, 18], [26, 22], [0.01, 22], [0.01, -22]], MAT.nylon, 'x', 36, Math.PI, Math.PI), [-2, GY + 0.5, 0], [0, 70, 0]);
  [[-16, 8], [10, 8], [10, -14]].forEach(([x, z]) => add('110109', screw(10, 3, '-y', 'button'), [x, GY + 26, z], [0, 90, 0]));

  /* ===================== 4. REAR ASSEMBLY (p.15) ===================== */
  const RX = -165;
  section('rear', 'Rear assembly', 15, V([RX, 40, 0], 330, [-1, 0.7, 0.9]));
  step('Rear diff and pinion', 'Place the assembled rear diff (built like the front). Fit the pinion 600495 with bearing 1395 and shim 110431, then the gear coupler 600532 with bearing 1393; tighten the pinion with M2.5x5 screws 110147 / setscrew 110118.');
  const DR = group(); diffParts(RX).forEach(([no, o, p]) => { o.position.set(p[0] - RX, p[1] - AY, p[2]); DR.add(o); });
  add('600501', DR, [RX, AY, 0], [0, 80, 0], 'Rear diff — assemble exactly like the front diff');
  add('600495', group(cyl(7, 6, MAT.steel, 'x', 13), at(cyl(4, 18, MAT.steel, 'x'), [9, 0, 0])), [RX + 18, AY, 0], [40, 0, 0]);
  add('110431', tube(5.5, 4, 0.3, MAT.steel, 'x'), [RX + 24, AY, 0], [52, 0, 0]);
  add('1395', bearing(4, 9.5, 6, 'x'), [RX + 28, AY, 0], [60, 0, 0]);
  add('600532', lathe([[4, 0], [8, 0], [8, 12], [5, 14]], MAT.black, 'x'), [RX + 32, AY, 0], [72, 0, 0]);
  add('1393', bearing(6.5, 9.5, 4, 'x'), [RX + 38, AY, 0], [85, 0, 0]);
  step('Rear diff case', 'Close the diff in the rear diff case 600130 (two halves) and screw the case to the chassis with M3x20 roundhead screws 110140 and M4x14 countersunk screws 110138 from underneath.');
  LR((s) => add('600130', group(box(24, 62, 52, MAT.nylon)), [RX + s * 12.5, 37, 0], [s * 45, 50, 0]));
  LR((s) => add('110138', screw(14, 4, 'y', 'flat'), [RX + s * 12, 0, 14 * s], [0, -40, 0]));
  add('110140', screw(20, 3, '-y', 'button'), [RX, 68, 14], [0, 60, 0]);
  add('110140', screw(20, 3, '-y', 'button'), [RX, 68, -14], [0, 60, 0]);
  step('Centre driveshaft rear', 'Connect the rear centre driveshaft 600534 between the 2-speed rear outdrive and the pinion coupler.');
  add('600534', group(rod([-58, GY, 0], [RX + 44, AY, 0], 2.6, MAT.steel), at(sphere(4.5, MAT.steel), [-58, GY, 0]), at(sphere(4.5, MAT.steel), [RX + 44, AY, 0])), [0, 0, 0], [0, 40, 0]);
  step('Suspension brackets', 'Fit the rear suspension brackets 600550 (RR-FR) and 600551 (RR-RR) with their bushings, using M3x40 screws 110175 and nylon nuts 600126 / M3 nylock nuts 110402.');
  [[RX + 32, '600550'], [RX - 32, '600551']].forEach(([x, no]) => {
    add(no, group(box(10, 12, 74, MAT.nylon)), [x, 9, 0], [0, -10, 0].map((v, i) => (i === 0 ? (x > RX ? 30 : -30) : v)));
    LR((s) => add('110175', screw(40, 3, 'y', 'cap'), [x, 0, s * 28], [0, -50, 0]));
  });
  step('Rear wishbones', 'Hang the rear wishbones 600633 on the brackets with the hinge pins 600543 and secure the pins with e-clips 110301.');
  LR((s) => {
    add('600633', plateXZ([[RX - 34, s * 31], [RX + 34, s * 31], [RX + 14, s * 92], [RX - 12, s * 92]], 12, 7, MAT.nylon, [[RX, s * 55, 7]]), [0, 0, 0], [0, 0, s * 60]);
    add('600543', cyl(1.8, 74, MAT.steel, 'x'), [RX, 15.5, s * 31], [0, 0, s * 35]);
    add('110301', tube(2.4, 1.4, 0.8, MAT.steel, 'x'), [RX + 37.5, 15.5, s * 31], [40, 0, s * 35]);
  });
  step('Uprights, bearings and axles', 'Mount the uprights 600634 on the wishbones with the outer hinge pins 600547. Press bearings 1396 and 1337 into each upright, slide in the rear wheel axle 600680 and connect the rear driveshaft 600679 to the diff outdrive.');
  LR((s) => {
    add('600634', group(box(30, 48, 12, MAT.nylon)), [RX, 40, s * 99], [0, 0, s * 70]);
    add('600547', cyl(1.6, 36, MAT.steel, 'x'), [RX, 16, s * 92], [0, -20, s * 70]);
    add('1396', bearing(4, 8, 5, 'z'), [RX, AY, s * 95], [0, 0, s * 40]);
    add('1337', bearing(7.5, 10.5, 4, 'z'), [RX, AY, s * 104], [0, 0, s * 85]);
    add('600680', group(cyl(5, 32, MAT.steel, 'z'), at(cyl(8, 3, MAT.steel, 'z'), [0, 0, -s * 16])), [RX, AY, s * 111], [0, 0, s * 100]);
    add('600679', group(rod([0, 0, s * 45], [0, 0, s * 95], 3.2, MAT.steel), at(sphere(5, MAT.steel), [0, 0, s * 45])), [RX, AY, 0], [0, 25, s * 25]);
    add('600584', cyl(9, 8, MAT.alu, 'z', 6), [RX, AY, s * 114], [0, 0, s * 120]);
    add('110148', screw(4, 5, s > 0 ? '-z' : 'z', 'set', MAT.steel), [RX, AY + 9, s * 114], [0, 20, s * 120]);
  });
  step('Rear shock tower', 'Bolt the rear shock tower 600691 to the diff case with M3x16 screws 110107; add shims 110401 and pivot balls 600553 for the camber links.');
  add('600691', plateYZ([[-24, 64], [24, 64], [40, 82], [88, 100], [88, 109], [-88, 109], [-88, 100], [-40, 82]], RX - 13, 5, MAT.gold, [[72, 104, 2.5], [-72, 104, 2.5], [30, 80, 2.5], [-30, 80, 2.5]]), [0, 0, 0], [0, 80, 0]);
  LR((s) => { add('110107', screw(16, 3, 'x', 'cap'), [RX - 16, 68, s * 14], [-40, 80, 0]); add('600553', sphere(3.7, MAT.steel), [RX - 15, 80, s * 30], [-30, 80, s * 10]); });
  step('Rear camber links', 'Screw ball joints 600131 onto the track rods 600188 (M5x53) and pop them onto the pivot balls 600553 on the tower and upright. Adjust length for rear camber.');
  LR((s) => add('600188', link([RX - 15, 80, s * 30], [RX - 4, 62, s * 92], 1.6), [0, 0, 0], [0, 40, s * 30]));
  step('Rear anti-roll bar', 'Fit the rear anti-roll bar 600238 in bushings 600545 with spacers 903343 and nuts 600544, then link it to the wishbones with pivot balls 600546 and threaded pivots 600193 (setscrews 110116).');
  LR((s) => { add('600545', cyl(4, 6, MAT.nylon, 'z'), [RX - 30, 60, s * 30], [0, 30, s * 20]); add('903343', tube(3, 1.3, 3, MAT.steel, 'z'), [RX - 30, 60, s * 35], [0, 30, s * 35]); add('600546', sphere(3, MAT.steel), [RX - 4, 60, s * 66], [0, 40, s * 40]); add('600193', cyl(2, 42, MAT.steel), [RX - 4, 38, s * 66], [0, 0, s * 45]); });
  add('600238', pipe([[RX - 4, 60, -66], [RX - 30, 60, -50], [RX - 30, 60, 50], [RX - 4, 60, 66]], 1.3, MAT.steel), [0, 0, 0], [0, 50, 0]);
  step('Wing / body mount and brace', 'Fit the rear body mount 600583 on the rear diff case (M3x12 flanged screws 110145, M3x18 screws 110144). Fit the transmission brace mount 600552 and connect the long brace 600122 forward to the chassis with M3x16 screws 110107.');
  LR((s) => add('600583', plateXY([[RX - 30, 66], [RX - 6, 66], [RX - 28, 120], [RX - 38, 120]], s * 32, 4, MAT.nylon), [0, 0, 0], [-20, 60, s * 20]));
  add('600583', box(14, 4, 70, MAT.nylon), [RX - 33, 120, 0], [-20, 80, 0]);
  add('600552', box(20, 6, 22, MAT.nylon), [RX + 10, 71, 0], [0, 45, 0]);
  add('600122', group(rod([RX + 18, 72, 0], [-75, 22, 0], 3.5, MAT.nylon)), [0, 0, 0], [0, 60, 0]);
  [[RX + 10, 74], [-70, 24]].forEach(([x, y]) => add('110107', screw(16, 3, '-y', 'cap'), [x, y + 3, 0], [0, 70, 0]));

  /* ===================== 5. FRONT ASSEMBLY (p.16) ===================== */
  const FX = 165;
  section('front', 'Front assembly', 16, V([FX, 40, 0], 330, [1, 0.7, 0.9]));
  step('Front pinion and diff case', 'With the front diff from step "Differential" in place, fit pinion 600495, shim 110431, bearing 1395, coupler 600532 and bearing 1393 as at the rear. Close it in the front diff case 600129 and screw it down with M4x14 countersunk screws 110138.');
  add('600495', group(cyl(7, 6, MAT.steel, 'x', 13), at(cyl(4, 18, MAT.steel, 'x'), [-9, 0, 0])), [FX - 18, AY, 0], [-40, 0, 0]);
  add('110431', tube(5.5, 4, 0.3, MAT.steel, 'x'), [FX - 24, AY, 0], [-52, 0, 0]);
  add('1395', bearing(4, 9.5, 6, 'x'), [FX - 28, AY, 0], [-60, 0, 0]);
  add('600532', lathe([[4, 0], [8, 0], [8, 12], [5, 14]], MAT.black, '-x'), [FX - 32, AY, 0], [-72, 0, 0]);
  add('1393', bearing(6.5, 9.5, 4, 'x'), [FX - 38, AY, 0], [-85, 0, 0]);
  LR((s) => add('600129', group(box(24, 62, 52, MAT.nylon)), [FX + s * 12.5, 37, 0], [s * 45, 50, 0]));
  LR((s) => add('110138', screw(14, 4, 'y', 'flat'), [FX + s * 12, 0, 14 * s], [0, -40, 0]));
  step('Centre driveshaft front', 'Connect the front centre driveshaft 600533 between the 2-speed front outdrive and the front coupler.');
  add('600533', group(rod([58, GY, 0], [FX - 44, AY, 0], 2.6, MAT.steel), at(sphere(4.5, MAT.steel), [58, GY, 0]), at(sphere(4.5, MAT.steel), [FX - 44, AY, 0])), [0, 0, 0], [0, 40, 0]);
  step('Front suspension brackets', 'Mount brackets 600548 (FR-FR) and 600549 (FR-RR) with M3x16 screws 110107 and washers/nuts 600126.');
  [[FX + 32, '600548'], [FX - 32, '600549']].forEach(([x, no]) => {
    add(no, box(10, 12, 74, MAT.nylon), [x, 9, 0], [x > FX ? 30 : -30, -10, 0]);
    LR((s) => add('110107', screw(16, 3, 'y', 'cap'), [x, 0, s * 28], [0, -50, 0]));
  });
  step('Front wishbones', 'Fit the front wishbones 600135 with bushings 600183, hinge pins 600543 and e-clips 110301.');
  LR((s) => {
    add('600135', plateXZ([[FX - 34, s * 31], [FX + 34, s * 31], [FX + 10, s * 90], [FX - 10, s * 90]], 12, 7, MAT.nylon, [[FX, s * 55, 7]]), [0, 0, 0], [0, 0, s * 60]);
    add('600543', cyl(1.8, 74, MAT.steel, 'x'), [FX, 15.5, s * 31], [0, 0, s * 35]);
    LR((k) => add('600183', cyl(3, 4, MAT.white, 'x'), [FX + k * 33, 15.5, s * 31], [k * 25, 0, s * 35]));
    add('110301', tube(2.4, 1.4, 0.8, MAT.steel, 'x'), [FX + 37.5, 15.5, s * 31], [40, 0, s * 35]);
  });
  step('C-hubs and steering blocks', 'Pin the C-hubs 600136 to the wishbones (pin 2.5x17, 110212). Fit the steering blocks 600481 into the C-hubs with the steering-block pins 600539 (setscrews 110137).');
  LR((s) => {
    add('600136', group(at(box(12, 8, 16, MAT.nylon), [0, -22, 0]), at(box(12, 8, 16, MAT.nylon), [0, 22, 0]), at(box(6, 52, 8, MAT.nylon), [0, 0, s * -6])), [FX, 40, s * 90], [0, 0, s * 50]);
    add('110212', cyl(1.25, 17, MAT.steel, 'x'), [FX, 16, s * 90], [0, -20, s * 50]);
    add('600481', group(box(24, 34, 12, MAT.nylon), at(box(16, 6, 6, MAT.nylon), [-18, 14, s * 2])), [FX, 40, s * 99], [0, 0, s * 80]);
    add('600539', cyl(1.6, 54, MAT.steel), [FX, 40, s * 92], [0, 50, s * 60]);
    add('110137', screw(6, 3, '-y', 'set', MAT.steel), [FX, 69, s * 92], [0, 80, s * 60]);
  });
  step('Front bearings, axles and driveshafts', 'Press bearings 1396 / 1337 into the steering blocks, slide in the front wheel axles 600537 and connect the front driveshafts 600535 (insert 600197). Fit the wheel hexes 600223 with pin 2.5x15 (110216) and setscrew 110148.');
  LR((s) => {
    add('1396', bearing(4, 8, 5, 'z'), [FX, AY, s * 95], [0, 0, s * 40]);
    add('1337', bearing(7.5, 10.5, 4, 'z'), [FX, AY, s * 104], [0, 0, s * 85]);
    add('600537', group(cyl(5, 32, MAT.steel, 'z'), at(cyl(8, 3, MAT.steel, 'z'), [0, 0, -s * 16])), [FX, AY, s * 111], [0, 0, s * 100]);
    add('600535', group(rod([0, 0, s * 45], [0, 0, s * 95], 3.2, MAT.steel), at(sphere(5, MAT.steel), [0, 0, s * 45])), [FX, AY, 0], [0, 25, s * 25]);
    add('600197', cyl(2, 6, MAT.white, 'z'), [FX, AY, s * 46], [0, 40, s * 25]);
    add('110216', cyl(1.25, 15, MAT.steel, 'y'), [FX, AY, s * 112], [0, 30, s * 110]);
    add('600223', cyl(9, 8, MAT.alu, 'z', 6), [FX, AY, s * 114], [0, 0, s * 120]);
    add('110148', screw(4, 5, '-y', 'set', MAT.steel), [FX, AY + 10, s * 114], [0, 25, s * 120]);
  });
  step('Front shock tower and camber links', 'Bolt the front shock tower 600690 to the diff case (M3x16 screws 110107, shims 110439). Fit the camber links — track rods 600187 (M5x46) with ball joints 600131 — on pivot balls 600553.');
  add('600690', plateYZ([[-24, 64], [24, 64], [40, 82], [86, 100], [86, 109], [-86, 109], [-86, 100], [-40, 82]], FX + 13, 5, MAT.gold, [[72, 104, 2.5], [-72, 104, 2.5], [30, 80, 2.5], [-30, 80, 2.5]]), [0, 0, 0], [0, 80, 0]);
  LR((s) => { add('110107', screw(16, 3, '-x', 'cap'), [FX + 16, 68, s * 14], [40, 80, 0]); add('600553', sphere(3.7, MAT.steel), [FX + 15, 80, s * 30], [30, 80, s * 10]); });
  LR((s) => add('600187', link([FX + 15, 80, s * 30], [FX + 2, 60, s * 90], 1.6), [0, 0, 0], [0, 40, s * 30]));
  step('Front anti-roll bar', 'Fit the front anti-roll bar 600241 in bushings 600545 with spacers 903343 and nuts 600544; link to the wishbones with pivot balls 600546 and threaded pivots 600193.');
  LR((s) => { add('600545', cyl(4, 6, MAT.nylon, 'z'), [FX + 30, 60, s * 30], [0, 30, s * 20]); add('903343', tube(3, 1.3, 3, MAT.steel, 'z'), [FX + 30, 60, s * 35], [0, 30, s * 35]); add('600546', sphere(3, MAT.steel), [FX + 6, 60, s * 64], [0, 40, s * 40]); add('600193', cyl(2, 42, MAT.steel), [FX + 6, 38, s * 64], [0, 0, s * 45]); });
  add('600241', pipe([[FX + 6, 60, -64], [FX + 30, 60, -50], [FX + 30, 60, 50], [FX + 6, 60, 64]], 1.3, MAT.steel), [0, 0, 0], [0, 50, 0]);
  step('Bumper', 'Screw the bumper 600582 to the chassis and front case (M3x12 countersunk 110127, M2.5x12 110126, washers/nuts 600126), then fix the foam bumper 600614 with the M3x22 screws 110141.');
  add('600582', group(box(8, 30, 90, MAT.nylon), at(box(26, 4, 60, MAT.nylon), [-10, -13, 0])), [FX + 50, 17, 0], [40, 0, 0]);
  [-30, 30].forEach((z) => add('110127', screw(12, 3, 'y', 'flat'), [FX + 42, 0, z], [0, -40, 0]));
  add('600614', plateXZ([[FX + 55, -95], [FX + 70, -90], [FX + 82, -60], [FX + 86, 0], [FX + 82, 60], [FX + 70, 90], [FX + 55, 95]], 0, 32, MAT.foam), [0, 0, 0], [70, 0, 0]);
  [-30, 30].forEach((z) => add('110141', screw(22, 3, '-x', 'button'), [FX + 88, 16, z], [100, 0, 0]));

  /* ===================== 6. STEERING (p.17) ===================== */
  const SX = 128;
  section('steer', 'Steering assembly', 17, V([140, 50, 0], 230, [0.6, 1, 0.9]));
  step('Servo saver posts', 'Screw the two servo saver posts 600556 to the chassis from below with M3x18 countersunk screws 110159.');
  LR((s) => { add('600556', cyl(4.5, 58, MAT.black), [SX, 32, s * 25], [0, 60, 0]); add('110159', screw(18, 3, 'y', 'flat'), [SX, 0, s * 25], [0, -40, 0]); });
  step('Bellcranks and servo saver', 'Slide bearings 1321 (with shims 110439) into each servo saver 600128 and fit them on the posts. On the servo side add the outer shaft 600170, servo saver spring 600105, O-ring 600109 and adjust nut 600169.');
  LR((s) => {
    add('600128', group(cyl(8, 14, MAT.nylon), at(box(18, 8, 8, MAT.nylon), [11, 2, 0])), [SX, 55, s * 25], [0, 60, s * 20]);
    [-7.5, 7.5].forEach((dy) => add('1321', bearing(3, 5, 3), [SX, 55 + dy, s * 25], [0, 60 + dy * 4, s * 20]));
    add('110439', tube(3.75, 1.5, 1, MAT.steel), [SX, 63.5, s * 25], [0, 95, s * 20]);
  });
  add('600170', tube(6.5, 4.6, 22, MAT.white), [SX, 36, 25], [0, -30, 40]);
  add('600105', coil(7, 12, 0.9, 5, MAT.steel), [SX, 22, 25], [0, -50, 40]);
  add('600109', tube(5.5, 3.5, 1.5, MAT.red), [SX, 15.5, 25], [0, -60, 40]);
  add('600169', cyl(6, 5, MAT.black, 'y', 6), [SX, 12, 25], [0, -70, 40]);
  step('Steering rack', 'Join both bellcranks with the alu steering rack 600557 on the short / long steering pivot balls 600554 / 600555 (M3x16 countersunk screws 110132).');
  add('600557', plateXZ([[SX + 8, -32], [SX + 22, -32], [SX + 22, 32], [SX + 8, 32]], 64, 3, MAT.gold), [0, 0, 0], [0, 50, 0]);
  LR((s) => { add('600555', sphere(3.6, MAT.steel), [SX + 15, 69, s * 28], [0, 70, 0]); add('110132', screw(16, 3, '-y', 'flat'), [SX + 15, 74, s * 28], [0, 90, 0]); });
  step('Top deck', 'Fit the front top deck 600558 across the posts and the diff case and secure with M3 nylock nuts 110402.');
  add('600558', plateXZ([[SX - 8, -32], [FX + 5, -20], [FX + 5, 20], [SX - 8, 32]], 72, 3, MAT.carbon), [0, 0, 0], [0, 50, 0]);
  [[SX, 25], [SX, -25], [FX, 12], [FX, -12]].forEach(([x, z]) => add('110402', cyl(2.8, 3, MAT.black, 'y', 6), [x, 77, z], [0, 70, 0]));
  step('Steering links', 'Build the steering links: track rods 600186 (M4x51) with ball joints 600131, from the bellcrank arms to the steering block arms on pivot balls 600555 (M3x20 screws 110140).');
  LR((s) => add('600186', link([SX + 18, 55, s * 30], [FX - 18, 54, s * 98], 1.3), [0, 0, 0], [0, 40, s * 30]));

  /* ===================== 7. ENGINE & CLUTCH (p.17 + p.18) ===================== */
  section('clutch', 'Engine and clutch', 17, V([-20, 40, EZ], 230, [0.8, 0.7, -1]));
  step('Engine mounts and engine', 'Screw the engine mounts 600569 to the chassis from below (M4 countersunk 110102), set the engine 212001 on them and fix it with M3x16 flanged screws 110146. Leave a small gear mesh gap — see the clutch step.', V([-50, 40, EZ], 260, [0.8, 0.8, -1]));
  LR((s) => { add('600569', box(46, 12, 8, MAT.alu), [-58, 9, EZ + s * 13], [0, -40, s * 15]); add('110102', screw(10, 4, 'y', 'flat'), [-58, 0, EZ + s * 13], [0, -70, s * 15]); });
  const eng = group(
    lathe([[0.01, -50], [17, -50], [18, -44], [18, -8], [10, -4], [9, 2], [0.01, 2]], MAT.alu, 'x'),
    at(cyl(21, 10, MAT.black, 'x'), [-55, 0, 0]),
    at(cyl(13, 24, MAT.alu), [-28, 22, 0]),
    ...Array.from({ length: 9 }, (_, i) => at(cyl(22 - Math.abs(i - 4) * 0.8, 1.6, MAT.gold), [-28, 36 + i * 3.6, 0])),
    at(cyl(8, 8, MAT.gold), [-28, 70, 0]),
    at(cyl(6, 18, MAT.alu, 'z'), [-14, 12, 18]),
    at(box(10, 10, 10, MAT.alu), [-14, 12, 10])
  );
  add('212001', eng, [-30, GY, EZ], [0, 90, -40]);
  LR((s) => add('110146', screw(16, 3, '-y', 'button'), [-48 + s * 18, 18, EZ + s * 13], [0, 70, s * 15]));
  step('Flywheel and clutch shoes', 'Slide the collet 6503 onto the crankshaft and tighten the 3-pin flywheel 600563. Fit the three carbon clutch shoes 600564 on the pins and hook in the clutch springs 600565.');
  add('6503', lathe([[3, 0], [5, 0], [4, 6], [3, 6]], MAT.steel, 'x'), [-30, GY, EZ], [-10, 30, -40]);
  add('600563', group(cyl(17, 5, MAT.steel, 'x', 40), ...[0, 1, 2].map((k) => at(cyl(1.5, 10, MAT.steel, 'x'), [5, 10 * Math.cos(k * 2.094), 10 * Math.sin(k * 2.094)]))), [-25, GY, EZ], [10, 0, -60]);
  [0, 1, 2].forEach((k) => {
    const a = k * 2.094 + 0.6;
    const p0 = k * 2.094 + 0.1, pc = p0 + 0.95;
    add('600564', lathe([[11, -3], [15.5, -3], [15.5, 3], [11, 3], [11, -3]], MAT.carbon, 'x', 12, p0, 1.9), [-17, GY, EZ], [20, -30 * Math.sin(pc), 30 * Math.cos(pc)]);
  });
  add('600565', group(tube(13, 12, 1.2, MAT.steel, 'x')), [-14, GY, EZ], [35, 0, -40]);
  step('Clutch bell and pinions', 'Put shim 110423 on the crank, fit the 2-speed clutch bell 600693 with its two bearings 1315 and shim 110440, then the 19T pinion 909559 and the 16T pinion 909556. Secure with the M3x10 screw 110129. Check the mesh with a strip of paper between pinion and spur.', V([-5, GY, EZ], 170, [0.6, 0.6, -1]));
  add('110423', tube(4, 2.5, 0.3, MAT.steel, 'x'), [-12, GY, EZ], [30, 0, -55]);
  add('600693', lathe([[5, -11], [17.5, -11], [17.5, 1], [7.5, 3], [7, 21], [5, 21]], MAT.steel, 'x'), [-1, GY, EZ], [60, 0, -70]);
  add('1315', bearing(2.5, 5, 4, 'x'), [-6, GY, EZ], [50, 0, -55]);
  add('110440', tube(2.5, 1.25, 0.4, MAT.steel, 'x'), [-9, GY, EZ], [40, 0, -50]);
  add('909559', gear(19, 10.5, 6, MAT.gold, 'x', 6.5), [3, GY, EZ], [75, 0, -80]);
  add('909556', gear(16, 9, 6, MAT.gold, 'x', 6.5), [16, GY, EZ], [95, 0, -90]);
  add('1315', bearing(2.5, 5, 4, 'x'), [21, GY, EZ], [110, 0, -90]);
  add('110129', screw(10, 3, '-x', 'cap'), [24, GY, EZ], [130, 0, -90]);

  /* ===================== 8. SHOCKS (p.17) ===================== */
  const SH = { f: [[FX + 13, 104, 72], [FX + 4, 18, 78]], r: [[RX - 13, 104, 72], [RX - 4, 18, 78]] };
  section('shock', 'Shock absorbers', 17, V([FX + 8, 60, 75], 170, [1, 0.3, 1]));
  step('Shock body and seals', 'Fit O-rings 600112 and cartridges 600234 / 600235 into the bottom of the gold shock body 600689, then screw on the bottom adjust nut 600158.');
  placeShock(SH.f[0], SH.f[1], (n) => ['600689', '600112', '600234', '600235', '600158'].includes(n));
  step('Shaft and piston', 'Push the shock shaft 600592 through from below. Fit washer 600180, piston 600145 and nut 110407 on top, and snap the ball end / spring cup 600118 onto the bottom.');
  placeShock(SH.f[0], SH.f[1], (n) => ['600592', '600180', '600145', '110407', '600118'].includes(n));
  step('Fill, close and spring', 'Fill with silicone shock oil, bleed the air, lay the membrane 600111 on top and close with the shock top 600573 and top nut 600574. Slide the spring 600597 over the body (other spring rates: 600598–600602).');
  placeShock(SH.f[0], SH.f[1], (n) => ['600111', '600573', '600574', '600597'].includes(n));

  /* ===================== 9. RADIO (p.18) ===================== */
  section('radio', 'Radio assembly', 18, V([50, 30, 40], 280, [0.6, 0.9, 1.2]));
  step('Servo mounts', 'Screw the servo mounts 600359 to the chassis from below with M5x12 flanged screws 110106 / M4x10 countersunk 110102.');
  [[86, 30], [86, 46], [116, 30], [116, 46]].forEach(([x, z]) => add('600359', box(6, 14, 10, MAT.nylon), [x, 10, z], [0, 40, 0]));
  [[34, 21], [64, 21]].forEach(([x, z]) => add('600359', box(10, 14, 6, MAT.nylon), [x, 10, z], [0, 40, 0]));
  [86, 116].forEach((x) => add('110106', screw(12, 5, 'y', 'button'), [x, 0, 38], [0, -40, 0]));
  step('Steering servo', 'Fit the steering servo between its mounts (M3x8 screws 110124) with the servo lever 600127 pointing up. Connect it to the servo saver with the 26 mm steering rod 600207 and ball joints 600131.');
  add('servo', group(box(20, 38, 40, MAT.black), at(cyl(4, 4, MAT.white), [0, 21, 10])), [101, 22, 38], [0, 70, 30], 'Steering servo — Dragon-RC digital MG (210003)');
  add('600127', box(4, 3, 16, MAT.nylon), [101, 44, 44], [0, 90, 30]);
  add('600207', link([101, 46, 50], [SX + 2, 52, 34], 1.1), [0, 0, 0], [0, 60, 40]);
  step('Throttle servo and linkage', 'Fit the throttle servo between its mounts with the lever 600127 facing the engine. Attach the brake link 600333 and the throttle rod 600363 with throttle balls 600361, collars 600362 and throttle spring 804181.');
  add('servo', group(box(40, 38, 20, MAT.black), at(cyl(4, 4, MAT.white, 'z'), [10, 0, -11])), [49, 22, 34], [0, 70, 30], 'Throttle servo');
  add('600127', box(4, 16, 3, MAT.nylon), [59, 26, 22], [0, 60, 20]);
  add('600363', rod([59, 32, 22], [-44, 44, EZ + 25], 0.9, MAT.steel), [0, 0, 0], [0, 50, 0]);
  add('600333', rod([59, 20, 22], [56, 26, 22], 0.9, MAT.steel), [0, 0, 0], [0, 30, 0]);
  add('600361', sphere(2.2, MAT.steel), [59, 32, 22], [0, 40, 10]);
  add('600362', tube(2.5, 1, 4, MAT.alu, [1, 0.1, -0.5]), [20, 36, 5], [0, 40, 0]);
  add('804181', coil(2.2, 10, 0.4, 7, MAT.steel, [1, 0.1, -0.5]), [8, 37, 0], [0, 45, 0]);
  step('Radio box', 'Mount the radio box 600358 over the servos (M3x8 screws 110124). Put the receiver pack in the battery bay, the receiver and switch 600106 in the receiver box, close the lid (M2x10 screws 110149) and fit the antenna rod 1606.');
  add('600358', group(plateXZ([[-15, 30], [88, 30], [88, 66], [-15, 66]], 44, 3, MAT.nylon), at(box(50, 6, 36, MAT.nylon), [20, 44, 48])), [0, 0, 0], [0, 80, 20]);
  add('battery', box(46, 24, 30, MAT.blue), [12, 59, 48], [0, 110, 20], 'Receiver pack (not included — RX hump pack 1600 mAh)');
  add('600358', box(30, 22, 34, MAT.nylon), [64, 58, 48], [0, 120, 20]);
  add('600106', box(8, 10, 8, MAT.black), [70, 74, 58], [0, 140, 10]);
  add('1606', cyl(1.2, 110, MAT.black), [75, 124, 40], [0, 120, 0]);

  /* ===================== 10. FINAL (p.19) ===================== */
  section('final', 'Final assembly', 19, V([0, 40, 0], 560, [0.8, 0.8, 1]));
  step('Shocks on the car', 'Mount the remaining three shocks (built like the first). Top: shock mount 600568 on the tower with pivot ball 600184; bottom: screw 600224 through the wishbone.', V([0, 60, 0], 520, [0.4, 0.9, 1]));
  placeShock([SH.f[0][0], SH.f[0][1], -72], [SH.f[1][0], SH.f[1][1], -78], null, true, ' (front right)');
  placeShock(SH.r[0], SH.r[1], null, true, ' (rear left)');
  placeShock([SH.r[0][0], SH.r[0][1], -72], [SH.r[1][0], SH.r[1][1], -78], null, true, ' (rear right)');
  [[FX + 13, 1], [FX + 13, -1], [RX - 13, 1], [RX - 13, -1]].forEach(([x, s]) => {
    add('600184', sphere(3.4, MAT.steel), [x, 104, s * 72], [0, 40, s * 30]);
    add('600224', screw(14, 3, s > 0 ? '-z' : 'z', 'button'), [x - (x > 0 ? 9 : -9), 18, s * 86], [0, -10, s * 40]);
  });
  step('Fuel tank', 'Mount the 150 cc tank 600411 on its posts (600335; labelled 600339 on the drawing) with rubbers 600115 and M3x12 screws 110145. Run silicone tubing 1494 from tank to carburettor and the pressure line to the pipe; fit clips 600123.', V([-40, 50, 20], 260, [0.3, 0.9, 1.2]));
  [[-70, 26], [-30, 26], [-70, 58]].forEach(([x, z]) => add('600335', cyl(3, 6, MAT.black), [x, 6, z], [0, -20, 0]));
  add('600411', group(box(48, 40, 38, MAT.tank), at(cyl(9, 6, MAT.black), [10, 23, 4])), [-50, 29, 42], [0, 90, 30]);
  add('600115', cyl(4, 3, MAT.black), [-50, 51, 22], [0, 120, 30]);
  add('110145', screw(12, 3, '-y', 'button'), [-70, 52, 26], [0, 140, 30]);
  add('1494', pipe([[-40, 52, 40], [-35, 62, 20], [-40, 55, 0], [-44, 46, EZ + 30]], 2.2, MAT.white), [0, 0, 0], [0, 60, 30]);
  add('600123', box(5, 4, 4, MAT.white), [-35, 62, 20], [0, 80, 30]);
  step('Air filter', 'Push the air filter boot 600236 onto the carburettor and fit the oiled air filter 600243 (foams 600340) into it.', V([-40, 60, -10], 220, [0.6, 0.6, 1]));
  add('600236', pipe([[-44, 44, EZ + 27], [-44, 50, EZ + 42], [-40, 64, EZ + 48]], 6, MAT.black), [0, 0, 0], [0, 40, 30]);
  add('600243', group(cyl(15, 38, MAT.white), at(cyl(15.5, 4, MAT.black), [0, 19, 0])), [-40, 84, EZ + 48], [0, 80, 20]);
  step('Exhaust', 'Fit the inline tuned pipe 212002 to the engine with its springs, rest it in the alu exhaust mount 600166 (screwed to the chassis, M3x12 110127) and secure it with the mounting wire 600100.', V([-120, 50, -40], 300, [0.2, 0.8, -1]));
  add('600166', box(10, 46, 10, MAT.alu), [-140, 23, -48], [0, -30, -30]);
  add('110127', screw(12, 3, 'y', 'flat'), [-140, 0, -48], [0, -60, -30]);
  const pipeGrp = group(
    pipe([[-72, 62, EZ], [-86, 60, EZ - 6], [-97, 58, -45], [-104, 58, -48]], 7, MAT.chrome),
    al(lathe([[7, 0], [11, 12], [12.5, 40], [11, 70], [6, 92], [4, 110], [0.01, 110]], MAT.chrome, 'y', 32), '-x')
  );
  pipeGrp.children[1].position.set(-104, 58, -48);
  add('212002', pipeGrp, [0, 0, 0], [-30, 40, -60]);
  add('600100', mesh_torus(), [-140, 58, -48], [0, 40, -60]);
  step('Body posts', 'Screw in the front body posts 600581 and rear body mounts 600583 (M3x16 countersunk 110132), slide on the body-post washers and fit body clips 1601 once the body is on.');
  LR((s) => {
    add('600581', cyl(3, 105, MAT.black), [FX + 34, 55, s * 46], [0, 80, 0]);
    add('600583', cyl(3, 50, MAT.black), [RX - 33, 145, s * 20], [0, 80, 0]);
    add('1601', mesh_clip(), [FX + 34, 104, s * 46], [0, 120, 0]);
    add('1601', mesh_clip(), [RX - 33, 166, s * 20], [0, 120, 0]);
  });
  step('Wheels', 'Push the mounted wheels onto the hexes and tighten the 17 mm wheel nuts 600222. Done — now go through the quick-start checks on page 4.', V([0, 40, 0], 600, [0.9, 0.8, 1.1]));
  [[FX, 1], [FX, -1], [RX, 1], [RX, -1]].forEach(([x, s]) => {
    add('215016', wheel(s), [x, AY, s * 128], [0, 0, s * 110]);
    add('600222', cyl(8.5, 7, MAT.alu, 'z', 6), [x, AY, s * 128], [0, 0, s * 150]);
  });

  function mesh_torus() { const m = G.GEO.mesh(new T.TorusGeometry(14, 0.7, 6, 24, Math.PI * 1.5), MAT.steel); m.rotation.y = Math.PI / 2; return m; }
  function mesh_clip() { const m = G.GEO.mesh(new T.TorusGeometry(4, 0.5, 6, 18, Math.PI * 1.6), MAT.steel); m.rotation.x = Math.PI / 2; return m; }

  G.MODEL = { PARTS, STEPS, SECTIONS };
})(window);
