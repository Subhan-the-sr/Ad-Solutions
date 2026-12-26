/* Ad Solution 3D worlds: store | kiosks | workshop. Photos are used as-is on the model faces. */
(function () {
  var stage = document.getElementById('stage');
  if (!stage) return;
  var kind = stage.dataset.world, hero = stage.dataset.hero === '1';
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { stage.classList.add('nogl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  stage.prepend(renderer.domElement);

  var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(68, 1, 0.1, 200);
  cam.rotation.order = 'YXZ';
  var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };
  var loader = new THREE.TextureLoader(), cache = {};
  function tex(k) {
    if (!cache[k]) { cache[k] = loader.load(window.TEX[k]); cache[k].anisotropy = 8; }
    return cache[k];
  }
  var mats = {};
  function mat(c) { return mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c })); }
  function photo(k) { return new THREE.MeshBasicMaterial({ map: tex(k) }); }
  var solids = [], clickable = [];
  function add(o, p) { (p || scene).add(o); return o; }
  function box(w, h, d, x, y, z, c, p) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? mat(c) : c);
    m.position.set(x, y, z); return add(m, p);
  }
  function plane(w, h, m, x, y, z, ry, p) {
    var o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(x, y, z); o.rotation.y = ry || 0; return add(o, p);
  }
  function rod(a, b, r, c, p) {
    var d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), mat(c));
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return add(m, p);
  }
  function solid(x, z, w, d) { solids.push([x - w / 2 - 0.35, x + w / 2 + 0.35, z - d / 2 - 0.35, z + d / 2 + 0.35]); }
  function textTex(text, bg, fg, w, h) {
    var c = document.createElement('canvas'); c.width = w || 1024; c.height = h || 192;
    var g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    var s = c.height * 0.5;
    do { g.font = '700 ' + s + 'px Poppins, Arial, sans-serif'; s -= 4; } while (g.measureText(text).width > c.width * 0.9);
    g.fillText(text, c.width / 2, c.height / 2);
    var t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  }
  function sign(text, x, y, z, w, ry, bg, p) {
    var m = new THREE.MeshBasicMaterial({ map: textTex(text, bg || '#7f4a9e', '#fff'), side: THREE.DoubleSide });
    return plane(w, w * 0.1875, m, x, y, z, ry, p);
  }
  function tag(group, id) { group.traverse(function (o) { if (o.isMesh) { o.userData.zone = id; clickable.push(o); } }); }
  function group(x, z, ry) { var g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0; return add(g); }

  /* A unit whose front/side faces carry the real project photographs */
  function unit(x, z, ry, w, h, d, front, side, body) {
    var g = group(x, z, ry), b = mat(body);
    var f = photo(front), s = side ? photo(side) : b;
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [s, s, b, b, f, side ? f : b]);
    m.position.y = h / 2 + 0.04; g.add(m);
    box(w + 0.06, 0.08, d + 0.06, 0, 0.04, 0, body, g);
    box(w + 0.06, 0.05, d + 0.06, 0, h + 0.06, 0, body, g);
    return g;
  }

  /* ---------- lights ---------- */
  add(new THREE.HemisphereLight(0xffffff, 0x8d8894, 0.92));
  var sun = add(new THREE.DirectionalLight(0xffffff, 0.28)); sun.position.set(6, 12, 8);

  var zones = {}, bounds, start;
  function floor(w, d, c1, c2, x, z, step) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var g = cv.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = c2; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128);
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / step, d / step);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t }));
    m.rotation.x = -Math.PI / 2; m.position.set(x || 0, 0, z || 0); add(m);
  }
  function portal(x, z, ry, label, href) {
    var g = group(x, z, ry);
    box(0.14, 2.8, 0.2, -1.2, 1.4, 0, 0x7f4a9e, g); box(0.14, 2.8, 0.2, 1.2, 1.4, 0, 0x7f4a9e, g);
    box(2.54, 0.14, 0.2, 0, 2.8, 0, 0x7f4a9e, g);
    plane(2.26, 2.66, new THREE.MeshBasicMaterial({ color: 0xf2a137, transparent: true, opacity: 0.22, side: 2 }), 0, 1.37, 0, 0, g);
    sign(label + '  →', 0, 3.2, 0.02, 3, 0, '#f2a137', g);
    g.traverse(function (o) { if (o.isMesh) { o.userData.href = href; clickable.push(o); } });
  }

  /* ================= SUPERMARKET ================= */
  function buildStore() {
    scene.background = new THREE.Color(0xeceaee);
    floor(24, 32, '#dedbe0', '#c3bfc8', 0, -1, 1);
    var wall = mat(0xf4f3f5);
    box(24, 4.6, 0.3, 0, 2.3, -17.15, wall);
    box(0.3, 4.6, 32.4, -12.15, 2.3, -1, wall); box(0.3, 4.6, 32.4, 12.15, 2.3, -1, wall);
    box(9, 4.6, 0.3, -7.5, 2.3, 15.15, wall); box(9, 4.6, 0.3, 7.5, 2.3, 15.15, wall);
    box(6, 1.2, 0.3, 0, 4, 15.15, 0x7f4a9e);
    sign('AD SOLUTION  ·  A HOUSE OF CREATION', 0, 4, 14.98, 5.8, Math.PI);
    var lamp = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (var x = -9; x <= 9; x += 4.5) for (var z = -14; z <= 12; z += 4) box(1.6, 0.05, 0.35, x, 4.55, z, lamp);

    /* neutral (white) aisle stock so that our projects stand out in colour */
    var stock = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.28, 0.24), mat(0xffffff), 900), n = 0, q = new THREE.Object3D();
    function aisle(x, z, len) {
      box(0.1, 1.9, len, x, 0.95, z, 0xcfccd3);
      [0.12, 0.66, 1.2, 1.74].forEach(function (y) {
        box(0.82, 0.05, len, x, y, z, 0xbfbbc4);
        for (var k = -len / 2 + 0.2; k < len / 2 - 0.1; k += 0.3) [-0.24, 0.24].forEach(function (s) {
          if (n < 900 && y < 1.7) { q.position.set(x + s, y + 0.17, z + k); q.updateMatrix(); stock.setMatrixAt(n++, q.matrix); }
        });
      });
      solid(x, z, 0.85, len);
    }

    /* Gondolas: end caps facing the entrance */
    var G = [[-4.6, 'vas', 1.25, 0xf1f0ee], [0, 'surf', 1.0, 0xd9692b], [4.6, 'knorr', 1.3, 0x174d2c]];
    var gg = G.map(function (a) {
      var u = unit(a[0], 4, 0, a[2], 2.35, 0.85, a[1] + '_f', a[1] + '_s', a[3]);
      solid(a[0], 4, a[2], 0.85); aisle(a[0], 1.55, 4); tag(u, 'gondola'); return u;
    });
    stock.count = n; add(stock);
    sign('GONDOLA', 0, 3.45, 4, 3.4);
    zones.gondola = { p: [0, 9.2], y: 0 };

    /* Category: Zaiqa Station wall + post-makeover wall + free standing units */
    var w1 = group(-11.9, -4, Math.PI / 2);
    plane(4.6, 3.15, photo('wall1'), -1.2, 1.6, 0.06, 0, w1);
    plane(2.3, 3.15, photo('wall2'), 2.28, 1.6, 0.06, 0, w1);
    box(7.1, 0.1, 0.5, 0, 3.24, 0, 0x2c7a34, w1);
    tag(w1, 'category');
    var w2 = group(-11.9, 4.6, Math.PI / 2);
    plane(3.0, 3.1, photo('cpost'), 0, 1.6, 0.06, 0, w2); box(3.1, 0.1, 0.4, 0, 3.2, 0, 0xffffff, w2); tag(w2, 'category');
    [[-8.6, -6.6, 'ck'], [-7.0, -6.6, 'cz']].forEach(function (a) {
      var u = unit(a[0], a[1], 0.0, 1.15, 2.55, 0.7, a[2], null, 0x3d9b38); solid(a[0], a[1], 1.15, 0.7); tag(u, 'category');
    });
    sign('CATEGORY', -9.4, 3.65, -3, 3.4, Math.PI / 2);
    zones.category = { p: [-6.4, -2.2], y: 0.95 };

    /* Catman bays on the back wall */
    var c = group(0, -16.6);
    var a1 = plane(2.6, 3.2, photo('cat1'), -1.4, 1.65, 0.12, 0, c);
    var a2 = plane(2.9, 3.2, photo('cat2'), 1.45, 1.65, 0.12, 0, c);
    box(5.9, 0.14, 0.5, 0.02, 3.32, 0, 0x14100e, c); box(0.12, 3.3, 0.5, -2.82, 1.65, 0, 0x14100e, c); box(0.12, 3.3, 0.5, 2.98, 1.65, 0, 0x14100e, c);
    solid(0, -16.6, 6, 0.6); tag(c, 'catman');
    sign('CATMAN', 0, 3.85, -16.6, 3.4);
    zones.catman = { p: [0, -11.8], y: 0 };

    /* Bulk podium in front of a service window */
    var pg = group(7.6, -11);
    var orange = mat(0xe2621d), pm = new THREE.MeshBasicMaterial({ map: tex('pod') });
    var pod = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.25, 0.8), [orange, orange, orange, orange, pm, orange]);
    pod.position.set(0, 0.76, 0); pg.add(pod);
    [-1.25, 1.25].forEach(function (x) { [-0.3, 0.3].forEach(function (z) { rod(V(x, 0, z), V(x, 0.15, z), 0.04, 0xb84d12, pg); }); });
    for (var i = -2; i <= 2; i++) box(0.06, 2.2, 0.06, i * 0.8, 2.2, -0.75, 0x9a97a0, pg);
    box(3.3, 0.08, 0.08, 0, 3.3, -0.75, 0x9a97a0, pg);
    plane(3.2, 1.9, new THREE.MeshBasicMaterial({ color: 0xbfe3e8, transparent: true, opacity: 0.3 }), 0, 2.3, -0.76, 0, pg);
    solid(7.6, -11.2, 3.2, 1.2); tag(pg, 'podium');
    sign('BULK PODIUM', 7.6, 3.6, -11, 3.4);
    zones.podium = { p: [7.6, -6.8], y: 0 };

    portal(0, 14.6, Math.PI, 'KIOSK PARK', 'kiosks.html');
    portal(11.6, 3, -Math.PI / 2, 'WORKSHOP', 'workshop.html');
    bounds = [-11.4, 11.4, -16, 14]; start = { p: [0, 12.5], y: 0 };
  }

  /* ================= KIOSK PARK (outside) ================= */
  function tree(x, z, s) {
    rod(V(x, 0, z), V(x, 2.2 * s, z), 0.14 * s, 0x6e5138);
    var m = mat(0x4f7d45);
    [[0, 2.9, 0, 1.2], [0.7, 2.5, 0.3, 0.8], [-0.7, 2.6, -0.2, 0.9]].forEach(function (a) {
      var o = new THREE.Mesh(new THREE.IcosahedronGeometry(a[3] * s, 1), m); o.position.set(x + a[0] * s, a[1] * s, z + a[2] * s); add(o);
    });
    solid(x, z, 0.3, 0.3);
  }
  function walls(x, z, ry, flags) {
    var g = group(x, z, ry), red = mat(0xd8121b);
    var f = photo('walls_f'), s = photo('walls_s');
    var m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.5, 2.2), [s, s, red, red, f, f]); m.position.y = 1.3; g.add(m);
    box(4.0, 0.12, 2.9, 0, 2.62, 0, 0xd8121b, g); box(4.02, 0.05, 2.92, 0, 2.55, 0, 0xffffff, g);
    box(3.3, 0.07, 0.28, 0, 1.0, 1.2, 0xe8e4e4, g); box(3.3, 0.07, 0.28, 0, 1.0, -1.2, 0xe8e4e4, g);
    if (flags) [-2.3, 2.3].forEach(function (fx) {
      rod(V(fx, 0, 1.3), V(fx, 2.9, 1.3), 0.03, 0x999999, g);
      var t = new THREE.MeshBasicMaterial({ map: textTex("WALL'S", '#d8121b', '#ffffff', 384, 256), side: 2 });
      plane(0.85, 0.57, t, fx + (fx > 0 ? 0.43 : -0.43), 2.55, 1.3, 0, g);
    });
    solid(x, z, 3.4, 2.6); tag(g, 'walls');
  }
  function buildKiosks() {
    scene.background = new THREE.Color(0xcfe4f2); scene.fog = new THREE.Fog(0xcfe4f2, 30, 75);
    floor(70, 70, '#c9c3bb', '#aaa39a', 0, 0, 0.9);
    walls(-5.5, -3, 0.35, false); walls(0.4, -7.5, 0, true);
    var g = group(6.4, -2.6, -0.45), blue = mat(0x1273d6);
    var f = photo('corn_f'), s = photo('corn_s');
    var m = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.7, 2.5), [s, s, blue, blue, f, f]); m.position.y = 1.35; g.add(m);
    box(3.1, 0.5, 3.1, 0, 2.95, 0, 0x1b9be0, g);
    [[0, 1.57, 0], [1.57, 0, Math.PI / 2], [-1.57, 0, -Math.PI / 2], [0, -1.57, Math.PI]].forEach(function (a) { sign('Cornetto', a[0], 3.0, a[1], 2.2, a[2], '#1b9be0', g); });
    var cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 24), mat(0x2a9be8)); cone.rotation.x = Math.PI; cone.position.set(-1.8, 1.6, 1.4); g.add(cone);
    var scoop = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), mat(0x5a2f1c)); scoop.position.set(-1.8, 2.9, 1.4); g.add(scoop);
    rod(V(-1.8, 0, 1.4), V(-1.8, 0.5, 1.4), 0.04, 0x222222, g);
    solid(6.4, -2.6, 3.2, 3.2); solid(4.8, -1.4, 0.8, 0.8); tag(g, 'cornetto');
    [[5.4, 3], [8.6, 2.2]].forEach(function (a) {
      var t = group(a[0], a[1]);
      box(0.9, 0.06, 0.7, 0, 0.75, 0, 0xd8332b, t); rod(V(0, 0, 0), V(0, 0.75, 0), 0.05, 0xd8332b, t);
      [-0.75, 0.75].forEach(function (z) { box(1.1, 0.08, 0.34, 0, 0.45, z, 0xf2c318, t); box(1.1, 0.4, 0.06, 0, 0.75, z * 1.22, 0xf2c318, t); rod(V(0, 0, z), V(0, 0.45, z), 0.05, 0xd8332b, t); });
      solid(a[0], a[1], 1.2, 1.9);
    });
    [[-11, -9, 1.2], [-8, -12, 1], [-3, -13, 1.3], [5, -12, 1.1], [11, -9, 1.2], [13, 0, 1], [-13, 0, 1.1], [-12, 7, 1], [12, 8, 1.1]].forEach(function (a) { tree(a[0], a[1], a[2]); });
    box(30, 0.8, 0.4, 0, 0.4, -15, 0xb9b2a8);
    sign("WALL'S KIOSKS", -2.6, 4.4, -6.5, 4, 0); sign('CORNETTO KIOSK', 6.4, 4.4, -2.6, 3.4, -0.45);
    zones.walls = { p: [-2.6, 3.2], y: 0.12 };
    zones.cornetto = { p: [3.4, 4], y: -0.42 };
    portal(-9, 8, 0.9, 'SUPERMARKET', 'store.html');
    portal(10, 8.5, -0.9, 'WORKSHOP', 'workshop.html');
    bounds = [-14, 14, -14, 13]; start = { p: [0, 9], y: 0 };
  }

  /* ================= WORKSHOP ================= */
  function canopyHalf(dir, g) {
    var s = new THREE.Shape();
    s.moveTo(0, 0); s.bezierCurveTo(0.1, 0.5, 0.55, 0.45, 1.25, -0.22); s.lineTo(0.95, -0.34); s.bezierCurveTo(0.6, -0.12, 0.3, -0.06, 0, -0.1);
    var m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false, curveSegments: 20 }), new THREE.MeshPhongMaterial({ color: 0xc4161c, shininess: 80 }));
    m.scale.x = dir; m.material.side = 2; m.position.set(0, 2.15, -0.55); g.add(m);
  }
  function wallsStand(x, z, ry) {
    var g = group(x, z, ry), red = 0xbf151b, pm = photo('post'), r = mat(red);
    [-0.45, 0.45].forEach(function (pz) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.0, 0.09), [r, r, r, r, pm, pm]); m.position.set(0, 1.13, pz); g.add(m);
    });
    canopyHalf(1, g); canopyHalf(-1, g);
    var c = [V(-0.7, 0.14, -0.62), V(0.7, 0.14, -0.62), V(0.7, 0.14, 0.62), V(-0.7, 0.14, 0.62)];
    c.forEach(function (p, i) { rod(p, c[(i + 1) % 4], 0.035, red, g); var w = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.025, 8, 16), mat(0x222222)); w.position.set(p.x, 0.07, p.z); g.add(w); });
    rod(V(-0.7, 0.14, 0), V(0.7, 0.14, 0), 0.03, red, g);
    solid(x, z, 1.8, 1.5); tag(g, 'stands');
  }
  function greenStand(x, z, ry) {
    var g = group(x, z, ry), c = 0x14995a;
    [-0.38, 0.38].forEach(function (px) {
      rod(V(px, 0.08, -0.2), V(px, 2.05, -0.2), 0.025, c, g); rod(V(px, 0.08, 0.22), V(px, 1.45, 0.22), 0.02, c, g);
      rod(V(px, 1.45, 0.22), V(px, 1.55, -0.2), 0.02, c, g); rod(V(px, 0.08, -0.3), V(px, 0.08, 0.45), 0.025, c, g);
      plane(0.4, 1.25, new THREE.MeshLambertMaterial({ color: 0xf6f6f4, side: 2 }), px, 0.78, 0.01, Math.PI / 2, g);
    });
    rod(V(-0.38, 2.05, -0.2), V(0.38, 2.05, -0.2), 0.025, c, g);
    plane(0.74, 0.45, new THREE.MeshLambertMaterial({ color: 0xffffff, side: 2 }), 0, 1.79, -0.2, 0, g);
    for (var x0 = -0.3; x0 <= 0.31; x0 += 0.1) rod(V(x0, 0.2, -0.19), V(x0, 1.55, -0.19), 0.005, c, g);
    [0.25, 0.58, 0.91, 1.24].forEach(function (y) {
      rod(V(-0.38, y + 0.1, 0.26), V(0.38, y + 0.1, 0.26), 0.02, c, g); box(0.76, 0.07, 0.02, 0, y + 0.06, 0.27, c, g);
      for (var i = -0.36; i <= 0.37; i += 0.09) { rod(V(i, y, -0.19), V(i, y, 0.24), 0.005, c, g); }
    });
    solid(x, z, 0.9, 0.8); tag(g, 'stands');
  }
  function lifebuoyStand(x, z, ry) {
    var g = group(x, z, ry), c = 0xd5141c;
    var face = new THREE.MeshLambertMaterial({ map: textTex('Lifebuoy ✚', '#ffffff', '#d5141c', 256, 128) });
    var front = new THREE.MeshBasicMaterial({ map: textTex("Lifebuoy  World's No.1", '#d5141c', '#ffffff', 768, 192) });
    [-0.5, 0.5].forEach(function (px) {
      [-0.3, 0.3].forEach(function (pz) { rod(V(px, 0, pz), V(px, 1.55, pz), 0.018, c, g); });
      rod(V(px, 1.55, 0.3), V(px * 0.8, 2.0, -0.3), 0.018, c, g);
    });
    box(1.05, 0.24, 0.04, 0, 1.95, -0.3, front, g);
    [0.35, 1.05].forEach(function (y) {
      for (var i = -0.33; i <= 0.34; i += 0.33) for (var j = 0; j < 2; j++) box(0.31, 0.15, 0.26, i, y + 0.08 + j * 0.16, 0, face, g);
      box(1.02, 0.22, 0.02, 0, y + 0.1, 0.32, front, g);
      [-0.62, 0.62].forEach(function (s) { box(0.2, 0.16, 0.42, s, y + 0.08, 0, face, g); });
      rod(V(-0.5, y, 0.3), V(0.5, y, 0.3), 0.018, c, g); rod(V(-0.5, y, -0.3), V(0.5, y, -0.3), 0.018, c, g);
    });
    solid(x, z, 1.5, 0.8); tag(g, 'stands');
  }
  function buildWorkshop() {
    scene.background = new THREE.Color(0xb9b6bd);
    floor(22, 26, '#a8a39c', '#9a958f', 0, 0, 2);
    var wall = mat(0xdddbe0);
    box(22, 5, 0.3, 0, 2.5, -13, wall); box(0.3, 5, 26, -11, 2.5, 0, wall); box(0.3, 5, 26, 11, 2.5, 0, wall); box(22, 5, 0.3, 0, 2.5, 13, wall);
    for (var z = -10; z <= 10; z += 5) { box(22, 0.2, 0.2, 0, 4.9, z, 0x55525c); box(2.4, 0.06, 0.25, 0, 4.7, z, new THREE.MeshBasicMaterial({ color: 0xffffff })); }
    wallsStand(-6.2, -1.5, 0.35); greenStand(-2.4, -2.6, 0.1); lifebuoyStand(0.9, -2.4, -0.15);
    sign('IRON STANDS', -2.6, 3.5, -3, 4);
    zones.stands = { p: [-2.6, 3.4], y: 0 };

    /* powder coating line: spray booth -> curing oven */
    var b = group(6.3, -8.2);
    box(5, 3.2, 0.1, 0, 1.6, -2, 0x3f3b47, b); box(0.1, 3.2, 3, -2.5, 1.6, -0.5, 0x6b6673, b); box(0.1, 3.2, 3, 2.5, 1.6, -0.5, 0x6b6673, b);
    box(5.1, 0.12, 3.1, 0, 3.25, -0.5, 0x6b6673, b);
    sign('POWDER COATING BOOTH', 0, 3.65, 1.0, 4.6, 0, '#2f3543', b);
    rod(V(-2.4, 2.8, -0.8), V(2.4, 2.8, -0.8), 0.04, 0x222222, b);
    [[-1.5, 0xc4161c], [-0.2, 0x14995a], [1.1, 0xe2621d]].forEach(function (a) {
      var x = a[0], c = a[1];
      rod(V(x + 0.4, 2.8, -0.8), V(x + 0.4, 2.25, -0.8), 0.008, 0x222222, b);
      [[x, 1, x, 2.25], [x + 0.8, 1, x + 0.8, 2.25], [x, 1, x + 0.8, 1], [x, 1.6, x + 0.8, 1.6], [x, 2.25, x + 0.8, 2.25]].forEach(function (s) { rod(V(s[0], s[1], -0.8), V(s[2], s[3], -0.8), 0.025, c, b); });
    });
    var pts = new Float32Array(1500);
    for (var i = 0; i < 1500; i += 3) { var t = Math.random(); pts[i] = 1.9 - t * 2.4 + (Math.random() - 0.5) * t; pts[i + 1] = 1.55 + (Math.random() - 0.5) * t * 1.2; pts[i + 2] = 0.4 - t * 1.1 + (Math.random() - 0.5) * t * 0.6; }
    var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    b.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xf2a137, size: 0.035 })));
    box(0.35, 0.14, 0.1, 2.0, 1.55, 0.45, 0x222222, b); rod(V(2.05, 1.5, 0.45), V(2.1, 1.3, 0.5), 0.035, 0x222222, b);
    solid(6.3, -9, 5.2, 3.4); tag(b, 'powder');
    var o = group(-6.5, -10.6);
    box(4, 2.8, 2.4, 0, 1.4, 0, 0x8b8792, o); box(1.5, 2.2, 0.06, -0.8, 1.2, 1.23, 0x55525c, o); box(1.5, 2.2, 0.06, 0.8, 1.2, 1.23, 0x55525c, o);
    plane(0.8, 0.35, new THREE.MeshBasicMaterial({ color: 0xff8a2a }), 0.8, 1.7, 1.27, 0, o);
    sign('CURING OVEN', 0, 3.2, 1.2, 3, 0, '#2f3543', o);
    solid(-6.5, -10.6, 4.2, 2.6); tag(o, 'powder');
    zones.powder = { p: [4.2, -2.6], y: -0.4 };
    portal(-7.5, 12, Math.PI, 'SUPERMARKET', 'store.html');
    portal(7.5, 12, Math.PI, 'KIOSK PARK', 'kiosks.html');
    bounds = [-10.3, 10.3, -12.3, 11.8]; start = { p: [-1, 7.5], y: 0 };
  }

  ({ store: buildStore, kiosks: buildKiosks, workshop: buildWorkshop })[kind]();

  /* ---------- visitor ---------- */
  var me = group(0, 0);
  box(0.46, 0.62, 0.26, 0, 1.12, 0, 0x7f4a9e, me);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), mat(0xc89273)); head.position.y = 1.62; me.add(head);
  var hair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 10, 0, 6.3, 0, 1.4), mat(0x1c1715)); hair.position.y = 1.63; me.add(hair);
  var limbs = [[-0.13, 0.82, 0.15], [0.13, 0.82, 0.15], [-0.31, 1.4, 0.1], [0.31, 1.4, 0.1]].map(function (a, i) {
    var p = new THREE.Group(); p.position.set(a[0], a[1], 0); me.add(p);
    var len = i < 2 ? 0.8 : 0.6; box(a[2], len, a[2], 0, -len / 2, 0, i < 2 ? 0x2f3543 : 0x7f4a9e, p); return p;
  });
  me.visible = false;

  var pos = V(start.p[0], 0, start.p[1]), yaw = start.y, pitch = -0.03, third = false, fly = null, walkT = 0;
  var keys = {}, active = false;
  function free(x, z) {
    if (x < bounds[0] || x > bounds[1] || z < bounds[2] || z > bounds[3]) return false;
    return !solids.some(function (s) { return x > s[0] && x < s[1] && z > s[2] && z < s[3]; });
  }
  function goTo(id, instant) {
    var z = zones[id]; if (!z) return;
    close();
    var to = V(z.p[0], 0, z.p[1]);
    if (instant) { pos.copy(to); yaw = z.y; pitch = -0.03; return; }
    var dy = z.y - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    fly = { t: 0, a: pos.clone(), b: to, ya: yaw, dy: dy };
  }

  /* ---------- UI ---------- */
  var info = window.PROJECTS || {};
  var panel = document.getElementById('panel'), near = document.getElementById('near');
  function open(id) {
    var d = info[id]; if (!d || !panel) return;
    panel.querySelector('h2').textContent = d.title;
    panel.querySelector('p').textContent = d.text;
    panel.querySelector('.ph').innerHTML = d.photos.map(function (p) { return '<img src="' + p + '.jpg" alt="' + d.title + '" data-zoom>'; }).join('');
    panel.hidden = false;
  }
  function close() { if (panel) panel.hidden = true; }
  if (panel) panel.querySelector('button').onclick = close;
  if (near) near.onclick = function () { open(near.dataset.id); };
  var view = document.getElementById('viewBtn');
  if (view) view.onclick = function () { third = !third; view.textContent = third ? 'View: Third person' : 'View: First person'; };
  document.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { goTo(b.dataset.go); setTimeout(function () { open(b.dataset.go); }, 1100); }; });
  function fromHash() { var h = location.hash.slice(1); if (zones[h]) { goTo(h, false); scrollTo(0, 0); } }
  addEventListener('hashchange', fromHash);

  var el = renderer.domElement, drag = null, ray = new THREE.Raycaster();
  if (!hero) {
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, d: 0 }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.d += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.0045; pitch = Math.max(-0.6, Math.min(0.6, pitch + dy * 0.003)); fly = null;
    });
    el.addEventListener('pointercancel', function () { drag = null; });
    el.addEventListener('pointerup', function (e) {
      if (drag && drag.d < 8) {
        var r = el.getBoundingClientRect();
        ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, cam);
        var hit = ray.intersectObjects(clickable, false)[0];
        if (hit) { var u = hit.object.userData; if (u.href) location.href = u.href; else if (u.zone) open(u.zone); }
      }
      drag = null;
    });
    var MAP = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr' };
    addEventListener('keydown', function (e) {
      if (e.code === 'Escape') close();
      if (MAP[e.code] && scrollY < innerHeight * 0.4) { keys[MAP[e.code]] = 1; e.preventDefault(); }
    });
    addEventListener('keyup', function (e) { if (MAP[e.code]) keys[MAP[e.code]] = 0; });
    addEventListener('blur', function () { keys = {}; });
    document.querySelectorAll('[data-k]').forEach(function (b) {
      var k = b.dataset.k;
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); keys[k] = 1; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { keys[k] = 0; }); });
    });
  }

  function size() {
    var w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.fov = w < h ? 82 : 66; cam.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();
  new IntersectionObserver(function (e) { active = e[0].isIntersecting; }).observe(stage);
  if (!hero && zones[location.hash.slice(1)]) goTo(location.hash.slice(1), true);

  var clock = new THREE.Clock(), T = 0;
  function tick() {
    requestAnimationFrame(tick);
    var dt = Math.min(clock.getDelta(), 0.05); T += dt;
    if (!active) return;
    if (hero) {
      var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, k = calm ? 0 : T;
      cam.position.set(Math.sin(k * 0.11) * 2.2, 2.05, 10.6 + Math.cos(k * 0.09) * 1.2);
      cam.rotation.set(-0.07, Math.sin(k * 0.13) * 0.28, 0);
      renderer.render(scene, cam); return;
    }
    var moving = false;
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.6);
      var e = fly.t * fly.t * (3 - 2 * fly.t);
      pos.lerpVectors(fly.a, fly.b, e); yaw = fly.ya + fly.dy * e; pitch *= 0.9; moving = true;
      if (fly.t === 1) fly = null;
    }
    yaw += ((keys.tl ? 1 : 0) - (keys.tr ? 1 : 0)) * dt * 1.8;
    var f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0), s = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
    if (f || s) {
      fly = null; moving = true;
      var sp = 3.6 * dt, dx = (-Math.sin(yaw) * f + Math.cos(yaw) * s) * sp, dz = (-Math.cos(yaw) * f - Math.sin(yaw) * s) * sp;
      if (free(pos.x + dx, pos.z)) pos.x += dx;
      if (free(pos.x, pos.z + dz)) pos.z += dz;
    }
    if (moving) walkT += dt * 9;
    var sw = moving ? Math.sin(walkT) * 0.5 : 0;
    limbs[0].rotation.x = sw; limbs[1].rotation.x = -sw; limbs[2].rotation.x = -sw * 0.7; limbs[3].rotation.x = sw * 0.7;
    me.position.set(pos.x, 0, pos.z); me.rotation.y = yaw + Math.PI; me.visible = third;
    cam.rotation.set(pitch - (third ? 0.14 : 0), yaw, 0);
    if (third) cam.position.set(pos.x + Math.sin(yaw) * 2.9 + Math.cos(yaw) * 0.45, 2.45, pos.z + Math.cos(yaw) * 2.9 - Math.sin(yaw) * 0.45);
    else cam.position.set(pos.x, 1.68 + (moving ? Math.abs(Math.sin(walkT)) * 0.03 : 0), pos.z);

    if (near) {
      var best = null, bd = 6.5;
      for (var id in zones) {
        var z = zones[id], tx = z.p[0] - Math.sin(z.y) * 3, tz = z.p[1] - Math.cos(z.y) * 3, d = Math.hypot(pos.x - tx, pos.z - tz);
        if (d < bd) { bd = d; best = id; }
      }
      near.hidden = !best || !panel.hidden;
      if (best && near.dataset.id !== best) { near.dataset.id = best; near.textContent = 'View ' + info[best].title + ' photos'; }
    }
    renderer.render(scene, cam);
  }
  window.__world = { goTo: goTo, open: open };
  tick();
})();
