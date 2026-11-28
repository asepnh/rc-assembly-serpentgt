/* Geometry helpers + part-name catalogue for the Cobra GT assembly guide.
   Units: mm. Axes: +X = front of car, +Y = up, +Z = left side. */
(function (G) {
  const T = G.THREE;
  const DS = T.DoubleSide;
  const mk = (color, m = 0.15, r = 0.6, extra = {}) =>
    new T.MeshStandardMaterial(Object.assign({ color, metalness: m, roughness: r, side: DS }, extra));

  const MAT = {
    nylon: mk(0x2c2f35, 0.05, 0.75),
    black: mk(0x1d1f23, 0.2, 0.55),
    alu: mk(0xc3c8cf, 0.75, 0.32),
    steel: mk(0x8d939c, 0.85, 0.28),
    bronze: mk(0xb8732f, 0.7, 0.38),
    gold: mk(0xd1a53a, 0.75, 0.3),
    yellow: mk(0xe2d84c, 0.1, 0.5),
    white: mk(0xe9e9e6, 0.05, 0.6),
    blue: mk(0x2a5bd7, 0.1, 0.5),
    red: mk(0xc8372d, 0.3, 0.45),
    rubber: mk(0x151515, 0, 0.95),
    carbon: mk(0x33363c, 0.35, 0.35),
    foam: mk(0x24262a, 0, 1),
    tank: mk(0xdedfd8, 0.05, 0.35, { transparent: true, opacity: 0.85 }),
    chrome: mk(0xdfe3e8, 0.95, 0.15),
    orange: mk(0xe8772e, 0.2, 0.5),
  };

  const UP = new T.Vector3(0, 1, 0);
  const AX = { x: [1, 0, 0], '-x': [-1, 0, 0], y: [0, 1, 0], '-y': [0, -1, 0], z: [0, 0, 1], '-z': [0, 0, -1] };
  const vec = (a) => (a instanceof T.Vector3 ? a.clone() : new T.Vector3(a[0], a[1], a[2]));

  function mesh(geo, m) {
    const o = new T.Mesh(geo, m || MAT.steel);
    o.castShadow = true;
    o.receiveShadow = true;
    return o;
  }
  function group(...ch) {
    const g = new T.Group();
    ch.flat().forEach((c) => c && g.add(c));
    return g;
  }
  // rotate an object built along +Y so that +Y points along `ax`
  function al(o, ax = 'y') {
    const d = vec(typeof ax === 'string' ? AX[ax] : ax).normalize();
    o.quaternion.setFromUnitVectors(UP, d);
    return o;
  }
  const at = (o, p) => { o.position.set(p[0], p[1], p[2]); return o; };

  const cyl = (r, len, m, ax = 'y', seg = 28, rTop) =>
    al(mesh(new T.CylinderGeometry(rTop ?? r, r, len, seg), m), ax);
  const box = (w, h, d, m) => mesh(new T.BoxGeometry(w, h, d), m);
  const sphere = (r, m) => mesh(new T.SphereGeometry(r, 18, 12), m);

  // lathe from [[radius, y], ...] around +Y, then aligned to ax
  function lathe(pts, m, ax = 'y', seg = 36, phiStart = 0, phiLen = Math.PI * 2) {
    const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(Math.max(p[0], 0.01), p[1])), seg, phiStart, phiLen);
    g.computeVertexNormals();
    return al(mesh(g, m), ax);
  }
  const tube = (ro, ri, len, m, ax = 'y') =>
    lathe([[ri, -len / 2], [ro, -len / 2], [ro, len / 2], [ri, len / 2], [ri, -len / 2]], m, ax);

  function bearing(ri, ro, w, ax = 'y') {
    const g = group(
      tube(ro, ro - 1.1, w, MAT.steel),
      tube(ri + 1.1, ri, w, MAT.steel),
      tube(ro - 1, ri + 1, w * 0.86, MAT.black)
    );
    return al(g, ax);
  }

  function gear(n, r, w, m, ax = 'y', bore = 3, depth = 2.2) {
    const s = new T.Shape();
    const rr = r - depth;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, d = (Math.PI * 2) / n;
      [[rr, a], [r, a + d * 0.28], [r, a + d * 0.5], [rr, a + d * 0.78]].forEach(([R, A], j) => {
        const x = R * Math.cos(A), y = R * Math.sin(A);
        if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y);
      });
    }
    s.closePath();
    if (bore) { const h = new T.Path(); h.absarc(0, 0, bore, 0, Math.PI * 2, true); s.holes.push(h); }
    const g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -w / 2);
    g.rotateX(-Math.PI / 2);
    return al(mesh(g, m), ax);
  }

  // screw: head at origin, shank runs along `dir`
  function screw(len, d = 3, dir = '-y', head = 'cap', m = MAT.black) {
    const g = new T.Group();
    if (head === 'flat') {
      const c = mesh(new T.CylinderGeometry(d, d / 2, d * 0.6, 16), m); c.position.y = -d * 0.3; g.add(c);
    } else if (head === 'button') {
      const c = mesh(new T.CylinderGeometry(d * 0.8, d * 0.95, d * 0.6, 16), m); c.position.y = d * 0.3; g.add(c);
    } else if (head === 'set') {
      // grub screw – no head
    } else {
      const c = mesh(new T.CylinderGeometry(d * 0.8, d * 0.8, d, 16), m); c.position.y = d / 2; g.add(c);
    }
    const sh = mesh(new T.CylinderGeometry(d / 2, d / 2, len, 10), m); sh.position.y = -len / 2; g.add(sh);
    const dv = vec(typeof dir === 'string' ? AX[dir] : dir).normalize().negate();
    g.quaternion.setFromUnitVectors(UP, dv);
    return g;
  }

  function rod(a, b, r, m, seg = 12) {
    const A = vec(a), B = vec(b);
    const L = A.distanceTo(B);
    const o = mesh(new T.CylinderGeometry(r, r, L, seg), m);
    o.position.copy(A).add(B).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(UP, B.clone().sub(A).normalize());
    return o;
  }
  function pipe(points, r, m, segs = 64) {
    const c = new T.CatmullRomCurve3(points.map(vec));
    return mesh(new T.TubeGeometry(c, segs, r, 12, false), m);
  }
  function coil(r, len, wire, turns, m, ax = 'y') {
    const pts = [];
    const N = turns * 24;
    for (let i = 0; i <= N; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push(new T.Vector3(r * Math.cos(a), -len / 2 + (len * i) / N, r * Math.sin(a)));
    }
    const c = new T.CatmullRomCurve3(pts);
    return al(mesh(new T.TubeGeometry(c, N * 2, wire, 8, false), m), ax);
  }
  // link = rod with a ball cup at each end
  function link(a, b, r, m = MAT.steel) {
    return group(rod(a, b, r, m), at(sphere(r * 2.2, MAT.black), a), at(sphere(r * 2.2, MAT.black), b));
  }

  function shape(pts, holes = []) {
    const s = new T.Shape();
    pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    s.closePath();
    holes.forEach(([x, y, r]) => { const h = new T.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(h); });
    return s;
  }
  // horizontal plate: pts in (x,z), bottom at y0
  function plateXZ(pts, y0, t, m, holes = []) {
    const g = new T.ExtrudeGeometry(shape(pts.map(([x, z]) => [x, -z]), holes.map(([x, z, r]) => [x, -z, r])), { depth: t, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); g.translate(0, y0, 0);
    return mesh(g, m);
  }
  // vertical plate across the car: pts in (z,y), centred on x0
  function plateYZ(pts, x0, t, m, holes = []) {
    const g = new T.ExtrudeGeometry(shape(pts.map(([z, y]) => [-z, y]), holes.map(([z, y, r]) => [-z, y, r])), { depth: t, bevelEnabled: false });
    g.rotateY(Math.PI / 2); g.translate(x0 - t / 2, 0, 0);
    return mesh(g, m);
  }
  // vertical plate along the car: pts in (x,y), centred on z0
  function plateXY(pts, z0, t, m, holes = []) {
    const g = new T.ExtrudeGeometry(shape(pts, holes), { depth: t, bevelEnabled: false });
    g.translate(0, 0, z0 - t / 2);
    return mesh(g, m);
  }

  function wheel(s) {
    const tyre = lathe([[31, -23], [44, -23], [48, -18], [48.5, 0], [48, 18], [44, 23], [31, 23], [31, -23]], MAT.rubber, 'y', 48);
    const rim = tube(31, 29.5, 44, MAT.alu);
    const face = cyl(9, 4, MAT.alu); face.position.y = -4;
    const spokes = [];
    for (let i = 0; i < 10; i++) {
      const b = box(20, 3, 3.2, MAT.alu);
      const a = (i / 10) * Math.PI * 2;
      b.position.set(Math.cos(a) * 19, -4, Math.sin(a) * 19);
      b.rotation.y = -a;
      spokes.push(b);
    }
    return al(group(tyre, rim, face, spokes), s > 0 ? 'z' : '-z');
  }

  // ---- names from the manual's parts list (pp. 9–13) ----
  const NL = '(no. on drawing; not in parts list)';
  const NAMES = {
    1311: 'Ball bearing 5x8x2', 1315: 'Ball bearing 5x10x4', 1321: 'Ball bearing 6x10x3', 1337: 'Ball bearing 15x21x4',
    1393: 'Ball bearing 13x19x4', 1394: 'Ball bearing 8x14x4 flanged', 1395: 'Ball bearing 8x19x6', 1396: 'Ball bearing 8x16x5',
    1494: 'Silicone fuel tubing 2x5', 1601: 'Body clip ' + NL, 1606: 'Antenna rod', 1639: 'Collar alu + setscrew',
    6503: 'Clutch collet ' + NL, 6626: '2-speed spring',
    110102: 'Screw countersunk M4x10', 110106: 'Screw flanged roundhead M5x12', 110107: 'Screw cylinder head M3x16',
    110108: 'Screw roundhead M3x6', 110109: 'Screw roundhead M3x10', 110112: 'Screw roundhead M3x12', 110116: 'Setscrew M3x3',
    110118: 'Setscrew M4x4', 110122: 'Screw countersunk M3x6', 110124: 'Screw roundhead M3x8', 110126: 'Screw countersunk M2.5x12',
    110127: 'Screw countersunk M3x12', 110129: 'Screw cylinder head M3x10', 110132: 'Screw countersunk M3x16', 110137: 'Setscrew M3x6',
    110138: 'Screw countersunk M4x14', 110140: 'Screw roundhead M3x20', 110141: 'Screw roundhead M3x22', 110144: 'Screw roundhead M3x18',
    110145: 'Screw flanged roundhead M3x12', 110146: 'Screw flanged roundhead M3x16', 110147: 'Screw Phillips roundhead M2.5x5',
    110148: 'Setscrew M5x4', 110149: 'Screw countersunk M2x10', 110157: 'Screw countersunk M3x5', 110159: 'Screw countersunk M3x18',
    110167: 'Screw flanged roundhead M3x18', 110175: 'Screw cylinder head M3x40', 110202: 'Pin 5x5', 110212: 'Pin 2.5x17',
    110214: 'Pin 3x15', 110216: 'Pin 2.5x15', 110219: 'Pin 2x14', 110301: 'E-clip 3.2', 110401: 'Shim 3.2x7x0.5', 110402: 'Nut nylock M3',
    110405: 'Nut nylock M4 flanged', 110407: 'Nut M3', 110423: 'Shim 5x8x0.1', 110431: 'Shim 8x11x0.1', 110432: 'Shim 8x11x0.2',
    110439: 'Shim 3x7.5x1', 110440: 'Shim 2.5x5x0.4',
    212001: 'Pull-start engine .21 (Novarossi 3.5cc)', 212002: 'Tuned pipe set .21', 215016: '1/8 GT tyre, mounted',
    600100: 'Exhaust mounting wire', 600105: 'Servo saver spring', 600106: 'Receiver switch / mount ' + NL, 600109: 'O-ring servo saver nut',
    600111: 'Shock membrane', 600112: 'O-ring shock bottom', 600113: 'O-ring shock nut', 600115: 'Tank mounting rubber', 600118: 'Shock part frame nylon (ball end / spring cup)',
    600119: 'Centre diff holder', 600120: 'Throttle lever ' + NL, 600121: 'Brake lever / adjuster', 600122: 'Brace front / rear nylon (labelled 600112 on drawing)',
    600123: 'Clip / plug set for fuel tube', 600126: 'Washer / nut nylon M3', 600127: 'Throttle / steering servo lever', 600128: 'Servo saver set nylon',
    600129: 'Diff case front set', 600130: 'Diff case rear set', 600131: 'Ball joint', 600135: 'Wishbone front L+R', 600136: 'C-hub 10° L+R',
    600145: 'Shock piston', 600158: 'Shock adjust nut + O-ring', 600166: 'Exhaust mount alu', 600167: 'Steering rack mount',
    600169: 'Servo saver adjust nut', 600170: 'Servo saver shaft outer', 600180: 'Washer shock shaft', 600183: 'Bushing suspension arm',
    600184: 'Pivot ball 6.75 double', 600186: 'Track rod M4x51', 600187: 'Track rod M5x46', 600188: 'Track rod M5x53',
    600193: 'Pivot ball threaded anti-roll bar', 600197: 'Driveshaft insert', 600203: 'Brake plate', 600207: 'Rod steering servo 26mm',
    600215: 'Diff shim / gasket ' + NL, 600222: 'Wheel nut 17mm', 600223: 'Wheel hexagon (front)', 600224: 'Shock lower screw ' + NL,
    600234: 'Shock cartridge stepped', 600235: 'Shock cartridge', 600236: 'Air filter boot', 600238: 'Anti-roll bar rear 2.5mm',
    600241: 'Anti-roll bar front 2.5mm', 600243: 'Air filter + foam', 600333: 'Brake / throttle link', 600335: 'Post fuel tank',
    600358: 'Radio box V2', 600359: 'Servo mount V2', 600360: 'Throttle lever shaft', 600361: 'Throttle ball', 600362: 'Collar V2',
    600363: 'Throttle rod V2', 600411: 'Fuel tank 150cc with filter', 600425: 'Diff housing V2', 600481: 'Steering block L+R V2',
    600495: 'Diff pinion 13T', 600501: 'Complete FR/RR 44T diff', 600524: 'Brake disk', 600525: 'Brake lever insert', 600526: 'Brake piston',
    600527: 'Brake excenter', 600528: 'Brake plate mount set', 600532: 'Gear coupler', 600533: 'Centre driveshaft front',
    600534: 'Centre driveshaft rear', 600535: 'Driveshaft front', 600537: 'Wheel axle front', 600539: 'Pin steering block',
    600543: 'Hinge pin', 600544: 'Anti-roll bar nut', 600545: 'Anti-roll bar bushing', 600546: 'Pivot ball anti-roll bar',
    600547: 'Hinge pin rear outer', 600548: 'Suspension bracket FR-FR', 600549: 'Suspension bracket FR-RR', 600550: 'Suspension bracket RR-FR',
    600551: 'Suspension bracket RR-RR', 600552: 'Transmission brace mount rear', 600553: 'Pivot ball 7.5 double', 600554: 'Pivot ball steering short',
    600555: 'Pivot ball steering long', 600556: 'Servo saver post', 600557: 'Steering rack alu', 600558: 'Top deck front', 600562: 'Diff outdrive FR/RR',
    600563: 'Flywheel 3-pin', 600564: 'Clutch shoe carbon', 600565: 'Clutch spring 0.9mm', 600568: 'Shock mount', 600569: 'Engine mount',
    600573: 'Shock top', 600574: 'Shock top nut', 600581: 'Body post front', 600582: 'Bumper', 600583: 'Body mount rear',
    600584: 'Wheel hexagon rear', 600590: '2-speed centre outdrive', 600592: 'Shock shaft', 600593: '2-speed shaft', 600594: '2-speed adaptor',
    600597: 'Shock spring (red 18 lbs shown)', 600614: 'Foam bumper', 600615: '2-speed gear cover', 600623: 'Diff gear 44T',
    600633: 'Wishbone rear L+R', 600634: 'Upright L+R', 600679: 'Driveshaft rear', 600680: 'Wheel axle rear', 600689: 'Shock body alu',
    600690: 'Shock tower front alu', 600691: 'Shock tower rear alu', 600692: 'Chassis alu', 600693: 'Clutch bell 2-speed',
    902416: '2-speed shoe set', 903343: 'Anti-roll bar spacer 3mm', 903362: '2-speed gearbox housing', 903363: '2-speed drive flange',
    903365: '2-speed gearbox spacer', 903372: '2-speed gear 49T', 903375: '2-speed gear 45T', 909556: 'Centax pinion 16T', 804181: 'Throttle spring', 909559: 'Centax pinion 19T',
  };

  G.GEO = { T, MAT, al, at, mesh, group, cyl, box, sphere, lathe, tube, bearing, gear, screw, rod, pipe, coil, link, plateXZ, plateYZ, plateXY, wheel, vec };
  G.NAMES = NAMES;
})(window);
