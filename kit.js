/* Ad Solution 3D kit: real geometry for every project. Branding and pack labels are cropped from the company photos. */
(function () {
  var T = THREE, V = function (x, y, z) { return new T.Vector3(x, y, z); };
  var mats = {}, texs = {}, loader = new T.TextureLoader(), seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function tex(k) {
    if (!texs[k]) { var t = loader.load(window.TEX[k]); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; texs[k] = t; }
    return texs[k];
  }
  function M(color, rough, metal, extra) {
    var key = color + '|' + rough + '|' + metal + '|' + (extra ? JSON.stringify(extra) : '');
    return mats[key] || (mats[key] = new T.MeshStandardMaterial(Object.assign({ color: color, roughness: rough == null ? 0.6 : rough, metalness: metal || 0 }, extra || {})));
  }
  function P(k, rough) { var key = 'p' + k; return mats[key] || (mats[key] = new T.MeshStandardMaterial({ map: tex(k), roughness: rough == null ? 0.45 : rough, metalness: 0 })); }
  function canvasTex(w, h, draw, rx, ry) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); }
    return t;
  }
  function textTex(text, bg, fg, w, h) {
    return canvasTex(w || 1024, h || 192, function (g, W, H) {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      var s = H * 0.6; do { g.font = '800 ' + s + "px 'League Spartan', Poppins, Arial, sans-serif"; s -= 4; } while (g.measureText(text).width > W * 0.92 && s > 10);
      g.fillText(text, W / 2, H / 2 + H * 0.03);
    });
  }
  function noise(base, spread, n, rx, ry, size) {
    return canvasTex(512, 512, function (g) {
      g.fillStyle = base; g.fillRect(0, 0, 512, 512);
      for (var i = 0; i < n; i++) { var l = rnd() > 0.5 ? 255 : 0; g.fillStyle = 'rgba(' + l + ',' + l + ',' + l + ',' + rnd() * spread + ')'; var s = 1 + rnd() * (size || 4); g.fillRect(rnd() * 512, rnd() * 512, s, s); }
    }, rx, ry);
  }

  /* ---------- primitives ---------- */
  function add(p, o, x, y, z) { if (x != null) o.position.set(x, y, z); p.add(o); return o; }
  function mesh(p, geo, m, x, y, z) { var o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; return add(p, o, x, y, z); }
  function box(p, w, h, d, x, y, z, m) { return mesh(p, new T.BoxGeometry(w, h, d), m, x, y, z); }
  function rbox(p, w, h, d, x, y, z, m, r) { return mesh(p, new T.RoundedBoxGeometry(w, h, d, 2, r || Math.min(w, h, d) * 0.2), m, x, y, z); }
  function plane(p, w, h, m, x, y, z, ry) { var o = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z); o.rotation.y = ry || 0; o.castShadow = false; return o; }
  function cyl(p, r1, r2, h, x, y, z, m, seg) { return mesh(p, new T.CylinderGeometry(r1, r2, h, seg || 16), m, x, y, z); }
  function ball(p, r, x, y, z, m, seg) { return mesh(p, new T.SphereGeometry(r, seg || 16, Math.round((seg || 16) * 0.7)), m, x, y, z); }
  function rod(p, a, b, r, m, seg) {
    var d = b.clone().sub(a), o = mesh(p, new T.CylinderGeometry(r, r, d.length(), seg || 8), m);
    o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return o;
  }
  function tube(p, pts, r, m, closed) { var c = new T.CatmullRomCurve3(pts, !!closed, 'catmullrom', 0.08); return mesh(p, new T.TubeGeometry(c, pts.length * 12, r, 8, !!closed), m); }
  function grp(p, x, z, ry, y) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); g.rotation.y = ry || 0; if (p) p.add(g); return g; }
  function sign(p, text, x, y, z, w, ry, bg, fg) {
    var t = textTex(text, bg || '#7f4a9e', fg || '#fff');
    return plane(p, w, w * 0.1875, new T.MeshBasicMaterial({ map: t, transparent: !bg && bg !== undefined, side: T.DoubleSide, toneMapped: false }), x, y, z, ry);
  }
  var shadowTex = canvasTex(128, 128, function (g) { var r = g.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  function contact(p, w, d, x, z, y) {
    var o = new T.Mesh(new T.PlaneGeometry(w, d), mats.contact || (mats.contact = new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.8 })));
    o.rotation.x = -Math.PI / 2; o.position.set(x || 0, (y || 0) + 0.012, z || 0); p.add(o); return o;
  }

  /* merge static meshes by material: far fewer draw calls */
  function bake(g) {
    g.updateMatrixWorld(true);
    var inv = g.matrixWorld.clone().invert(), buckets = new Map(), dead = [];
    g.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.userData.live || Array.isArray(o.material) || o.material.transparent) return;
      var q = o.parent; while (q && q !== g) { if (q.userData.live) return; q = q.parent; }
      var geo = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));
      if (geo.index) geo = geo.toNonIndexed();
      for (var k in geo.attributes) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
      if (o.matrixWorld.determinant() < 0) ['position', 'normal', 'uv'].forEach(function (k) {
        var a = geo.attributes[k], n = a.itemSize;
        for (var i = 0; i < a.count; i += 3) for (var c = 0; c < n; c++) { var t = a.array[(i + 1) * n + c]; a.array[(i + 1) * n + c] = a.array[(i + 2) * n + c]; a.array[(i + 2) * n + c] = t; }
      });
      var key = o.material.uuid + (o.castShadow ? 'c' : '');
      if (!buckets.has(key)) buckets.set(key, { m: o.material, c: o.castShadow, list: [] });
      buckets.get(key).list.push(geo); dead.push(o);
    });
    dead.forEach(function (o) { o.parent.remove(o); });
    buckets.forEach(function (b) { var o = new T.Mesh(T.mergeGeometries(b.list), b.m); o.castShadow = b.c; o.receiveShadow = true; g.add(o); });
    return g;
  }

  /* ---------- products ---------- */
  function planarUV(geo, w, h) { var p = geo.attributes.position, u = geo.attributes.uv; for (var i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h); }
  var geos = {};
  function pouchGeo(w, h, d) {
    var key = 'pc' + w + h + d; if (geos[key]) return geos[key];
    var g = new T.BoxGeometry(w, h, d, 4, 6, 1), p = g.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2), z = p.getZ(i);
      var puff = Math.max(0.12, (1 - Math.pow(Math.abs(y), 3)) * (1 - 0.45 * x * x));
      p.setXYZ(i, p.getX(i) * (1 - 0.06 * (1 - Math.abs(y))), p.getY(i) + h / 2, z * puff);
    }
    g.computeVertexNormals(); planarUV(g, w, h); return (geos[key] = g);
  }
  function pack(p, k, w, h, d, x, y, z, ry, tilt) {
    var o = mesh(p, pouchGeo(w, h, d), P(k, 0.35), x, y, z); o.rotation.set(tilt || 0, (ry || 0) + (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.04); o.castShadow = false; return o;
  }
  function carton(p, k, w, h, d, x, y, z) {
    var key = 'ct' + w + h + d, g = geos[key];
    if (!g) { g = geos[key] = new T.RoundedBoxGeometry(w, h, d, 1, 0.008); g.translate(0, h / 2, 0); planarUV(g, w, h); }
    var o = mesh(p, g, P(k, 0.5), x, y, z); o.rotation.y = (rnd() - 0.5) * 0.1; o.castShadow = false; return o;
  }
  function bottle(p, k, r, h, x, y, z, cap) {
    var key = 'bt' + r + h, g = geos[key];
    if (!g) {
      g = geos[key] = new T.LatheGeometry([[0, 0], [r * 0.92, 0], [r, h * 0.06], [r, h * 0.62], [r * 0.88, h * 0.76], [r * 0.34, h * 0.86], [r * 0.34, h * 0.88], [0, h * 0.88]].map(function (a) { return new T.Vector2(a[0], a[1]); }), 14);
      planarUV(g, r * 2, h);
    }
    mesh(p, g, P(k, 0.28), x, y, z).castShadow = false;
    cyl(p, r * 0.42, r * 0.42, h * 0.12, x, y + h * 0.93, z, M(cap || 0xf4f4f4, 0.35), 10).castShadow = false;
  }
  var ZAIQA = [['p_flav1', 0.17, 0.34], ['p_flav2', 0.17, 0.34], ['p_flav3', 0.17, 0.32], ['p_reem', 0.22, 0.34], ['p_guard', 0.24, 0.3], ['p_tibar', 0.2, 0.34], ['p_awami', 0.26, 0.31], ['p_blue', 0.2, 0.33], ['p_guard2', 0.18, 0.31]];
  var NOODLE = [['p_nred', 0.24, 0.17], ['p_nteal', 0.24, 0.17], ['p_ngreen', 0.2, 0.2], ['p_red', 0.26, 0.18]];
  var SURF = [['p_surf1', 0.27, 0.37], ['p_surf2', 0.2, 0.34], ['p_surf3', 0.21, 0.36]];
  /* fill one shelf from left to right, two or three rows deep */
  function stock(p, list, x0, x1, y, zFront, rows, depth, one) {
    var it = one != null ? list[one % list.length] : null, x = x0;
    while (x < x1) {
      var a = it || list[Math.floor(rnd() * list.length)], w = a[1];
      if (x + w > x1 + 0.02) break;
      for (var r = 0; r < rows; r++) pack(p, a[0], w * 0.95, a[2] * (0.96 + rnd() * 0.08), depth || 0.085, x + w / 2, y, zFront - r * ((depth || 0.085) + 0.02), 0, -0.03);
      x += w + 0.008;
    }
  }

  /* ---------- gondolas ---------- */
  var chrome = function () { return M(0xc9ccd2, 0.25, 0.9); };
  function shelfBoard(p, w, d, y, z, board, lip, label) {
    box(p, w, 0.025, d, 0, y, z, board);
    rbox(p, w + 0.01, 0.055, 0.025, 0, y - 0.012, z + d / 2 + 0.008, lip, 0.008);
    for (var x = -w / 2 + 0.16; x < w / 2 - 0.1; x += 0.3) box(p, 0.08, 0.03, 0.004, x, y - 0.012, z + d / 2 + 0.023, label || M(0xffffff, 0.6));
  }
  function gondolaVaseline() {
    var g = new T.Group(), white = M(0xf3f2ee, 0.35), blue = M(0x1f55b5, 0.35), w = 1.25, d = 0.8;
    rbox(g, w + 0.08, 0.16, d + 0.08, 0, 0.08, 0, blue, 0.02);
    box(g, w, 2.0, 0.05, 0, 1.15, -0.02, white);
    [-1, 1].forEach(function (s) {
      var sh = new T.Shape(); sh.moveTo(-0.4, 0); sh.lineTo(0.42, 0); sh.bezierCurveTo(0.42, 0.5, 0.3, 0.9, 0.38, 1.3); sh.bezierCurveTo(0.45, 1.6, 0.34, 1.85, 0.32, 2.05); sh.lineTo(-0.4, 2.05);
      var m = mesh(g, new T.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), white, s * (w / 2) - 0.022, 0.12, 0);
      m.rotation.y = -Math.PI / 2; m.position.x += 0.022;
    });
    var ys = [0.18, 0.52, 0.86, 1.2, 1.54];
    ys.forEach(function (y, i) {
      var dd = i < 1 ? 0.38 : 0.34;
      shelfBoard(g, w - 0.06, dd, y, dd / 2, white, blue);
      var k = ['b_red', 'b_pink', 'b_white', 'b_yellow', 'b_green'][i], n = i === 4 ? 4 : 13, h = [0.25, 0.2, 0.17, 0.2, 0.27][i];
      for (var j = 0; j < n; j++) for (var r = 0; r < 2; r++) bottle(g, k, i === 4 ? 0.048 : 0.036, h, -w / 2 + 0.09 + j * 0.087 + (i === 4 ? j * 0.02 : 0), y + 0.014, dd - 0.07 - r * 0.11, i === 3 ? 0x1f55b5 : 0xffffff);
      /* side shelves */
      var side = grp(g, w / 2 + 0.01, 0, Math.PI / 2);
      shelfBoard(side, 0.66, 0.14, y, 0.07, white, blue);
      for (var q = 0; q < 6; q++) bottle(side, ['b_blue', 'b_white', 'b_blue', 'b_red', 'b_pink', 'b_white'][(q + i) % 6], 0.035, 0.22, -0.26 + q * 0.105, y + 0.014, 0.075);
    });
    rbox(g, w + 0.06, 0.34, 0.14, 0, 2.3, 0.02, white, 0.02); plane(g, w - 0.02, 0.28, P('s_vas'), 0, 2.3, 0.093);
    var s2 = grp(g, w / 2 + 0.035, 0, Math.PI / 2); rbox(s2, 0.78, 0.34, 0.05, 0, 2.3, 0, white, 0.015); plane(s2, 0.7, 0.28, P('s_dove'), 0, 2.3, 0.027);
    contact(g, 2.1, 1.7);
    return bake(g);
  }
  function gondolaSurf() {
    var g = new T.Group(), or = M(0xe8661f, 0.3), dk = M(0xb84a12, 0.45), white = M(0xf5f1ea, 0.4), w = 0.92, d = 0.6;
    rbox(g, w + 0.06, 0.14, d + 0.06, 0, 0.07, 0, or, 0.02);
    box(g, w, 2.1, 0.04, 0, 1.12, -0.24, dk);
    [-1, 1].forEach(function (s) {
      rbox(g, 0.055, 2.1, d, s * w / 2, 1.14, 0, or, 0.012); rbox(g, 0.05, 2.1, 0.03, s * (w / 2 - 0.035), 1.14, d / 2, white, 0.008);
      var side = grp(g, s * (w / 2 + 0.03), 0, s * Math.PI / 2); plane(side, 0.5, 0.42, P('s_surf'), 0, 1.75, 0.001);
    });
    [0.16, 0.62, 1.1, 1.58].forEach(function (y, i) {
      shelfBoard(g, w - 0.08, d - 0.08, y, 0, or, or);
      if (i === 0) for (var t = 0; t < 3; t++) for (var j = 0; j < 3; j++) { var f = pack(g, 'p_surf4', 0.27, 0.18, 0.1, -0.27 + j * 0.27, y + 0.015 + t * 0.085, 0.17, 0, -0.9); f.rotation.z = (rnd() - 0.5) * 0.3; }
      else stock(g, SURF, -0.41, 0.42, y + 0.014, 0.19, 3, 0.11, i === 3 ? 0 : i === 2 ? 1 : 2);
    });
    rbox(g, w + 0.06, 0.42, 0.2, 0, 2.4, 0.18, or, 0.02); plane(g, w - 0.16, 0.34, P('s_surf'), 0, 2.4, 0.283);
    contact(g, 1.6, 1.3);
    return bake(g);
  }
  function gondolaKnorr() {
    var g = new T.Group(), gr = M(0x145c2e, 0.35), dk = M(0x0c3018, 0.6), yl = M(0xf2d81c, 0.35), w = 1.2, d = 0.72;
    rbox(g, w + 0.06, 0.2, d + 0.04, 0, 0.1, 0, gr, 0.02); plane(g, w - 0.1, 0.11, P('s_lick'), 0, 0.11, d / 2 + 0.025);
    box(g, w, 2.0, 0.04, 0, 1.15, -0.28, dk);
    [-1, 1].forEach(function (s) {
      box(g, 0.05, 2.05, d - 0.08, s * w / 2, 1.18, -0.03, gr);
      rbox(g, 0.085, 1.45, 0.035, s * (w / 2 - 0.01), 0.93, d / 2 - 0.02, yl, 0.015);
      var side = grp(g, s * (w / 2 + 0.028), -0.03, s * Math.PI / 2); plane(side, 0.34, 1.9, P('s_kside'), 0, 1.2, 0.001);
    });
    [[0.22, 0], [0.52, 1], [0.82, 0], [1.12, 2], [1.42, 3]].forEach(function (a, i) {
      shelfBoard(g, w - 0.1, 0.52, a[0], 0.02, gr, gr, yl);
      if (i < 4) { stock(g, NOODLE, -0.52, 0.53, a[0] + 0.014, 0.23, 3, 0.07, a[1]); stock(g, NOODLE, -0.5, 0.52, a[0] + 0.1, 0.1, 2, 0.07, a[1]); }
      else for (var j = 0; j < 8; j++) { carton(g, 'p_nbox', 0.12, 0.18, 0.08, -0.45 + j * 0.128, a[0] + 0.014, 0.18); carton(g, 'p_nbox', 0.12, 0.18, 0.08, -0.45 + j * 0.128, a[0] + 0.014, 0.07); }
    });
    rbox(g, w + 0.08, 0.44, 0.16, 0, 1.98, 0.16, gr, 0.02); plane(g, w - 0.06, 0.36, P('s_knorr'), 0, 1.98, 0.243);
    plane(g, w - 0.1, 0.06, P('s_lick'), 0, 1.385, 0.315);
    for (var c = 0; c < 14; c++) carton(g, 'p_nbox', 0.16, 0.11, 0.2, -0.45 + (c % 6) * 0.17, 2.22 + Math.floor(c / 6) * 0.115, -0.1);
    contact(g, 2, 1.5);
    return bake(g);
  }
  function zaiqaUnit(w) {
    w = w || 1.5;
    var g = new T.Group(), blk = M(0x17120f, 0.45, 0.3), lip = M(0x3c9a37, 0.35);
    [-1, 1].forEach(function (s) { box(g, 0.06, 2.4, 0.55, s * w / 2, 1.2, 0, blk); });
    box(g, w, 2.4, 0.03, 0, 1.2, -0.25, blk); box(g, w + 0.06, 0.12, 0.6, 0, 0.06, 0, blk);
    [0.16, 0.6, 1.04, 1.48].forEach(function (y) {
      shelfBoard(g, w - 0.08, 0.46, y, 0.02, blk, lip, M(0xf5efc8, 0.5));
      stock(g, ZAIQA, -w / 2 + 0.06, w / 2 - 0.05, y + 0.014, 0.19, 3, 0.09);
    });
    rbox(g, w + 0.08, 0.42, 0.14, 0, 2.2, 0.22, M(0x4a1f12, 0.4), 0.015); plane(g, w - 0.04, 0.36, P('s_zaiqa'), 0, 2.2, 0.293);
    contact(g, w + 0.8, 1.4);
    return bake(g);
  }
  /* wall-length Zaiqa category bay: green shelving, oil bottles, rice sacks */
  function zaiqaWall(n) {
    var g = new T.Group(), gr = M(0x2f9a36, 0.4), wood = M(0x7a3f1d, 0.5), w = 1.1, W = n * w;
    box(g, W, 2.7, 0.04, 0, 1.35, -0.24, M(0x237a2b, 0.6));
    for (var i = 0; i <= n; i++) box(g, 0.045, 2.7, 0.5, -W / 2 + i * w, 1.35, 0, wood);
    box(g, W + 0.05, 0.14, 0.56, 0, 0.07, 0, wood);
    for (var b = 0; b < n; b++) {
      var bay = grp(g, -W / 2 + w * (b + 0.5));
      [0.5, 0.98, 1.46, 1.94].forEach(function (y, k) {
        shelfBoard(bay, w - 0.05, 0.44, y, 0.0, gr, gr, M(0xffffff, 0.5));
        if (k >= 2 && b % 2) for (var j = 0; j < 8; j++) bottle(bay, 'b_yellow', 0.055, 0.33, -0.44 + j * 0.126, y + 0.014, 0.12, 0xd8262b);
        else for (var t = 0; t < 4; t++) for (var c = 0; c < 3; c++) rbox(bay, 0.33, 0.082, 0.3, -0.34 + c * 0.34 + (rnd() - 0.5) * 0.02, y + 0.055 + t * 0.084, 0.04, M([0xe8e0cc, 0xd9b36a, 0xc87a3c, 0x9a6a48, 0xeadfae][(b + k) % 5], 0.35), 0.03).castShadow = false;
      });
      for (var t2 = 0; t2 < 4; t2++) for (var c2 = 0; c2 < 2; c2++) rbox(bay, 0.5, 0.09, 0.36, -0.26 + c2 * 0.52, 0.19 + t2 * 0.09, 0.06, M(0xf1ece0, 0.45), 0.04);
      if (b % 2 === 0) plane(bay, w - 0.06, 0.34, P('s_knorr'), 0, 2.52, 0.262);
      else plane(bay, w - 0.06, 0.34, P('s_zaiqa'), 0, 2.52, 0.262);
      box(bay, w, 0.38, 0.05, 0, 2.52, 0.23, wood);
    }
    contact(g, W + 1, 1.6);
    return bake(g);
  }
  function postShelf(n) {
    var g = new T.Group(), white = M(0xf7f7f4, 0.3), w = 0.62, W = n * w, glow = M(0xffffff, 0.5, 0, { emissive: 0xffffff, emissiveIntensity: 0.55 });
    box(g, W, 2.5, 0.03, 0, 1.25, -0.22, white);
    for (var i = 0; i <= n; i++) { box(g, 0.05, 2.5, 0.46, -W / 2 + i * w, 1.25, 0, white); box(g, 0.012, 2.3, 0.01, -W / 2 + i * w, 1.3, 0.232, glow); }
    for (var k = 0; k < 6; k++) {
      var y = 0.16 + k * 0.4; shelfBoard(g, W, 0.44, y, 0, white, white, M(0x3c9a37, 0.5));
      for (var b = 0; b < n; b++) { var col = [0xe9e2d2, 0x8a4b2a, 0xb9662c, 0xd5a94e, 0x5f3b2a, 0x3d2b24][(b + k * 2) % 6]; for (var t = 0; t < 3; t++) for (var c = 0; c < 2; c++) rbox(g, 0.26, 0.085, 0.3, -W / 2 + w * b + 0.17 + c * 0.28, y + 0.056 + t * 0.087, 0.04, M(col, 0.3), 0.032).castShadow = false; }
    }
    box(g, W + 0.05, 0.22, 0.5, 0, 2.62, 0, M(0x2f9a36, 0.4));
    contact(g, W + 1, 1.5);
    return bake(g);
  }
  function podium() {
    var g = new T.Group(), or = M(0xe8641c, 0.32, 0.25), w = 2.4, h = 1.0, d = 0.75;
    [h + 0.16, 0.34].forEach(function (y) { box(g, w, 0.07, d, 0, y, 0, or); });
    [-1, 1].forEach(function (s) { box(g, 0.2, h - 0.2, d, s * (w / 2 - 0.1), 0.75, 0, or); rbox(g, 0.06, 0.04, d + 0.02, s * (w / 2 - 0.03), h + 0.21, 0, or, 0.01); });
    box(g, w, 0.22, 0.03, 0, h + 0.02, d / 2 - 0.015, or); box(g, w, 0.24, 0.03, 0, 0.22, d / 2 - 0.015, or);
    box(g, w - 0.4, h - 0.3, 0.02, 0, 0.73, -d / 2 + 0.02, M(0xc2500f, 0.6));
    [-1, 1].forEach(function (s) { [-1, 1].forEach(function (q) { cyl(g, 0.028, 0.02, 0.12, s * (w / 2 - 0.08), 0.06, q * (d / 2 - 0.07), M(0x8f3c0c, 0.4, 0.6)); }); });
    var t = textTex('Unilever Food Solutions offers superior products that enhance the flavour of every dish', null, '#ffffff', 2048, 128);
    plane(g, w - 0.1, 0.14, new T.MeshBasicMaterial({ map: t, transparent: true }), 0, h + 0.02, d / 2 + 0.004);
    var t2 = textTex('ufs.com  |  Unilever Food Solutions', null, '#ffffff', 1024, 128);
    plane(g, 1.2, 0.15, new T.MeshBasicMaterial({ map: t2, transparent: true }), 0.45, 0.22, d / 2 + 0.004);
    contact(g, 3.2, 1.5);
    return bake(g);
  }

  /* ---------- iron stands ---------- */
  function standWalls(o) {
    o = o || {};
    var g = new T.Group(), red = o.mat || M(0xc4141b, 0.28, 0.35);
    function wing(dir) {
      var s = new T.Shape(); s.moveTo(0.02, 0.02); s.bezierCurveTo(0.02, 0.34, 0.3, 0.42, 0.55, 0.22); s.bezierCurveTo(0.8, 0.02, 0.95, -0.1, 1.06, -0.2); s.lineTo(0.84, -0.3); s.bezierCurveTo(0.6, -0.16, 0.3, -0.12, 0.02, -0.14);
      var geo = new T.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 20 }); geo.translate(0, 0, -0.5);
      var m = mesh(g, geo, red, 0, 2.02, 0); m.scale.x = dir;
    }
    wing(1); wing(-1);
    rbox(g, 0.3, 1.96, 0.1, 0, 1.12, 0.36, red, 0.015); rbox(g, 0.3, 1.96, 0.1, 0, 1.12, -0.36, red, 0.015);
    var c = [V(-0.66, 0.15, -0.56), V(0.66, 0.15, -0.56), V(0.66, 0.15, 0.56), V(-0.66, 0.15, 0.56)];
    c.forEach(function (a, i) {
      var b = c[(i + 1) % 4], l = a.distanceTo(b), m = box(g, l + 0.055, 0.055, 0.055, (a.x + b.x) / 2, 0.15, (a.z + b.z) / 2, red); if (i % 2) m.rotation.y = Math.PI / 2;
      var wh = mesh(g, new T.TorusGeometry(0.045, 0.024, 8, 18), M(0x1b1b1d, 0.7), a.x, 0.07, a.z); wh.rotation.y = 0.7; cyl(g, 0.012, 0.012, 0.06, a.x, 0.12, a.z, chrome());
    });
    if (!o.bare) {
      box(g, 0.05, 0.48, 0.66, 0, 1.45, 0, red);
      [1, -1].forEach(function (s) {
        var f = grp(g, 0, s * 0.413, s > 0 ? 0 : Math.PI);
        plane(f, 0.21, 0.19, P('w_plate', 0.3), 0, 1.78, 0); plane(f, 0.23, 0.24, P('w_joy', 0.3), 0, 1.18, 0); plane(f, 0.23, 0.22, P('w_ice', 0.3), 0, 0.74, 0);
        var side = grp(g, s * 0.028, 0, s * Math.PI / 2); plane(side, 0.42, 0.38, P('w_badge2', 0.3), 0, 1.45, 0.001);
      });
    }
    contact(g, 2, 1.7);
    return o.noBake ? g : bake(g);
  }
  function wireGrid(g, w, h, nx, ny, m, r) {
    for (var i = 0; i <= nx; i++) rod(g, V(-w / 2 + w * i / nx, -h / 2, 0), V(-w / 2 + w * i / nx, h / 2, 0), r || 0.004, m, 5);
    for (var j = 0; j <= ny; j++) rod(g, V(-w / 2, -h / 2 + h * j / ny, 0), V(w / 2, -h / 2 + h * j / ny, 0), r || 0.004, m, 5);
  }
  function standGreen(o) {
    o = o || {};
    var g = new T.Group(), gr = o.mat || M(0x12995a, 0.3, 0.35), white = M(0xf4f5f3, 0.35);
    [-1, 1].forEach(function (s) {
      var x = s * 0.33;
      tube(g, [V(x, 0.05, 0.4), V(x, 0.05, -0.22), V(x, 0.12, -0.24), V(x, 2.02, -0.24), V(x * 0.9, 2.07, -0.24)], 0.02, gr);
      tube(g, [V(x, 0.05, 0.3), V(x, 0.2, 0.2), V(x, 1.5, 0.18), V(x, 1.57, 0.08), V(x, 1.58, -0.24)], 0.017, gr);
      if (!o.bare) box(g, 0.012, 1.3, 0.3, x, 0.86, -0.03, white);
    });
    rod(g, V(-0.3, 2.07, -0.24), V(0.3, 2.07, -0.24), 0.02, gr); rod(g, V(-0.33, 0.05, 0.4), V(0.33, 0.05, 0.4), 0.02, gr);
    if (!o.bare) box(g, 0.62, 0.38, 0.012, 0, 1.84, -0.24, white);
    var back = grp(g, 0, -0.23); back.position.y = 0.95; wireGrid(back, 0.62, 1.45, 8, 17, gr);
    [0.24, 0.57, 0.9, 1.23].forEach(function (y) {
      var sh = grp(g, 0, -0.03, 0, y); sh.rotation.x = -Math.PI / 2 + 0.22; wireGrid(sh, 0.64, 0.42, 8, 5, gr);
      box(g, 0.7, 0.07, 0.022, 0, y + 0.07, 0.22, gr);
      if (!o.bare && y < 1.2) stock(g, ZAIQA.slice(0, 3).concat(NOODLE), -0.24, 0.26, y + 0.02, 0.1, 2, 0.06, Math.floor(rnd() * 7));
    });
    contact(g, 1.2, 1.1);
    return o.noBake ? g : bake(g);
  }
  function standLifebuoy(o) {
    o = o || {};
    var g = new T.Group(), red = o.mat || M(0xd5141c, 0.28, 0.35);
    [-1, 1].forEach(function (s) {
      var x = s * 0.46;
      [-0.28, 0.28].forEach(function (z) { rod(g, V(x, 0, z), V(x, 1.5, z), 0.015, red); });
      tube(g, [V(x, 0.3, 0.28), V(x * 1.14, 0.9, 0.29), V(x * 1.08, 1.55, 0.2), V(x * 0.84, 1.92, -0.2), V(x * 0.84, 2.02, -0.24)], 0.014, red);
      rod(g, V(x * 0.84, 1.5, -0.24), V(x * 0.84, 2.02, -0.24), 0.015, red);
      rod(g, V(x, 0.12, -0.28), V(x, 0.12, 0.28), 0.015, red); rod(g, V(x, 1.5, -0.28), V(x, 1.5, 0.28), 0.015, red);
    });
    [-0.28, 0.28].forEach(function (z) { [0.12, 1.5].forEach(function (y) { rod(g, V(-0.46, y, z), V(0.46, y, z), 0.014, red); }); });
    var back = grp(g, 0, -0.28, 0, 0.82); wireGrid(back, 0.92, 1.36, 6, 3, red, 0.006);
    box(g, 0.82, 0.22, 0.03, 0, 1.9, -0.23, red); if (!o.bare) plane(g, 0.78, 0.18, P('s_life'), 0, 1.9, -0.213);
    [0.3, 0.95].forEach(function (y) {
      box(g, 0.92, 0.018, 0.56, 0, y, 0, red);
      if (o.bare) return;
      for (var t = 0; t < 2; t++) for (var i = -1; i <= 1; i++) for (var r = 0; r < 2; r++) carton(g, 'p_life', 0.27, 0.11, 0.24, i * 0.28, y + 0.012 + t * 0.112, 0.13 - r * 0.25);
      box(g, 0.88, 0.22, 0.015, 0, y + 0.1, 0.305, red); plane(g, 0.84, 0.19, P('s_world'), 0, y + 0.1, 0.314);
      [-1, 1].forEach(function (s) { for (var t = 0; t < 2; t++) carton(g, 'p_life', 0.2, 0.11, 0.4, s * 0.58, y + 0.02 + t * 0.112, 0); box(g, 0.22, 0.02, 0.44, s * 0.57, y + 0.005, 0, red); });
    });
    contact(g, 1.8, 1.2);
    return o.noBake ? g : bake(g);
  }

  /* ---------- people ---------- */
  var SKIN = [0xc68a66, 0xb77a55, 0xd5a07c, 0x9f6848];
  function capsule(p, r, len, m, x, y, z) { return mesh(p, new T.CapsuleGeometry(r, len, 4, 12), m, x, y, z); }
  function person(o) {
    o = o || {};
    var g = new T.Group(), skin = M(SKIN[(o.skin || 0) % 4], 0.6), top = M(o.shirt || 0x2f5d8a, 0.8), bot = M(o.pants || 0x2b2b30, 0.85), hair = M(o.hairColor || 0x17110e, 0.55), shoe = M(0x1d1816, 0.45);
    var hips = new T.Group(); hips.position.y = 0.92; g.add(hips);
    var body = new T.Group(); hips.add(body);
    var torso = capsule(body, 0.17, 0.3, top, 0, 0.27, 0); torso.scale.set(1.08, 1, 0.72);
    if (o.kameez) { var k = cyl(body, 0.175, 0.25, 0.56, 0, -0.14, 0, top, 18); k.scale.z = 0.72; }
    else { var w = capsule(body, 0.14, 0.04, bot, 0, 0.02, 0); w.scale.set(1.12, 1, 0.78); }
    cyl(body, 0.048, 0.055, 0.1, 0, 0.56, 0, skin);
    var head = new T.Group(); head.position.y = 0.71; body.add(head);
    ball(head, 0.112, 0, 0, 0, skin, 22).scale.set(0.92, 1.12, 0.98);
    [-1, 1].forEach(function (s) { ball(head, 0.011, s * 0.038, 0.012, 0.102, M(0x231a16, 0.3), 8); ball(head, 0.022, s * 0.103, -0.005, 0, skin, 8); box(head, 0.035, 0.008, 0.008, s * 0.038, 0.04, 0.104, hair); });
    ball(head, 0.017, 0, -0.022, 0.11, skin, 8); box(head, 0.042, 0.01, 0.006, 0, -0.058, 0.098, M(0x8e4a42, 0.5));
    var h = mesh(head, new T.SphereGeometry(0.12, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, 0.022, -0.006); h.rotation.x = -0.38; h.scale.set(0.97, 1.1, 1.04);
    if (o.female) { var d = mesh(head, new T.SphereGeometry(0.138, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), M(o.scarf || 0xa63d5b, 0.85), 0, 0.022, -0.02); d.rotation.x = -0.55; d.scale.set(0.98, 1.1, 1.06); capsule(body, 0.075, 0.34, M(o.scarf || 0xa63d5b, 0.85), 0, 0.3, -0.12).scale.set(1.8, 1, 0.45); }
    else if (o.beard) { ball(head, 0.07, 0, -0.072, 0.05, hair, 12).scale.set(1.15, 0.8, 0.9); }
    function limb(parent, x, y, l1, l2, r1, r2, m1, m2, end) {
      var a = new T.Group(); a.position.set(x, y, 0); parent.add(a);
      capsule(a, r1, l1 - r1, m1, 0, -l1 / 2, 0);
      var b = new T.Group(); b.position.y = -l1; a.add(b);
      capsule(b, r2, l2 - r2, m2, 0, -l2 / 2, 0);
      var e = new T.Group(); e.position.y = -l2; b.add(e); end(e);
      return { a: a, b: b, end: e };
    }
    var legs = [-1, 1].map(function (s) { return limb(hips, s * 0.088, -0.01, 0.43, 0.43, 0.075, 0.056, bot, bot, function (e) { rbox(e, 0.1, 0.075, 0.23, 0, -0.025, 0.05, shoe, 0.032); }); });
    var sleeve = o.kameez ? top : skin;
    var arms = [-1, 1].map(function (s) { var a = limb(body, s * 0.225, 0.45, 0.29, 0.27, 0.052, 0.038, top, sleeve, function (e) { ball(e, 0.038, 0, -0.025, 0, skin, 10).scale.set(0.8, 1.25, 0.95); }); a.a.rotation.z = s * 0.09; return a; });
    var blob = contact(g, 0.9, 0.9); blob.userData.live = true;
    [head, hips, body].forEach(function (n) { n.userData.live = false; });
    var rig = { g: g, hips: hips, body: body, head: head, legs: legs, arms: arms };
    /* merge the meshes of each joint so a whole crowd stays light */
    [head, legs[0].a, legs[0].b, legs[0].end, legs[1].a, legs[1].b, legs[1].end, arms[0].a, arms[0].b, arms[0].end, arms[1].a, arms[1].b, arms[1].end].forEach(function (j) { mergeOwn(j); });
    mergeOwn(body); 
    rig.walk = function (t, amt) {
      legs.forEach(function (l, i) { var s = Math.sin(t + i * Math.PI); l.a.rotation.x = s * 0.5 * amt; l.b.rotation.x = Math.max(0, -Math.cos(t + i * Math.PI)) * 0.75 * amt; });
      hips.position.y = 0.92 + Math.abs(Math.cos(t)) * 0.025 * amt;
      arms.forEach(function (a, i) { a.a.rotation.x = -Math.sin(t + i * Math.PI) * 0.4 * amt; a.b.rotation.x = -0.25 * amt - 0.1; });
    };
    rig.sit = function () { hips.position.y = 0.56; legs.forEach(function (l) { l.a.rotation.x = -1.5; l.b.rotation.x = 1.5; }); arms.forEach(function (a) { a.a.rotation.x = -0.45; a.b.rotation.x = -0.9; }); };
    return rig;
  }
  function mergeOwn(j) {
    var by = new Map();
    j.children.slice().forEach(function (o) {
      if (!o.isMesh || o.userData.live) return;
      o.updateMatrix(); var geo = o.geometry.clone().applyMatrix4(o.matrix); if (geo.index) geo = geo.toNonIndexed();
      if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(geo); j.remove(o);
    });
    by.forEach(function (list, m) { var o = new T.Mesh(T.mergeGeometries(list), m); o.castShadow = false; j.add(o); });
  }
  function cart() {
    var g = new T.Group(), c = chrome(), red = M(0xc4141b, 0.4);
    var top = [V(-0.27, 0.95, -0.34), V(0.27, 0.95, -0.34), V(0.31, 0.98, 0.42), V(-0.31, 0.98, 0.42)];
    var bot = [V(-0.22, 0.56, -0.3), V(0.22, 0.56, -0.3), V(0.24, 0.66, 0.34), V(-0.24, 0.66, 0.34)];
    for (var i = 0; i < 4; i++) {
      var a = top[i], b = top[(i + 1) % 4], c1 = bot[i], d = bot[(i + 1) % 4];
      rod(g, a, b, 0.012, c, 6); rod(g, c1, d, 0.008, c, 6);
      for (var k = 0; k <= 6; k++) rod(g, a.clone().lerp(b, k / 6), c1.clone().lerp(d, k / 6), 0.004, c, 4);
      rod(g, a.clone().lerp(c1, 0.5), b.clone().lerp(d, 0.5), 0.004, c, 4);
    }
    for (var q = 0; q <= 5; q++) rod(g, bot[0].clone().lerp(bot[1], q / 5), bot[3].clone().lerp(bot[2], q / 5), 0.004, c, 4);
    [-1, 1].forEach(function (s) {
      rod(g, V(s * 0.27, 0.95, -0.34), V(s * 0.3, 1.04, -0.47), 0.012, c);
      rod(g, V(s * 0.22, 0.56, -0.3), V(s * 0.25, 0.12, -0.32), 0.014, c); rod(g, V(s * 0.25, 0.12, -0.32), V(s * 0.25, 0.14, 0.36), 0.014, c); rod(g, V(s * 0.25, 0.14, 0.36), V(s * 0.23, 0.62, 0.25), 0.012, c);
      [-0.32, 0.36].forEach(function (z) { var w = cyl(g, 0.055, 0.055, 0.045, s * 0.25, 0.058, z, M(0x222225, 0.7), 14); w.rotation.z = Math.PI / 2; });
    });
    rod(g, V(-0.31, 1.04, -0.47), V(0.31, 1.04, -0.47), 0.022, red);
    contact(g, 0.95, 1.15);
    bake(g);
    g.userData.goods = [];
    for (var n = 0; n < 8; n++) { var a2 = ZAIQA[(n * 2) % ZAIQA.length]; var o = pack(g, a2[0], a2[1], a2[2] * 0.8, 0.08, -0.14 + (n % 3) * 0.14, 0.58 + Math.floor(n / 6) * 0.1, -0.2 + Math.floor(n / 3) * 0.2, 0, -0.5 + rnd() * 0.3); o.userData.live = true; o.visible = n < 3; g.userData.goods.push(o); }
    return g;
  }

  /* ---------- nature and seating ---------- */
  var leafTex = canvasTex(256, 256, function (g) {
    for (var i = 0; i < 46; i++) {
      var x = 30 + rnd() * 196, y = 30 + rnd() * 196, a = rnd() * 6.28, l = 20 + rnd() * 16;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = 'hsl(' + (82 + rnd() * 34) + ',' + (38 + rnd() * 25) + '%,' + (22 + rnd() * 22) + '%)';
      g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * 0.55, l, 0); g.quadraticCurveTo(0, l * 0.55, -l, 0); g.fill();
      g.strokeStyle = 'rgba(220,240,160,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l, 0); g.stroke(); g.restore();
    }
  });
  var barkTex = canvasTex(128, 256, function (g) {
    g.fillStyle = '#6b5340'; g.fillRect(0, 0, 128, 256);
    for (var i = 0; i < 500; i++) { g.strokeStyle = 'rgba(' + (rnd() > 0.5 ? '30,20,12,' : '170,140,110,') + (0.2 + rnd() * 0.5) + ')'; g.lineWidth = 1 + rnd() * 3; var x = rnd() * 128, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 8, y + 10 + rnd() * 40); g.stroke(); }
  }, 1, 2);
  var leafMat = new T.MeshStandardMaterial({ map: leafTex, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.75 });
  var wind = { value: 0 };
  function sway(m, amt) {
    m.onBeforeCompile = function (s) {
      s.uniforms.uTime = wind;
      s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 ip = instanceMatrix[3].xyz; float sw = sin(uTime*1.6 + ip.x*1.7 + ip.z*1.3);\ntransformed.x += sw * ' + amt.toFixed(3) + ' * (position.y + 0.5);\n#endif');
    };
    return m;
  }
  sway(leafMat, 0.09);
  function tree(s) {
    var g = new T.Group(), bark = mats.bark || (mats.bark = new T.MeshStandardMaterial({ map: barkTex, roughness: 1 })), tips = [];
    function branch(a, dir, len, r, depth) {
      var mid = a.clone().addScaledVector(dir, len * 0.5).add(V((rnd() - 0.5) * len * 0.18, 0, (rnd() - 0.5) * len * 0.18)), b = a.clone().addScaledVector(dir, len);
      [[a, mid, r, r * 0.82], [mid, b, r * 0.82, r * 0.64]].forEach(function (sg) {
        var d = sg[1].clone().sub(sg[0]), m = mesh(g, new T.CylinderGeometry(sg[3], sg[2], d.length() * 1.06, depth > 2 ? 12 : 6), bark);
        m.position.copy(sg[0]).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
      });
      if (depth <= 1) tips.push(b.clone(), mid.clone());
      if (depth <= 0) return;
      var n = depth > 2 ? 4 : 3, turn = rnd() * 6.28;
      for (var i = 0; i < n; i++) { var an = turn + i * 6.28 / n, nd = V(Math.cos(an) * 0.85, 0.35 + rnd() * 0.75, Math.sin(an) * 0.85).addScaledVector(dir, 0.45).normalize(); branch(i === n - 1 ? mid : b, nd, len * (0.68 + rnd() * 0.14), r * 0.52, depth - 1); }
    }
    branch(V(0, 0, 0), V(0.03, 1, 0).normalize(), 1.7 * s, 0.17 * s, 3);
    for (var f = 0; f < 6; f++) { var an = f * 1.05; var m = cyl(g, 0.02 * s, 0.09 * s, 0.55 * s, Math.cos(an) * 0.2 * s, 0.07 * s, Math.sin(an) * 0.2 * s, bark, 6); m.rotation.set(Math.sin(an) * 1.2, 0, -Math.cos(an) * 1.2); }
    var per = 16, inst = new T.InstancedMesh(new T.PlaneGeometry(0.62 * s, 0.62 * s), leafMat, tips.length * per), o = new T.Object3D(), c = new T.Color(), n = 0;
    tips.forEach(function (t) {
      for (var i = 0; i < per; i++) {
        o.position.set(t.x + (rnd() - 0.5) * 0.9 * s, t.y + (rnd() - 0.4) * 0.65 * s, t.z + (rnd() - 0.5) * 0.9 * s);
        o.rotation.set(rnd() * 3, rnd() * 6, rnd() * 3); o.scale.setScalar(0.7 + rnd() * 0.6); o.updateMatrix(); inst.setMatrixAt(n, o.matrix);
        var lt = 0.75 + rnd() * 0.5 + (o.position.y / (s * 7)); inst.setColorAt(n++, c.setRGB(lt * 0.95, lt, lt * 0.8));
      }
    });
    inst.castShadow = true; g.add(inst); contact(g, 3.6 * s, 3.6 * s);
    return bake(g);
  }
  function grass(areas, per) {
    var blade = new T.PlaneGeometry(0.035, 1, 1, 3); blade.translate(0, 0.5, 0);
    var p = blade.attributes.position; for (var i = 0; i < p.count; i++) { var y = p.getY(i); p.setX(i, p.getX(i) * (1 - y * 0.9)); p.setZ(i, y * y * 0.25); }
    blade.computeVertexNormals();
    var m = sway(new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, roughness: 0.85 }), 0.16);
    var total = 0; areas.forEach(function (a) { a.n = Math.floor((a[1] - a[0]) * (a[3] - a[2]) * per); total += a.n; });
    var inst = new T.InstancedMesh(blade, m, total), o = new T.Object3D(), c = new T.Color(), n = 0;
    areas.forEach(function (a) {
      for (var i = 0; i < a.n; i++) {
        o.position.set(a[0] + rnd() * (a[1] - a[0]), 0, a[2] + rnd() * (a[3] - a[2])); o.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6.3, (rnd() - 0.5) * 0.3); o.scale.set(1, 0.09 + rnd() * 0.15, 1); o.updateMatrix(); inst.setMatrixAt(n, o.matrix);
        inst.setColorAt(n++, c.setHSL(0.24 + rnd() * 0.07, 0.6 + rnd() * 0.25, 0.09 + rnd() * 0.13));
      }
    });
    inst.receiveShadow = true; return inst;
  }
  function tableSet() {
    var g = new T.Group(), red = M(0xd1261f, 0.35, 0.3), yl = M(0xf3c316, 0.4, 0.2);
    rbox(g, 0.9, 0.05, 0.72, 0, 0.75, 0, red, 0.015); box(g, 0.78, 0.008, 0.6, 0, 0.78, 0, yl); cyl(g, 0.045, 0.045, 0.72, 0, 0.37, 0, red); cyl(g, 0.22, 0.25, 0.04, 0, 0.02, 0, red, 24);
    [-1, 1].forEach(function (s) {
      var b = grp(g, 0, s * 0.72, s > 0 ? Math.PI : 0);
      for (var i = 0; i < 3; i++) rbox(b, 1.1, 0.035, 0.11, 0, 0.47, -0.12 + i * 0.125, yl, 0.012);
      for (var j = 0; j < 3; j++) { var sl = rbox(b, 1.1, 0.11, 0.032, 0, 0.66 + j * 0.135, -0.21 - j * 0.02, yl, 0.012); sl.rotation.x = -0.14; }
      [-0.48, 0.48].forEach(function (x) { rod(b, V(x, 0, 0.1), V(x, 0.46, 0.1), 0.025, red); rod(b, V(x, 0, -0.14), V(x, 0.46, -0.14), 0.025, red); rod(b, V(x, 0.46, -0.16), V(x, 1.0, -0.26), 0.022, red); rod(b, V(x, 0.45, -0.15), V(x, 0.45, 0.14), 0.022, red); });
    });
    contact(g, 1.9, 2.4);
    return bake(g);
  }
  function iceCream(kind) {
    var g = new T.Group();
    if (kind) { var c = cyl(g, 0.038, 0.004, 0.13, 0, 0, 0, M(0xc98a3f, 0.8), 14); c.position.y = 0; ball(g, 0.042, 0, 0.08, 0, M(0xf6ead2, 0.5), 14); ball(g, 0.024, 0, 0.11, 0, M(0x4a2414, 0.35), 10); }
    else { rbox(g, 0.062, 0.12, 0.035, 0, 0.07, 0, M(0x3d1d10, 0.25), 0.02); box(g, 0.014, 0.07, 0.008, 0, -0.02, 0, M(0xd8b980, 0.8)); }
    return g;
  }

  window.KIT = { V: V, M: M, P: P, tex: tex, rnd: rnd, canvasTex: canvasTex, textTex: textTex, noise: noise, mesh: mesh, box: box, rbox: rbox, plane: plane, cyl: cyl, ball: ball, rod: rod, tube: tube, grp: grp, sign: sign, contact: contact, bake: bake,
    pack: pack, stock: stock, bottle: bottle, carton: carton, ZAIQA: ZAIQA, gondolaVaseline: gondolaVaseline, gondolaSurf: gondolaSurf, gondolaKnorr: gondolaKnorr, zaiqaUnit: zaiqaUnit, zaiqaWall: zaiqaWall, postShelf: postShelf, podium: podium,
    standWalls: standWalls, standGreen: standGreen, standLifebuoy: standLifebuoy, person: person, cart: cart, tree: tree, grass: grass, tableSet: tableSet, iceCream: iceCream, wind: wind };
})();
