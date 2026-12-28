/* Ad Solution walkable worlds: store | kiosks | workshop */
(function () {
  var stage = document.getElementById('stage');
  if (!stage || stage.dataset.world === 'hero') return;
  var T = THREE, K = KIT, V = K.V, M = K.M, box = K.box, rbox = K.rbox, plane = K.plane, cyl = K.cyl, rod = K.rod, grp = K.grp, sign = K.sign, rnd = K.rnd;
  var kind = stage.dataset.world, coarse = matchMedia('(pointer: coarse)').matches;
  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { stage.classList.add('nogl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  stage.prepend(renderer.domElement);
  var scene = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, 0.1, 220);
  cam.rotation.order = 'YXZ';
  var pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new T.RoomEnvironment(renderer), 0.04).texture;

  var solids = [], clickable = [], zones = {}, updaters = [], bounds, start;
  function solid(x, z, w, d) { solids.push([x - w / 2 - 0.3, x + w / 2 + 0.3, z - d / 2 - 0.3, z + d / 2 + 0.3]); }
  function tag(g, id) { g.traverse(function (o) { if (o.isMesh) { o.userData.zone = id; clickable.push(o); } }); return g; }
  function place(obj, x, z, ry, id, w, d, parent) { obj.position.x = x; obj.position.z = z; obj.rotation.y = ry || 0; (parent || scene).add(obj); if (w) solid(x, z, w, d); if (id) tag(obj, id); return obj; }
  function lights(hemi, sunI, sunPos, ext) {
    scene.add(new T.HemisphereLight(0xffffff, 0x6d6255, hemi));
    var s = new T.DirectionalLight(0xfff1dc, sunI); s.position.copy(sunPos); s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048); var c = s.shadow.camera; c.left = -ext; c.right = ext; c.top = ext; c.bottom = -ext; c.far = 80; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03;
    scene.add(s);
  }
  function ground(w, d, m, x, z) { var o = new T.Mesh(new T.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x || 0, 0, z || 0); o.receiveShadow = true; scene.add(o); return o; }
  function tiles(base, line, n) { return K.canvasTex(512, 512, function (g) { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (var i = 0; i < 2600; i++) { g.fillStyle = 'rgba(' + (rnd() > 0.5 ? '255,255,255,' : '90,80,70,') + rnd() * 0.16 + ')'; g.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 6, 2 + rnd() * 5); } g.strokeStyle = line; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke(); }, n[0], n[1]); }
  function portal(x, z, ry, label, href) {
    var g = grp(scene, x, z, ry), fr = M(0x7f4a9e, 0.3, 0.3), dr = M(0x3a2150, 0.3, 0.4), h = M(0xf2a137, 0.25, 0.7);
    box(g, 0.18, 3, 0.3, -1.3, 1.5, 0, fr); box(g, 0.18, 3, 0.3, 1.3, 1.5, 0, fr); box(g, 2.78, 0.2, 0.3, 0, 3.05, 0, fr);
    var leaves = [-1, 1].map(function (s) {
      var piv = grp(g, s * 1.2, 0); piv.userData.live = true;
      box(piv, 1.18, 2.9, 0.07, -s * 0.59, 1.45, 0, dr); box(piv, 0.7, 1.5, 0.02, -s * 0.59, 1.8, 0.045, M(0xbfe0ee, 0.05, 0.5, { transparent: true, opacity: 0.6 })); box(piv, 0.04, 0.5, 0.06, -s * 1.08, 1.35, 0.08, h);
      return { p: piv, s: s };
    });
    sign(g, label, 0, 3.45, 0.05, 2.7, 0, '#f2a137', '#1a1220');
    var door = { x: x, z: z, open: 0, go: false, leaves: leaves, href: href };
    g.traverse(function (o) { if (o.isMesh) { o.userData.door = door; clickable.push(o); } });
    updaters.push(function (t, dt) {
      var want = door.go || Math.hypot(pos.x - x, pos.z - z) < 2.6 ? 1 : 0;
      door.open += (want - door.open) * Math.min(1, dt * 3.5);
      leaves.forEach(function (l) { l.p.rotation.y = l.s * door.open * 1.45; });
    });
    return door;
  }

  /* ---------- people who walk a route and shop ---------- */
  function walker(route, look, opt) {
    opt = opt || {};
    var rig = K.person(look), g = rig.g, trolley = opt.cart ? K.cart() : null, held = null, count = 2;
    scene.add(g);
    if (trolley) { scene.add(trolley); held = K.pack(scene, 'p_flav1', 0.16, 0.28, 0.07, 0, 0, 0); held.visible = false; }
    var i = opt.start || 0, p = V(route[i][0], 0, route[i][1]), heading = 0, mode = 'walk', clock = 0, phase = rnd() * 6, speed = 0.55 + rnd() * 0.25, from = V(0, 0, 0), grabbed = false;
    updaters.push(function (t, dt) {
      var wp = route[(i + 1) % route.length];
      if (mode === 'walk') {
        var dx = wp[0] - p.x, dz = wp[1] - p.z, d = Math.hypot(dx, dz);
        var blocked = Math.hypot(pos.x - (p.x + Math.sin(heading)), pos.z - (p.z + Math.cos(heading))) < 0.9;
        if (d < 0.08) { i = (i + 1) % route.length; if (route[i][2] != null) { mode = 'pick'; clock = 0; grabbed = false; } }
        else {
          var want = Math.atan2(dx, dz), diff = Math.atan2(Math.sin(want - heading), Math.cos(want - heading)); heading += diff * Math.min(1, dt * 6);
          if (!blocked) { var st = Math.min(d, speed * dt); p.x += dx / d * st; p.z += dz / d * st; phase += st * 4.6; }
        }
        rig.walk(phase, blocked ? 0 : 1);
        if (trolley) { rig.arms.forEach(function (a) { a.a.rotation.x = -0.75; a.b.rotation.x = -0.55; }); }
        rig.head.rotation.y = Math.sin(t * 0.6 + phase * 0.1) * 0.35; rig.body.rotation.x = trolley ? 0.08 : 0;
      } else {
        clock += dt;
        var face = route[i][2], df = Math.atan2(Math.sin(face - heading), Math.cos(face - heading)); heading += df * Math.min(1, dt * 5);
        rig.walk(0, 0); rig.head.rotation.y = 0;
        var reach = clock < 1.2 ? Math.max(0, (clock - 0.3) / 0.9) : clock < 2.6 ? 1 - (clock - 1.2) / 1.4 : 0;
        rig.arms[1].a.rotation.x = -1.55 * reach - 0.2; rig.arms[1].b.rotation.x = -0.15 - 0.3 * (1 - reach);
        rig.head.rotation.x = 0.1; rig.body.rotation.x = 0.1 * reach;
        if (held) {
          if (clock > 1.2 && clock < 2.7) {
            g.updateMatrixWorld(true); var hand = rig.arms[1].end.getWorldPosition(V(0, 0, 0)), u = Math.max(0, (clock - 1.9) / 0.8);
            var goal = trolley.position.clone(); goal.y = 0.75;
            held.visible = true; held.position.lerpVectors(hand, goal, Math.min(1, u)); held.position.y += Math.sin(Math.min(1, u) * Math.PI) * 0.25 - 0.14; held.rotation.set(u * -1.2, heading, 0);
          } else if (clock >= 2.7 && !grabbed) {
            grabbed = true; held.visible = false; count = count >= trolley.userData.goods.length ? 2 : count + 1;
            trolley.userData.goods.forEach(function (o, n) { o.visible = n < count; });
          }
        }
        if (clock > 3.2) { mode = 'walk'; }
      }
      g.position.set(p.x, 0, p.z); g.rotation.y = heading;
      if (trolley) {
        var off = mode === 'walk' ? 0.82 : 0.7, side = mode === 'walk' ? 0 : -0.72;
        var tx = p.x + Math.sin(heading) * (mode === 'walk' ? off : 0.25) + Math.cos(heading) * side, tz = p.z + Math.cos(heading) * (mode === 'walk' ? off : 0.25) - Math.sin(heading) * side;
        trolley.position.x += (tx - trolley.position.x) * Math.min(1, dt * 7); trolley.position.z += (tz - trolley.position.z) * Math.min(1, dt * 7);
        trolley.rotation.y += Math.atan2(Math.sin(heading - trolley.rotation.y), Math.cos(heading - trolley.rotation.y)) * Math.min(1, dt * 7);
      }
    });
    if (trolley) { trolley.position.set(p.x, 0, p.z + 0.8); }
    return rig;
  }

  /* ================= SUPERMARKET ================= */
  function buildStore() {
    scene.background = new T.Color(0xd9d4cc);
    lights(0.55, 1.15, V(7, 16, 9), 22);
    ground(26, 36, new T.MeshStandardMaterial({ map: tiles('#d8d2c6', '#aaa294', [13, 18]), roughness: 0.22, metalness: 0.05 }), 0, -1);
    var wall = M(0xe9e4da, 0.9), band = M(0x7f4a9e, 0.6);
    box(scene, 26, 4.8, 0.3, 0, 2.4, -19.15, wall);
    [-13.15, 13.15].forEach(function (x) { box(scene, 0.3, 4.8, 36.4, x, 2.4, -1, wall); box(scene, 0.06, 0.6, 36, x - Math.sign(x) * 0.19, 3.85, -1, band); });
    box(scene, 26, 0.6, 0.06, 0, 3.85, -18.97, band);
    box(scene, 10, 4.8, 0.3, -8, 2.4, 17.15, wall); box(scene, 10, 4.8, 0.3, 8, 2.4, 17.15, wall); box(scene, 6, 1.4, 0.3, 0, 4.1, 17.15, band);
    sign(scene, 'AD SOLUTION  •  A HOUSE OF CREATION', 0, 4.1, 16.98, 5.8, Math.PI);
    /* ceiling: tile grid, recessed panels, ducts */
    var ct = K.canvasTex(256, 256, function (g) { g.fillStyle = '#cfccc6'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#8f8c86'; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); }, 22, 30);
    var ceil = new T.Mesh(new T.PlaneGeometry(26, 36), new T.MeshBasicMaterial({ map: ct })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.8, -1); scene.add(ceil);
    var lamp = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), lg = grp(scene);
    for (var x = -10; x <= 10; x += 5) for (var z = -16; z <= 14; z += 4) { var l = plane(lg, 1.2, 0.6, lamp, x, 4.79, z); l.rotation.x = Math.PI / 2; }
    var duct = M(0xc3c7cc, 0.35, 0.8);
    [-7.5, 7.5].forEach(function (x) { var c = cyl(scene, 0.28, 0.28, 34, x, 4.42, -1, duct, 18); c.rotation.x = Math.PI / 2; c.castShadow = false; });
    /* columns */
    [[-7.4, 7.5], [7.4, 7.5], [-7.4, -11.5], [3.8, -11.5]].forEach(function (a) { rbox(scene, 0.55, 4.8, 0.55, a[0], 2.4, a[1], M(0xe4dfd5, 0.7), 0.05); box(scene, 0.62, 0.5, 0.62, a[0], 0.25, a[1], band); solid(a[0], a[1], 0.6, 0.6); });

    /* project gondolas as end caps, with full aisles behind them */
    var caps = [[-5, K.gondolaVaseline, 1.45], [0, K.gondolaSurf, 1.1], [5, K.gondolaKnorr, 1.35]];
    caps.forEach(function (c) { place(c[1](), c[0], 4.4, 0, 'gondola', c[2], 0.9); });
    var aisleStock = grp(scene);
    var MIX = [[K.ZAIQA, 0.34], [null, 0.3], [[['p_nred', 0.24, 0.17], ['p_nteal', 0.24, 0.17], ['p_ngreen', 0.2, 0.2], ['p_red', 0.26, 0.18]], 0.2], [[['p_surf1', 0.27, 0.33], ['p_surf2', 0.2, 0.3], ['p_surf3', 0.21, 0.32]], 0.34]];
    var cans = [0xc8262b, 0x1f6fb5, 0xe59b1d, 0x2f8f45, 0x6b3b8f, 0xd9d3c4];
    function aisle(x, z0, z1, seedk) {
      var a = grp(aisleStock, x, (z0 + z1) / 2), L = z1 - z0, metal = M(0xbfc3c8, 0.35, 0.7);
      box(a, 0.08, 1.95, L, 0, 0.97, 0, metal); box(a, 0.96, 0.14, L, 0, 0.07, 0, M(0x6d7178, 0.5, 0.5));
      [-1, 1].forEach(function (s) {
        var f = grp(a, s * 0.05, 0, s * Math.PI / 2);
        [0.16, 0.62, 1.08, 1.54].forEach(function (y, k) {
          box(f, L, 0.025, 0.42, 0, y, 0.21, metal); box(f, L, 0.05, 0.015, 0, y - 0.01, 0.43, M([0xd12a2a, 0x2456b8, 0x2f9a36, 0xe8a11c][(k + seedk) % 4], 0.4));
          var kindIx = (k + seedk + (s > 0 ? 1 : 0)) % 4;
          if (kindIx === 1) { for (var q = -L / 2 + 0.1; q < L / 2 - 0.05; q += 0.135) for (var r = 0; r < 2; r++) { var h = 0.2 + ((k + seedk) % 3) * 0.04, o = cyl(f, 0.055, 0.055, h, q, y + h / 2 + 0.012, 0.34 - r * 0.13, M(cans[Math.floor((q + L) * 1.4 + k) % 6], 0.3, 0.4), 10); o.castShadow = false; } }
          else K.stock(f, MIX[kindIx][0], -L / 2 + 0.05, L / 2 - 0.05, y + 0.014, 0.36, 1, 0.09);
        });
      });
      K.contact(a, 2, L + 0.8); solid(x, (z0 + z1) / 2, 1.0, L);
    }
    aisle(-5, -1.2, 3.9, 0); aisle(0, -1.2, 4.05, 1); aisle(5, -1.2, 4.0, 2);
    K.bake(aisleStock);
    sign(scene, 'GONDOLA', 0, 3.5, 4.4, 3.2);
    zones.gondola = { p: [0, 9.4], y: 0 };

    /* Zaiqa Station: the branded island where shoppers fill their carts */
    var zx = -2.2, zz = -7.4;
    [-1.6, 0, 1.6].forEach(function (dx, n) { place(K.zaiqaUnit(1.55), zx + dx, zz + 0.3, 0, 'category'); place(K.zaiqaUnit(1.55), zx + dx, zz - 0.3, Math.PI, 'category'); });
    solid(zx, zz, 4.9, 1.2);
    var zs = K.textTex('ZAIQA STATION', '#8f1d16', '#ffd93a', 1024, 160);
    var zb = plane(scene, 4.2, 0.66, new T.MeshBasicMaterial({ map: zs, side: 2 }), zx, 3.25, zz);
    [-1.9, 1.9].forEach(function (d) { rod(scene, V(zx + d, 3.5, zz), V(zx + d, 4.8, zz), 0.008, M(0x555555)); });
    zones.category = { p: [zx - 0.4, -2.9], y: 0.02 };

    /* wall bays */
    var lw = K.zaiqaWall(7); place(lw, -12.7, -5, Math.PI / 2, 'category'); solid(-12.7, -5, 0.7, 7.8);
    var ps = K.postShelf(8); place(ps, -12.72, 5.2, Math.PI / 2, 'category'); solid(-12.7, 5.2, 0.7, 5.2);
    sign(scene, 'CATEGORY', -11.9, 3.55, -0.2, 3, Math.PI / 2);
    [-3.6, -1.8, 0, 1.8, 3.6].forEach(function (x) { place(K.zaiqaUnit(1.7), x - 2.4, -18.55, 0, 'catman'); });
    solid(-2.4, -18.55, 9, 0.7);
    sign(scene, 'CATMAN', -2.4, 3.35, -18.9, 3.4);
    zones.catman = { p: [-2.4, -13.4], y: 0 };

    /* bulk podium with service counter window */
    place(K.podium(), 8, -13.2, 0, 'podium', 2.6, 0.9);
    var frame = M(0x9aa0a8, 0.35, 0.8);
    for (var i = -2; i <= 2; i++) box(scene, 0.07, 3, 0.07, 8 + i * 0.95, 1.5, -15.2, frame);
    box(scene, 3.9, 0.09, 0.09, 8, 3, -15.2, frame); box(scene, 3.9, 1.05, 0.14, 8, 0.52, -15.2, M(0xc4141b, 0.5));
    plane(scene, 3.8, 1.95, M(0xbfe3e8, 0.02, 0.4, { transparent: true, opacity: 0.22, side: 2 }), 8, 2.03, -15.2);
    var mt = K.textTex('GUARANTEED FRESH MEAT', '#c4141b', '#ffffff', 1024, 128); plane(scene, 3.6, 0.45, new T.MeshBasicMaterial({ map: mt }), 8, 0.6, -15.12);
    var butcher = K.person({ shirt: 0x2456b8, pants: 0x22252b, skin: 3, beard: true }); butcher.g.position.set(8.6, 0, -16.2); scene.add(butcher.g);
    updaters.push(function (t) { butcher.arms[0].a.rotation.x = -0.9 + Math.sin(t * 3) * 0.25; butcher.arms[0].b.rotation.x = -0.6; });
    solid(8, -15.2, 4, 0.3);
    sign(scene, 'BULK PODIUM', 8, 3.55, -13.2, 3.2);
    zones.podium = { p: [8, -9.2], y: 0 };

    /* dairy chillers along the right wall */
    var ch = grp(scene, 12.55, -3, -Math.PI / 2);
    for (var u = -4; u <= 3; u++) {
      var bx = u * 1.35 + 0.67; box(ch, 1.32, 2.5, 0.06, bx, 1.25, -0.45, M(0xf1f3f5, 0.4)); box(ch, 0.06, 2.5, 0.75, bx - 0.66, 1.25, -0.1, M(0x3a3f46, 0.4, 0.7)); box(ch, 1.32, 0.3, 0.8, bx, 0.15, -0.1, M(0x3a3f46, 0.4, 0.7)); box(ch, 1.32, 0.22, 0.8, bx, 2.6, -0.1, M(0x3a3f46, 0.4, 0.7));
      [0.34, 0.9, 1.46, 2.0].forEach(function (y, k) { box(ch, 1.24, 0.02, 0.55, bx, y, -0.15, M(0xdfe3e8, 0.3, 0.6)); for (var q = 0; q < 9; q++) { var o = cyl(ch, 0.05, 0.055, 0.3, bx - 0.52 + q * 0.13, y + 0.16, 0.02, M([0xf7f7f2, 0xf2a137, 0x2f8f45, 0xd12a2a][(k + u + 8) % 4], 0.25), 10); o.castShadow = false; } });
      box(ch, 1.1, 0.04, 0.05, bx, 2.45, 0.12, M(0xffffff, 0.4, 0, { emissive: 0xdff2ff, emissiveIntensity: 1.2 }));
    }
    K.bake(ch); solid(12.55, -3, 0.9, 11);

    /* checkout counters with cashiers */
    [[6.2, 11.2], [9.6, 11.2]].forEach(function (a, n) {
      var c = grp(scene, a[0], a[1]);
      rbox(c, 0.9, 0.9, 2.6, 0, 0.45, 0, M(0x7f4a9e, 0.35, 0.2), 0.05); rbox(c, 0.96, 0.06, 2.7, 0, 0.93, 0, M(0xd7d9dd, 0.2, 0.7), 0.02); box(c, 0.62, 0.015, 1.5, 0, 0.965, 0.4, M(0x1b1c1f, 0.6));
      box(c, 0.05, 0.35, 0.05, -0.28, 1.13, -0.7, M(0x22252b)); rbox(c, 0.42, 0.28, 0.035, -0.28, 1.38, -0.7, M(0x101215, 0.15, 0.4), 0.01);
      box(c, 0.04, 1.3, 0.04, 0.35, 1.6, -1.2, M(0x9aa0a8, 0.3, 0.8)); sign(c, '0' + (n + 1), 0.35, 2.4, -1.2, 0.8, 0, '#f2a137', '#1a1220');
      K.carton(c, 'p_nbox', 0.14, 0.2, 0.1, 0.05, 0.97, 0.7); K.pack(c, 'p_reem', 0.2, 0.3, 0.09, -0.12, 0.97, 0.95);
      var p = K.person({ shirt: 0x5b2d7a, pants: 0x222222, female: n === 0, scarf: 0x2f3543, skin: n + 1 }); p.g.position.set(a[0] - 0.85, 0, a[1] - 0.4); p.g.rotation.y = Math.PI / 2; scene.add(p.g);
      updaters.push(function (t) { p.arms[1].a.rotation.x = -0.8 + Math.sin(t * 2.4 + n * 2) * 0.3; p.arms[1].b.rotation.x = -0.7; p.head.rotation.y = Math.sin(t * 0.7 + n) * 0.4; });
      solid(a[0] - 0.4, a[1], 1.9, 2.8);
    });

    /* shoppers (route points with a third value stop and pick a product) */
    var P0 = Math.PI;
    walker([[-3.9, -5.6, P0], [-6.4, -5.2], [-6.6, -9.8], [-3, -10.4], [1.8, -10], [1.8, -5.4], [-0.9, -5.7, P0]], { shirt: 0x2f6f8f, pants: 0x2b2b30, skin: 1, beard: true }, { cart: true });
    walker([[-2.3, -9.3, 0], [1.6, -9.6], [2.6, -5.2], [-0.4, -4.6], [-5.8, -4.8], [-6.0, -9.2], [-3.8, -9.2, 0]], { shirt: 0x9b2f55, pants: 0xe6e0d4, female: true, kameez: true, scarf: 0x5d1f38, skin: 2 }, { cart: true });
    walker([[-1.1, -5.6, P0], [2.6, -3], [2.6, 3], [2.3, 7], [-2.5, 7.4], [-2.6, -2.5], [-3, -5.6, P0]], { shirt: 0xe7e2d6, pants: 0xe7e2d6, kameez: true, skin: 0, beard: true }, { cart: true });
    walker([[-9.6, 3.6], [-11.2, -2.2, -Math.PI / 2], [-10.4, -8], [-11.2, -6.2, -Math.PI / 2], [-9.4, 0]], { shirt: 0x1f7a5c, pants: 0x1c2a3a, female: true, kameez: true, scarf: 0xd9a441, skin: 0 }, { cart: true });
    walker([[-7.3, -13], [-4.2, -17.4, P0], [0.6, -16.6], [-1, -17.4, P0], [2, -13]], { shirt: 0x354a7a, pants: 0x2a2a2a, skin: 3 }, { cart: true });
    walker([[10.6, 3], [10.8, -5.5, Math.PI / 2], [10.4, -8.5], [6.5, -8], [6.8, 3], [8.5, 6.5]], { shirt: 0xc96f2b, pants: 0x3a3a44, female: true, scarf: 0x2b4a6b, kameez: true, skin: 1 }, { cart: true });
    walker([[-9, 13.5], [-2.5, 8], [2.4, 8.2], [3, 13], [-2, 14]], { shirt: 0x6b6f76, pants: 0x1e1f24, skin: 2 }, {});

    portal(0, 16.6, Math.PI, 'KIOSK PARK  →', 'kiosks.html');
    portal(12.8, 8, -Math.PI / 2, 'WORKSHOP  →', 'workshop.html');
    bounds = [-12.3, 12.2, -18, 16.2]; start = { p: [0, 14], y: 0 };
  }

  /* ================= KIOSK PARK ================= */
  function sky() {
    var t = K.canvasTex(1024, 512, function (g) {
      var gr = g.createLinearGradient(0, 0, 0, 290); gr.addColorStop(0, '#3f86d6'); gr.addColorStop(0.7, '#9cc8ee'); gr.addColorStop(1, '#e9efe9'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
      for (var c = 0; c < 26; c++) { var cx = rnd() * 1024, cy = 60 + rnd() * 150; for (var i = 0; i < 26; i++) { var r = 8 + rnd() * 24, x = cx + (rnd() - 0.5) * 130, y = cy + (rnd() - 0.5) * 24, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(255,255,255,.32)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); } }
    });
    t.mapping = T.EquirectangularReflectionMapping; scene.background = t;
  }
  function buildKiosks() {
    sky(); scene.fog = new T.Fog(0xcfe0e8, 38, 95);
    lights(0.6, 2.0, V(12, 18, 10), 24); renderer.toneMappingExposure = 0.85;
    ground(120, 120, new T.MeshStandardMaterial({ map: K.noise('#4d7a2c', 0.22, 9000, 24, 24, 5), roughness: 1 }));
    function paving(w, d, x, z) { var o = ground(w, d, new T.MeshStandardMaterial({ map: tiles('#bdb4a5', '#857d70', [w / 1.4, d / 1.4]), roughness: 0.85 }), x, z); o.position.y = 0.015; box(scene, w + 0.3, 0.07, 0.16, x, 0.035, z - d / 2 - 0.07, M(0x9d968a, 0.9)); box(scene, w + 0.3, 0.07, 0.16, x, 0.035, z + d / 2 + 0.07, M(0x9d968a, 0.9)); }
    paving(19, 11, 0, -2.5); paving(3.4, 10, 0, 8);
    scene.add(K.grass([[-17, -9.8, -15, 13], [9.8, 17, -15, 13], [-9.8, 9.8, -16, -8.3], [-9.8, -1.9, 3.3, 13], [1.9, 9.8, 3.3, 13]], coarse ? 22 : 48));
    place(K.wallsKiosk(), -5.6, -4, 0.38, 'walls', 3.8, 3.2);
    var k2 = place(K.wallsKiosk(), 0.2, -6, 0, 'walls', 3.8, 2.8);
    var vendor = K.person({ shirt: 0xc4141b, pants: 0x222222, skin: 1 }); vendor.g.position.set(-0.7, 0.1, -0.15); k2.add(vendor.g);
    updaters.push(function (t) { vendor.arms[1].a.rotation.x = -0.9 + Math.sin(t * 1.7) * 0.3; vendor.arms[1].b.rotation.x = -0.7; vendor.head.rotation.y = Math.sin(t * 0.8) * 0.5; });
    place(K.cornettoKiosk(), 6.2, -3.6, -0.45, 'cornetto', 3.4, 3.4);
    /* flags that wave */
    [-2.4, 2.8].forEach(function (fx, n) {
      rod(scene, V(fx, 0, -4.2), V(fx, 3.3, -4.2), 0.028, M(0xb9bec6, 0.3, 0.8));
      var geo = new T.PlaneGeometry(1.1, 0.72, 18, 6), base = geo.attributes.position.array.slice();
      var f = new T.Mesh(geo, new T.MeshStandardMaterial({ map: K.tex('w_badge2'), side: 2, roughness: 0.7 })); f.position.set(fx + 0.57, 2.9, -4.2); f.castShadow = true; scene.add(f);
      updaters.push(function (t) { var a = geo.attributes.position; for (var i = 0; i < a.count; i++) { var u = (base[i * 3] + 0.55) / 1.1; a.setZ(i, Math.sin(u * 7 - t * 4 + n) * 0.09 * u); } a.needsUpdate = true; });
    });
    /* tables, with customers enjoying ice cream */
    var looks = [{ shirt: 0x2f6f8f, skin: 0, beard: true }, { shirt: 0xe2a53b, female: true, kameez: true, scarf: 0x7a2f4a, skin: 2 }, { shirt: 0x3f8f5a, skin: 1 }, { shirt: 0xb5495b, female: true, kameez: true, scarf: 0x333a55, skin: 0 }, { shirt: 0xf0ede4, pants: 0xf0ede4, kameez: true, skin: 3, beard: true }];
    var li = 0;
    function sitter(tx, tz, ry, side, dx, kindI) {
      var p = K.person(looks[li % 5]), g = p.g, o = li++;
      var c = Math.cos(ry), s = Math.sin(ry), lz = side * 0.72;
      g.position.set(tx + dx * c + lz * s, 0, tz - dx * s + lz * c); g.rotation.y = ry + (side > 0 ? Math.PI : 0); p.sit(); scene.add(g);
      var ice = K.iceCream(kindI); p.arms[1].end.add(ice); ice.position.set(0, -0.04, 0.02);
      updaters.push(function (t) {
        var c2 = (t * 0.55 + o * 0.83) % 3, lift = c2 < 1 ? Math.sin(c2 * Math.PI) : 0;
        p.arms[1].a.rotation.x = -0.45 - lift * 0.62; p.arms[1].b.rotation.x = -0.95 - lift * 1.25; p.arms[1].a.rotation.z = 0.09 - lift * 0.3;
        ice.rotation.x = 1.35 + lift * 1.0; p.head.rotation.x = lift * 0.18; p.head.rotation.y = lift > 0.1 ? 0 : Math.sin(t * 0.5 + o * 2) * 0.55;
      });
    }
    [[-6.2, 1.3, 0.25], [4.9, 1.2, -0.3], [8.0, 0.4, -0.5]].forEach(function (a, n) {
      place(K.tableSet(), a[0], a[1], a[2], null, 1.4, 2.0);
      sitter(a[0], a[1], a[2], 1, -0.15, n % 2); if (n < 2) sitter(a[0], a[1], a[2], -1, 0.18, (n + 1) % 2);
    });
    walker([[-1.2, 11], [-1, 1.5], [0, -3.9], [0.8, 1.5], [1.1, 11]], { shirt: 0x394b8f, pants: 0x2b2b2b, skin: 2 }, {});
    var lush = [[-11.5, -9, 1.15], [-7.2, -11.5, 0.95], [-2.6, -12.5, 1.25], [4, -12, 1.05], [10, -10, 1.2], [12.5, -2, 1.0], [-12.5, -0.5, 1.1], [-10.5, 8, 0.95], [11.2, 8.5, 1.1]];
    var protos = [K.tree(1), K.tree(1.05), K.tree(0.95)];
    lush.forEach(function (a, n) { var t = protos[n % 3].clone(); t.scale.setScalar(a[2]); place(t, a[0], a[1], n * 1.9, null, 0.6, 0.6); });
    for (var f = 0; f < 34; f++) { var t2 = protos[f % 3].clone(), an = f / 34 * Math.PI * 2; t2.scale.setScalar(1.1 + rnd() * 0.5); t2.position.set(Math.cos(an) * (25 + rnd() * 9), 0, Math.sin(an) * (25 + rnd() * 9)); t2.rotation.y = rnd() * 6; t2.traverse(function (o) { o.castShadow = false; }); scene.add(t2); }
    for (var b = 0; b < 300; b++) { var bx = -16 + rnd() * 32, bz = -15.5 + rnd() * 1.6; var bl = K.ball(scene, 0.25 + rnd() * 0.3, bx, 0.2, bz, M([0x3d6b28, 0x4f7f30, 0x2f5a22][b % 3], 0.95), 7); bl.scale.y = 0.75; bl.castShadow = false; }
    sign(scene, "WALL'S KIOSKS", -2.6, 4.2, -5, 4, 0); sign(scene, 'CORNETTO KIOSK', 6.2, 4.35, -3.6, 3.2, -0.45);
    zones.walls = { p: [-2.4, 3.2], y: 0.1 };
    zones.cornetto = { p: [2.8, 2.6], y: -0.5 };
    portal(-7.5, 9, 0.8, '←  SUPERMARKET', 'store.html');
    portal(7.5, 9, -0.8, 'WORKSHOP  →', 'workshop.html');
    bounds = [-15, 15, -14, 13]; start = { p: [0, 10], y: 0 };
  }

  /* ================= WORKSHOP ================= */
  function buildWorkshop() {
    scene.background = new T.Color(0x8f9096);
    lights(0.55, 1.5, V(-8, 15, 9), 20);
    ground(28, 32, new T.MeshStandardMaterial({ map: K.noise('#8d8980', 0.14, 14000, 5, 6, 6), roughness: 0.55, metalness: 0.1 }));
    /* corrugated walls, windows, steel trusses */
    var sheet = M(0xb9bec4, 0.45, 0.55), brick = M(0xcfcabf, 0.95), steel = M(0x3d4149, 0.45, 0.7), shed = grp(scene);
    function corrugated(x, z, ry, L) {
      var w = grp(shed, x, z, ry); box(w, L, 2.2, 0.2, 0, 1.1, -0.1, brick);
      box(w, L, 3.6, 0.05, 0, 4.0, -0.08, sheet);
      for (var q = -L / 2 + 0.2; q < L / 2; q += 0.32) { var c = cyl(w, 0.07, 0.07, 3.6, q, 4.0, -0.07, sheet, 8); c.castShadow = false; }
      for (var n = -L / 2 + 3; n < L / 2 - 2; n += 5) { plane(w, 2.2, 0.9, new T.MeshBasicMaterial({ color: 0xdcefff, toneMapped: false }), n, 4.4, 0.03); for (var m = -1.1; m <= 1.11; m += 0.55) box(w, 0.05, 0.96, 0.05, n + m, 4.4, 0.05, steel); box(w, 2.3, 0.05, 0.05, n, 4.4, 0.05, steel); }
    }
    corrugated(0, -15, 0, 28); corrugated(-14, 0, Math.PI / 2, 30); corrugated(14, 0, -Math.PI / 2, 30); corrugated(0, 15, Math.PI, 28);
    for (var z = -12; z <= 12; z += 6) {
      box(shed, 28, 0.14, 0.14, 0, 5.6, z, steel); box(shed, 28, 0.14, 0.14, 0, 6.3, z, steel);
      for (var x = -14; x < 14; x += 1.4) rod(shed, V(x, 5.6, z), V(x + 0.7, 6.3, z), 0.035, steel);
      for (var x2 = -13.3; x2 < 14; x2 += 1.4) rod(shed, V(x2, 6.3, z), V(x2 + 0.7, 5.6, z), 0.035, steel);
      [-7, 0, 7].forEach(function (x) { rod(shed, V(x, 5.6, z), V(x, 5.0, z), 0.012, steel); K.cyl(shed, 0.12, 0.34, 0.26, x, 4.9, z, steel, 18); K.cyl(shed, 0.24, 0.24, 0.02, x, 4.76, z, M(0xffffff, 0.4, 0, { emissive: 0xfff4d8, emissiveIntensity: 2 }), 18); });
    }
    [-13.7, 13.7].forEach(function (x) { for (var z = -12; z <= 12; z += 6) box(shed, 0.3, 6.4, 0.3, x, 3.2, z, steel); });
    K.bake(shed);
    function lane(x, z, w, d) { var o = new T.Mesh(new T.PlaneGeometry(w, d), M(0xf2c318, 0.6)); o.rotation.x = -Math.PI / 2; o.position.set(x, 0.008, z); o.receiveShadow = true; scene.add(o); }
    lane(0, -5.6, 26, 0.12); lane(0, 0.2, 26, 0.12);

    /* the line: wash tunnel -> spray booth -> curing oven */
    var booth = K.booth(); place(booth.g, -0.6, -9.3, 0, 'powder'); solid(-0.6, -9.3, 4.8, 2.9); solid(2.7, -9.8, 1.5, 1.4);
    updaters.push(function (t) { booth.update(t); });
    function tunnel(x, label, col, glow) {
      var g = grp(scene, x, -9.3), m = M(col, 0.35, 0.6);
      [-1, 1].forEach(function (s) { box(g, 4, 3.0, 0.12, 0, 1.5, s * 1.1, m); for (var q = -1.8; q <= 1.8; q += 0.6) box(g, 0.05, 2.9, 0.03, q, 1.5, s * 1.17, M(0x6f767f, 0.4, 0.8)); });
      box(g, 4, 0.16, 2.3, 0, 3.05, 0, m); [-1.4, 1.4].forEach(function (q) { cyl(g, 0.22, 0.22, 2, q, 4.1, 0, M(0xb9c0c8, 0.3, 0.85), 18); });
      [-2, 2].forEach(function (e) { for (var s = -0.98; s <= 0.99; s += 0.2) box(g, 0.02, 2.4, 0.17, e, 1.75, s, M(glow ? 0xffb066 : 0xbfe4f0, 0.1, 0.2, { transparent: true, opacity: 0.4 })); });
      var hot = new T.MeshBasicMaterial({ color: glow || 0x9fdcff, toneMapped: false }); box(g, 3.6, 0.05, 0.05, 0, 0.18, 0.9, hot); box(g, 3.6, 0.05, 0.05, 0, 0.18, -0.9, hot);
      plane(g, 1.0, 0.55, new T.MeshBasicMaterial({ color: glow || 0x6fc4ee, toneMapped: false, transparent: true, opacity: 0.75 }), 0.9, 1.7, 1.165);
      sign(g, label, 0, 2.6, 1.19, 2.8, 0, '#1d2730', '#ffffff');
      solid(x, -9.3, 4.1, 2.4); tag(g, 'powder');
    }
    tunnel(-7.4, 'PRE-TREATMENT WASH', 0x8a929c, null);
    tunnel(7.4, 'CURING OVEN  200°C', 0x5d626b, 0xff7a1f);
    /* overhead conveyor loop with hanging parts */
    var path = new T.CatmullRomCurve3([V(-11.5, 3.5, -9.3), V(-7, 3.5, -9.3), V(0, 3.5, -9.85), V(7, 3.5, -9.3), V(11.5, 3.5, -9.3), V(12.2, 3.5, -11.4), V(11, 3.5, -13.2), V(0, 3.5, -13.2), V(-11, 3.5, -13.2), V(-12.2, 3.5, -11.4)], true);
    K.mesh(scene, new T.TubeGeometry(path, 200, 0.06, 8, true), steel);
    for (var s = 0; s < 14; s++) { var pt = path.getPointAt(s / 14); rod(scene, V(pt.x, 3.5, pt.z), V(pt.x, 5.6, pt.z), 0.015, steel); }
    var colors = [0x8d9298, 0x8d9298, 0xc4141b, 0x0f9a57, 0xe8641c], parts = [], protos = colors.map(function (c) {
      var g = new T.Group(), m = M(c, 0.35, c === 0x8d9298 ? 0.75 : 0.3);
      rod(g, V(0, 0, 0), V(0, -0.4, 0), 0.008, steel); rod(g, V(-0.33, -0.4, 0), V(0.33, -0.4, 0), 0.018, m);
      [-0.33, 0.33].forEach(function (x) { rod(g, V(x, -0.4, 0), V(x, -1.55, 0), 0.018, m); });
      [-0.75, -1.15, -1.55].forEach(function (y) { rod(g, V(-0.33, y, 0), V(0.33, y, 0), 0.014, m); });
      for (var x = -0.22; x < 0.3; x += 0.11) rod(g, V(x, -0.4, 0), V(x, -1.55, 0), 0.005, m);
      return K.bake(g);
    });
    for (var n = 0; n < 30; n++) { var u = n / 30; var o = protos[u < 0.3 ? 0 : 2 + (n % 3)].clone(); o.userData.u = u; scene.add(o); parts.push(o); }
    updaters.push(function (t) { parts.forEach(function (o, n) { var u = (o.userData.u + t * 0.008) % 1, a = path.getPointAt(u), tn = path.getTangentAt(u); o.position.copy(a); o.rotation.y = Math.atan2(-tn.z, tn.x); o.visible = !(a.z > -10.2 && Math.abs(a.x + 0.6) < 2.7); }); });
    sign(scene, 'POWDER COATING PLANT', 0, 5.0, -8.2, 5.6, 0, '#7f4a9e');
    var w1 = K.painter(); w1.g.position.set(4.6, 0, -7.4); w1.g.rotation.y = 2.8; scene.add(w1.g); updaters.push(function (t) { w1.head.rotation.y = Math.sin(t) * 0.4; });
    walker([[-11, -6.6], [-5, -6.4], [-3.6, -7.3, Math.PI], [-9, -7]], { shirt: 0x2b4a6b, pants: 0x222831, skin: 3 }, {});
    walker([[10, -5], [11.5, 6], [2, -4.6], [-10, -4.4], [-2, -4.8]], { shirt: 0xe8a11c, pants: 0x2b2b30, skin: 1, beard: true }, {});
    zones.powder = { p: [0.6, -3.0], y: 0.16 };

    /* finished stands, lined up in rows */
    var rows = grp(scene);
    function row(make, x0, z, count, step, ry, w, d) {
      var proto = make();
      for (var i = 0; i < count; i++) { var c = i ? proto.clone() : proto; place(c, x0 + i * step, z, ry, 'stands', w, d, rows); }
    }
    row(K.standWalls, -11.6, 2.4, 5, 2.3, 0.35, 1.5, 1.3); row(K.standWalls, -11.6, 5.4, 5, 2.3, 0.35, 1.5, 1.3);
    row(K.standGreen, 2.2, 2.2, 9, 1.15, -0.25, 0.8, 0.8); row(K.standGreen, 2.2, 4.2, 9, 1.15, -0.25, 0.8, 0.8);
    row(K.standLifebuoy, 2.4, 6.6, 6, 1.8, -0.2, 1.3, 0.7);
    sign(scene, 'IRON STANDS', 0, 4.0, 2.4, 3.8);
    zones.stands = { p: [-0.5, 10.6], y: 0 };
    portal(-8, 14.4, Math.PI, 'SUPERMARKET  →', 'store.html');
    portal(8, 14.4, Math.PI, 'KIOSK PARK  →', 'kiosks.html');
    bounds = [-13.2, 13.2, -14.2, 14]; start = { p: [0, 11.5], y: 0 };
  }

  /* ---------- visitor ---------- */
  var pos = V(0, 0, 0), yaw = 0, pitch = -0.05, third = false, fly = null, walkT = 0, keys = {}, stick = { x: 0, y: 0 }, active = false;
  ({ store: buildStore, kiosks: buildKiosks, workshop: buildWorkshop })[kind]();
  pos.set(start.p[0], 0, start.p[1]); yaw = start.y;
  var me = K.person({ shirt: 0x7f4a9e, pants: 0x2f3543 }); me.g.visible = false; scene.add(me.g);
  function free(x, z) {
    if (x < bounds[0] || x > bounds[1] || z < bounds[2] || z > bounds[3]) return false;
    return !solids.some(function (s) { return x > s[0] && x < s[1] && z > s[2] && z < s[3]; });
  }
  function goTo(id, instant) {
    var z = zones[id]; if (!z) return;
    close();
    var to = V(z.p[0], 0, z.p[1]);
    if (instant) { pos.copy(to); yaw = z.y; pitch = -0.05; return; }
    var dy = z.y - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    fly = { t: 0, a: pos.clone(), b: to, ya: yaw, dy: dy };
  }

  /* ---------- UI ---------- */
  var info = window.PROJECTS || {}, panel = document.getElementById('panel'), near = document.getElementById('near');
  function open(id) {
    var d = info[id]; if (!d || !panel) return;
    panel.querySelector('h2').textContent = d.title;
    panel.querySelector('p').textContent = d.text;
    panel.querySelector('.ph').innerHTML = d.photos.map(function (p) { return '<img src="' + p + '.jpg" alt="' + d.title + '" data-zoom>'; }).join('');
    panel.hidden = false;
  }
  function close() { if (panel) panel.hidden = true; }
  panel.querySelector('button').onclick = close;
  near.onclick = function () { open(near.dataset.id); };
  var view = document.getElementById('viewBtn');
  view.onclick = function () { third = !third; view.textContent = third ? 'View: Third person' : 'View: First person'; };
  document.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { goTo(b.dataset.go); }; });
  addEventListener('hashchange', function () { var h = location.hash.slice(1); if (zones[h]) { goTo(h); scrollTo(0, 0); } });

  var el = renderer.domElement, drag = null, ray = new T.Raycaster();
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', function (e) { if (drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.d += Math.abs(dx) + Math.abs(dy);
    yaw += dx * 0.0045; pitch = Math.max(-0.6, Math.min(0.6, pitch + dy * 0.003)); fly = null;
  });
  el.addEventListener('pointercancel', function () { drag = null; });
  el.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.d < 8) {
      var r = el.getBoundingClientRect();
      ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, cam);
      var hit = ray.intersectObjects(clickable, false)[0];
      if (hit) {
        var u = hit.object.userData;
        if (u.door) { u.door.go = true; setTimeout(function () { location.href = u.door.href; }, 1100); }
        else if (u.zone) open(u.zone);
      }
    }
    drag = null;
  });
  var MAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
  addEventListener('keydown', function (e) { if (e.code === 'Escape') close(); if (MAP[e.code] && scrollY < innerHeight * 0.4) { keys[MAP[e.code]] = 1; e.preventDefault(); } });
  addEventListener('keyup', function (e) { if (MAP[e.code]) keys[MAP[e.code]] = 0; });
  addEventListener('blur', function () { keys = {}; stick.x = stick.y = 0; });

  /* one-thumb joystick */
  var joy = document.getElementById('joy');
  if (joy) {
    var knob = joy.firstElementChild, jid = null;
    var move = function (e) {
      var r = joy.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / (R * 0.7), y = (e.clientY - r.top - R) / (R * 0.7), l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      stick.x = Math.abs(x) < 0.12 ? 0 : x; stick.y = Math.abs(y) < 0.12 ? 0 : y;
      knob.style.transform = 'translate(' + x * R * 0.55 + 'px,' + y * R * 0.55 + 'px)';
    };
    var end = function (e) { if (e.pointerId !== jid) return; jid = null; stick.x = stick.y = 0; knob.style.transform = ''; };
    joy.addEventListener('pointerdown', function (e) { e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(jid); fly = null; move(e); });
    joy.addEventListener('pointermove', function (e) { if (e.pointerId === jid) move(e); });
    joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  }

  function size() {
    var w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = w < h ? 80 : 64; cam.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();
  new IntersectionObserver(function (e) { active = e[0].isIntersecting; }).observe(stage);
  if (zones[location.hash.slice(1)]) goTo(location.hash.slice(1), true);

  var clock = new T.Clock(), time = 0, frames = 0;
  function tick() {
    requestAnimationFrame(tick);
    var dt = Math.min(clock.getDelta(), 0.05); time += dt; K.wind.value = time;
    if (!active) return;
    var moving = false;
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.8);
      var e = fly.t * fly.t * (3 - 2 * fly.t);
      pos.lerpVectors(fly.a, fly.b, e); yaw = fly.ya + fly.dy * e; pitch *= 0.9; moving = true;
      if (fly.t === 1) fly = null;
    }
    yaw += ((keys.tl ? 1 : 0) - (keys.tr ? 1 : 0)) * dt * 1.8 - stick.x * Math.abs(stick.x) * dt * 1.9;
    var f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) - stick.y, s = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + stick.x * 0.35;
    if (Math.abs(f) > 0.05 || Math.abs(s) > 0.05) {
      fly = null; moving = true;
      var sp = 3.4 * dt, dx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp;
      if (free(pos.x + dx, pos.z)) pos.x += dx;
      if (free(pos.x, pos.z + dz)) pos.z += dz;
    }
    if (moving) walkT += dt * 8;
    updaters.forEach(function (u) { u(time, dt); });
    me.g.position.set(pos.x, 0, pos.z); me.g.rotation.y = yaw + Math.PI; me.g.visible = third; me.walk(walkT, moving ? 1 : 0);
    cam.rotation.set(pitch - (third ? 0.14 : 0), yaw, 0);
    if (third) cam.position.set(pos.x + Math.sin(yaw) * 2.9 + Math.cos(yaw) * 0.45, 2.45, pos.z + Math.cos(yaw) * 2.9 - Math.sin(yaw) * 0.45);
    else cam.position.set(pos.x, 1.66 + (moving ? Math.abs(Math.sin(walkT)) * 0.025 : 0), pos.z);
    var best = null, bd = 5;
    for (var id in zones) { var z = zones[id], d = Math.hypot(pos.x - z.p[0] + Math.sin(z.y) * 2.5, pos.z - z.p[1] + Math.cos(z.y) * 2.5); if (d < bd) { bd = d; best = id; } }
    near.hidden = !best || !panel.hidden;
    if (best && near.dataset.id !== best) { near.dataset.id = best; near.textContent = 'View ' + info[best].title + ' photos'; }
    /* shadows are static: draw them for the first frames only (after textures load) */
    if (frames < 40) renderer.shadowMap.needsUpdate = true; frames++;
    renderer.render(scene, cam);
  }
  window.__world = { goTo: goTo, open: open, renderer: renderer };
  tick();
})();
