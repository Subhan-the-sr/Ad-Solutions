/* Kiosks and the powder coating line */
(function () {
  var T = THREE, K = KIT, V = K.V, M = K.M, P = K.P, box = K.box, rbox = K.rbox, cyl = K.cyl, rod = K.rod, plane = K.plane, grp = K.grp, ball = K.ball, mesh = K.mesh, rnd = K.rnd;

  K.wallsKiosk = function (opt) {
    opt = opt || {};
    var g = new T.Group(), red = M(0xd3121b, 0.26, 0.3), white = M(0xf3f2ef, 0.35), dark = M(0x7a0c12, 0.6), w = 3.2, d = 2.3;
    box(g, w + 0.1, 0.12, d + 0.1, 0, 0.06, 0, M(0x8a8a8a, 0.8));
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { rbox(g, 0.26, 2.6, 0.26, sx * (w / 2 - 0.13), 1.42, sz * (d / 2 - 0.13), red, 0.02); }); });
    /* skirting, lower walls, header on every face */
    [[0, d / 2, 0, w], [0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]].forEach(function (a, i) {
      var f = grp(g, a[0], a[1], a[2]), L = a[3] - 0.5, z = -0.11;
      box(f, L, 0.9, 0.07, 0, 0.67, z, red); box(f, L, 0.24, 0.08, 0, 0.24, z + 0.005, white);
      for (var q = -L / 2 + 0.06; q < L / 2; q += 0.09) box(f, 0.012, 0.22, 0.01, q, 0.24, z + 0.048, M(0xd8d6d2, 0.5));
      box(f, L, 0.5, 0.09, 0, 2.47, z, red);
      if (i !== 1) {
        plane(f, Math.min(L - 0.2, 2.0), Math.min(L - 0.2, 2.0) * 0.16, P('w_logo', 0.3), 0, 2.47, z + 0.048);
        plane(f, 0.52, 0.47, P('w_badge2', 0.3), 0, 0.71, z + 0.04);
        plane(f, 0.62, 0.33, P('w_doodle1', 0.3), -L * 0.32, 0.72, z + 0.038); plane(f, 0.62, 0.33, P('w_doodle2', 0.3), L * 0.32, 0.72, z + 0.038);
        rbox(f, L + 0.14, 0.06, 0.34, 0, 1.15, 0.03, red, 0.015); box(f, L + 0.1, 0.12, 0.05, 0, 1.07, 0.13, white);
        box(f, L, 0.12, 0.14, 0, 2.17, z + 0.03, white);
        [-L / 2 + 0.02, 0, L / 2 - 0.02].forEach(function (x, j) { if (j !== 1) box(f, 0.035, 1.02, 0.035, x, 1.66, z + 0.02, M(0xc9ccd2, 0.25, 0.9)); });
      } else { box(f, L, 1.02, 0.06, 0, 1.63, z, red); plane(f, 0.7, 0.63, P('w_badge', 0.3), 0, 1.65, z + 0.033); }
    });
    /* interior: printed back wall, chest freezer, tubs */
    box(g, w - 0.3, 1.9, 0.04, 0, 1.3, -d / 2 + 0.18, dark); plane(g, w - 0.45, 1.2, P('w_inside', 0.4), 0, 1.63, -d / 2 + 0.203);
    rbox(g, 1.3, 0.85, 0.6, 0.55, 0.55, -0.35, white, 0.05); box(g, 1.2, 0.03, 0.52, 0.55, 0.99, -0.35, M(0x9fd6ee, 0.05, 0.2, { transparent: true, opacity: 0.45 }));
    for (var i = 0; i < 10; i++) cyl(g, 0.07, 0.06, 0.11, 0.1 + (i % 5) * 0.22, 0.92, -0.48 + Math.floor(i / 5) * 0.24, M([0xf3e7c8, 0x5b3220, 0xe7a0b0, 0xf0c75a][i % 4], 0.5));
    box(g, 2.4, 0.04, 0.08, 0, 2.18, 0.3, M(0xffffff, 0.4, 0, { emissive: 0xfff2cc, emissiveIntensity: 1.6 }));
    /* pitched roof with white fascia */
    var roof = new T.ConeGeometry(Math.SQRT1_2, 1, 4); roof.rotateY(Math.PI / 4);
    var r = mesh(g, roof, M(0xd3121b, 0.35, 0.25), 0, 2.97, 0); r.scale.set(w + 0.9, 0.36, d + 0.9);
    box(g, w + 0.9, 0.09, d + 0.9, 0, 2.76, 0, white); box(g, w + 0.92, 0.04, d + 0.92, 0, 2.81, 0, red);
    K.contact(g, 5.4, 4.4);
    return opt.noBake ? g : K.bake(g);
  };

  K.cornettoKiosk = function () {
    var g = new T.Group(), blue = M(0x0f6fd0, 0.25, 0.3), sky = M(0x22a6e6, 0.3, 0.25), steel = M(0xd5d9de, 0.4, 0.75), w = 2.6;
    box(g, w - 0.2, 2.6, w - 0.2, 0, 1.3, 0, blue);
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { rbox(g, 0.34, 2.68, 0.34, sx * (w / 2 - 0.1), 1.34, sz * (w / 2 - 0.1), blue, 0.03); }); });
    for (var s = 0; s < 4; s++) {
      var f = grp(g, 0, 0, s * Math.PI / 2), z = w / 2 - 0.085;
      /* corrugated roller shutter, slat by slat */
      for (var y = 1.2; y < 2.45; y += 0.075) { var c = cyl(f, 0.038, 0.038, w - 0.56, 0, y, z - 0.012, steel, 10); c.rotation.z = Math.PI / 2; }
      box(f, w - 0.5, 0.12, 0.09, 0, 2.52, z + 0.02, steel);
      rbox(f, w - 0.4, 0.055, 0.32, 0, 1.13, z + 0.11, M(0xe9ecef, 0.3, 0.4), 0.015);
      plane(f, w - 0.56, 1.06, P('c_cones', 0.35), 0, 0.56, z + 0.012);
    }
    box(g, w + 0.55, 0.52, w + 0.55, 0, 2.95, 0, sky); box(g, w + 0.7, 0.08, w + 0.7, 0, 3.25, 0, blue);
    for (var q = 0; q < 4; q++) { var f2 = grp(g, 0, 0, q * Math.PI / 2); plane(f2, 1.3, 1.15, M(0xffffff, 0.35, 0, { map: K.tex('c_logo'), alphaTest: 0.5 }), 0, 3.14, w / 2 + 0.29); }
    /* the giant cone */
    var cg = grp(g, -w / 2 - 0.25, w / 2 + 0.15);
    cyl(cg, 0.34, 0.36, 0.05, 0, 0.03, 0, M(0x222222, 0.5), 24);
    cyl(cg, 0.045, 0.012, 0.75, 0, 0.42, 0, M(0x4a2a18, 0.5));
    cyl(cg, 0.44, 0.045, 1.75, 0, 1.62, 0, M(0x2590dd, 0.25, 0.2), 28);
    var lab = new T.CylinderGeometry(0.372, 0.21, 0.7, 24, 1, true, -0.75, 1.5); mesh(cg, lab, P('c_side', 0.3), 0, 1.87, 0.004);
    cyl(cg, 0.475, 0.43, 0.2, 0, 2.55, 0, M(0xc8101a, 0.3), 28); plane(cg, 0.2, 0.17, P('w_badge', 0.3), 0, 2.55, 0.462);
    ball(cg, 0.4, 0, 2.7, 0, M(0x46240f, 0.3), 26).scale.set(1, 0.7, 1); ball(cg, 0.2, 0.05, 2.98, 0, M(0xf3e3c0, 0.45), 20);
    K.contact(g, 5, 5);
    return K.bake(g);
  };

  /* a worker in white coverall, hood, respirator and a spray gun */
  K.painter = function () {
    var p = K.person({ shirt: 0xe9eef2, pants: 0xe9eef2, kameez: false, hairColor: 0xe9eef2 });
    ball(p.head, 0.125, 0, 0.01, -0.015, M(0xe9eef2, 0.8), 18);
    rbox(p.head, 0.15, 0.045, 0.03, 0, 0.015, 0.112, M(0x15191d, 0.15, 0.6), 0.012);
    rbox(p.head, 0.09, 0.07, 0.06, 0, -0.05, 0.115, M(0x2b2f36, 0.5), 0.022);
    [-1, 1].forEach(function (s) { var f = cyl(p.head, 0.028, 0.028, 0.035, s * 0.062, -0.055, 0.11, M(0xe0a81c, 0.5), 12); f.rotation.x = 1.57; });
    p.arms[1].a.rotation.x = -1.0; p.arms[1].b.rotation.x = -0.55; p.arms[0].a.rotation.x = -0.6; p.arms[0].b.rotation.x = -1.1;
    var gun = grp(p.arms[1].end, 0, 0); gun.rotation.x = 1.55; gun.userData.live = true;
    rbox(gun, 0.06, 0.08, 0.2, 0, -0.02, 0.08, M(0xf2a137, 0.35, 0.3), 0.02); var n = cyl(gun, 0.022, 0.028, 0.14, 0, 0, 0.23, M(0x23262b, 0.3, 0.6)); n.rotation.x = 1.57; rbox(gun, 0.045, 0.13, 0.05, 0, -0.1, 0.02, M(0x23262b, 0.5), 0.012);
    return p;
  };

  /* spray booth with a part being coated; returns {g, update(t)} */
  K.booth = function () {
    var g = new T.Group(), shell = M(0x2c5d8f, 0.35, 0.55), inner = M(0xdfe5ea, 0.35, 0.6), dk = M(0x23262d, 0.5, 0.6), w = 4.6, h = 3.3, d = 2.8;
    box(g, w, 0.08, d, 0, 0.04, 0, M(0x55585f, 0.6, 0.6));
    box(g, w, h, 0.08, 0, h / 2, -d / 2, inner);
    for (var x = -w / 2 + 0.4; x < w / 2; x += 0.55) box(g, 0.02, h - 0.5, 0.02, x, h / 2, -d / 2 + 0.05, M(0xaab3bc, 0.3, 0.8));
    [-1, 1].forEach(function (s) {
      box(g, 0.08, h, d, s * w / 2, h / 2, 0, shell);
      box(g, 0.03, h - 0.3, d - 0.3, s * (w / 2 - 0.06), h / 2, 0, inner);
      box(g, 0.12, h, 0.12, s * w / 2, h / 2, d / 2, M(0xf2c318, 0.4, 0.4));
      box(g, 0.04, 1.9, 0.1, s * (w / 2 - 0.1), 1.65, d / 2 - 0.35, M(0xffffff, 0.4, 0, { emissive: 0xffffff, emissiveIntensity: 1.5 }));
    });
    box(g, w + 0.2, 0.35, d + 0.1, 0, h + 0.1, 0, shell);
    var t = K.textTex('POWDER COATING BOOTH', '#1d2730', '#ffffff', 1024, 96); plane(g, 3.2, 0.3, new T.MeshBasicMaterial({ map: t }), 0, h + 0.1, d / 2 + 0.06);
    box(g, w * 0.8, 0.04, 0.2, 0, h - 0.1, 0.3, M(0xffffff, 0.4, 0, { emissive: 0xffffff, emissiveIntensity: 1.3 }));
    /* cyclone recovery unit with ducting */
    var cy = grp(g, w / 2 + 1.0, -0.5), ss = M(0xb9c0c8, 0.28, 0.85);
    cyl(cy, 0.55, 0.55, 1.4, 0, 2.3, 0, ss, 28); cyl(cy, 0.55, 0.13, 1.1, 0, 1.05, 0, ss, 28); cyl(cy, 0.2, 0.2, 0.45, 0, 3.2, 0, ss); cyl(cy, 0.25, 0.25, 0.45, 0, 0.28, 0, dk, 20);
    [-0.5, 0.5].forEach(function (x) { [-0.5, 0.5].forEach(function (z) { rod(cy, V(x * 1.1, 0, z * 1.1), V(x, 1.65, z), 0.035, dk); }); });
    K.tube(g, [V(w / 2, 1.3, -0.5), V(w / 2 + 0.45, 1.6, -0.5), V(w / 2 + 0.55, 2.55, -0.5)], 0.19, ss);
    K.tube(g, [V(w / 2 + 1.0, 3.4, -0.5), V(w / 2 + 1.0, 3.9, -0.5), V(w / 2 + 0.2, 4.0, -0.9), V(-w / 2, 4.0, -1.2)], 0.19, ss);
    var cab = grp(g, -w / 2 - 0.6, d / 2 - 0.3, 0.3); rbox(cab, 0.55, 1.35, 0.35, 0, 0.7, 0, M(0x4b535e, 0.35, 0.6), 0.03); box(cab, 0.34, 0.22, 0.02, 0, 1.12, 0.185, M(0x0b2a1a, 0.2, 0.2, { emissive: 0x27d07a, emissiveIntensity: 0.7 }));
    [[-0.13, 0xd12a2a], [0, 0x2fae55], [0.13, 0xf2c318]].forEach(function (a) { var b = cyl(cab, 0.035, 0.035, 0.04, a[0], 0.82, 0.19, M(a[1], 0.3)); b.rotation.x = 1.57; });
    K.bake(g);
    /* live parts: iron stand on a hanger that gradually takes colour */
    var paint = new T.MeshStandardMaterial({ color: 0x8d9298, roughness: 0.45, metalness: 0.7 });
    var part = K.standGreen({ bare: true, mat: paint }); part.scale.setScalar(0.88); part.position.set(-0.55, 0.45, -0.35); part.userData.live = true; g.add(part);
    part.children.forEach(function (c) { if (c.material && c.material.transparent) c.visible = false; });
    rod(g, V(-0.55, 2.3, -0.56), V(-0.55, 3.1, -0.56), 0.008, dk).userData.live = true;
    var op = K.painter(); op.g.position.set(0.95, 0.08, 0.45); op.g.rotation.y = -2.2; g.add(op.g);
    var N = 700, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = [];
    for (var i = 0; i < N; i++) seed.push([rnd(), rnd() - 0.5, rnd() - 0.5]);
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    var pm = new T.PointsMaterial({ color: 0x1fbf73, size: 0.028, transparent: true, opacity: 0.85, depthWrite: false });
    var pts = new T.Points(geo, pm); pts.frustumCulled = false; g.add(pts);
    var raw = new T.Color(0x8d9298), colors = [new T.Color(0x0f9a57), new T.Color(0xc4141b), new T.Color(0xe8641c)];
    function update(tm) {
      var cyc = tm / 9, k = Math.floor(cyc) % 3, f = cyc % 1, c = colors[k];
      paint.color.copy(raw).lerp(c, Math.min(1, f * 1.35)); paint.metalness = 0.7 - Math.min(0.45, f); pm.color.copy(c);
      var sweep = Math.sin(tm * 2.2) * 0.3;
      op.arms[1].a.rotation.x = -1.05 + sweep * 0.5; op.body.rotation.y = Math.sin(tm * 1.1) * 0.18; op.head.rotation.x = 0.08 - sweep * 0.2;
      var from = V(0.47, 1.3 + sweep * 0.45, 0.13), to = V(-0.5, 1.45 + sweep * 1.2, -0.3);
      for (var i = 0; i < N; i++) {
        var s = seed[i], u = (s[0] + tm * 1.6) % 1, spread = u * u * 0.75;
        pos[i * 3] = from.x + (to.x - from.x) * u + s[1] * spread * 0.4;
        pos[i * 3 + 1] = from.y + (to.y - from.y) * u + s[2] * spread;
        pos[i * 3 + 2] = from.z + (to.z - from.z) * u + (s[1] * s[2]) * spread * 2;
      }
      geo.attributes.position.needsUpdate = true;
    }
    update(3);
    return { g: g, update: update };
  };
})();
