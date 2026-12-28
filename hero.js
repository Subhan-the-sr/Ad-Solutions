/* Home: a 3D gallery. Giant word sits behind each exhibit (depth layering), lit like a product commercial. */
(function () {
  var stage = document.getElementById('stage');
  if (!stage || stage.dataset.world !== 'hero') return;
  var T = THREE, K = KIT, V = K.V, M = K.M, box = K.box, cyl = K.cyl, grp = K.grp, hero = stage.closest('.hero');
  var renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { hero.classList.add('nogl'); return; }
  var coarse = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  stage.appendChild(renderer.domElement);
  var scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 0.1, 100), GAP = 28;
  scene.environment = new T.PMREMGenerator(renderer).fromScene(new T.RoomEnvironment(renderer), 0.04).texture;
  scene.background = new T.Color(0x140b20); scene.fog = new T.Fog(0x140b20, 18, 34);
  scene.add(new T.HemisphereLight(0xffffff, 0x2a1a3a, 0.35));

  var booth = K.booth();
  var SLIDES = [
    { word: 'KIOSKS', bg: 0xd3121b, href: 'kiosks.html', make: function () { var g = new T.Group(); var k = K.wallsKiosk(); k.scale.setScalar(0.98); g.add(k); return g; }, h: 3.4, r: 3.0, spin: 0.38 },
    { word: 'SHELVES', bg: 0xf2a137, href: 'store.html', make: function () { var g = new T.Group(); [[K.gondolaSurf, -1.55, 0.3], [K.gondolaKnorr, 0, -0.1], [K.gondolaVaseline, 1.65, -0.3]].forEach(function (a) { var o = a[0](); o.position.x = a[1]; o.rotation.y = a[2]; g.add(o); }); return g; }, h: 2.7, r: 3.0, spin: 0 },
    { word: 'POWDER COAT', bg: 0x1769c8, href: 'workshop.html#powder', make: function () { var g = new T.Group(); booth.g.position.set(-0.45, 0, 0); g.add(booth.g); return g; }, h: 3.6, r: 3.5, spin: -0.12 },
    { word: 'STANDS', bg: 0x7f4a9e, href: 'workshop.html#stands', make: function () { var g = new T.Group(); [[K.standGreen, -1.75, 0.45], [K.standWalls, 0, 0.55], [K.standLifebuoy, 1.8, -0.35]].forEach(function (a) { var o = a[0](); o.position.x = a[1]; o.rotation.y = a[2]; g.add(o); }); return g; }, h: 2.6, r: 3.1, spin: 0.15 }
  ];
  SLIDES.forEach(function (s, i) {
    var x = i * GAP, col = new T.Color(s.bg);
    /* colour-blocked wall with the oversized word */
    var wall = new T.Mesh(new T.PlaneGeometry(GAP, 16), new T.MeshBasicMaterial({ color: col.clone().multiplyScalar(0.62), fog: false, toneMapped: false })); wall.position.set(x, 6, -6); scene.add(wall);
    var block = new T.Mesh(new T.PlaneGeometry(6.4, 16), new T.MeshBasicMaterial({ color: col, fog: false, toneMapped: false })); block.position.set(x, 6, -5.98); scene.add(block);
    var tx = K.textTex(s.word, null, '#ffffff', 2048, 620);
    var word = new T.Mesh(new T.PlaneGeometry(11.6, 3.5), new T.MeshBasicMaterial({ map: tx, transparent: true, fog: false, toneMapped: false })); word.position.set(x, 3.35, -5.5); scene.add(word); s.wordMesh = word;
    var floor = new T.Mesh(new T.PlaneGeometry(GAP, 24), new T.MeshStandardMaterial({ color: col.clone().multiplyScalar(0.22), roughness: 0.18, metalness: 0.55 })); floor.rotation.x = -Math.PI / 2; floor.position.set(x, 0, 6); floor.receiveShadow = true; scene.add(floor);
    cyl(scene, s.r, s.r + 0.12, 0.22, x, 0.11, 0, M(0x1c1424, 0.25, 0.7), 64);
    var ring = new T.Mesh(new T.TorusGeometry(s.r + 0.02, 0.028, 8, 96), new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.22, 0); scene.add(ring);
    var o = s.make(); o.position.set(x, 0.22, 0); scene.add(o); s.obj = o;
    var sp = new T.SpotLight(0xfff0dc, 190, 26, 0.52, 0.55, 1.7); sp.position.set(x + 3.5, 8, 6); sp.target.position.set(x, 0.8, 0); sp.castShadow = i < 2 || !coarse; sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -0.0005; sp.shadow.normalBias = 0.02; scene.add(sp, sp.target);
    var rim = new T.SpotLight(col.clone().lerp(new T.Color(0xffffff), 0.45), 150, 22, 0.7, 0.6, 1.7); rim.position.set(x - 5, 5, -3.5); rim.target.position.set(x, 1.2, 0); scene.add(rim, rim.target);
  });

  var idx = 0, camX = 0, since = 0, user = 0, drag = null, active = true;
  var dots = hero.querySelectorAll('.dots button'), name = hero.querySelector('.now');
  function show(i) {
    idx = (i + SLIDES.length) % SLIDES.length; since = 0; user = 0;
    dots.forEach(function (d, n) { d.setAttribute('aria-pressed', n === idx); });
    name.href = SLIDES[idx].href;
  }
  dots.forEach(function (d, n) { d.onclick = function () { show(n); }; });
  var el = renderer.domElement; el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, sx: e.clientX }; });
  addEventListener('pointerup', function () { drag = null; });
  addEventListener('pointercancel', function () { drag = null; });
  el.addEventListener('pointermove', function (e) { if (drag) { user += (e.clientX - drag.x) * 0.008; drag.x = e.clientX; since = 0; } });

  var W = 1, H = 1;
  function size() { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  addEventListener('resize', size); size();
  new IntersectionObserver(function (e) { active = e[0].isIntersecting; }).observe(stage);
  var clock = new T.Clock(), time = 0;
  function tick() {
    requestAnimationFrame(tick);
    var dt = Math.min(clock.getDelta(), 0.05); time += dt;
    if (!active) return;
    if (!document.body.classList.contains('loading')) since += dt;
    if (since > 6 && !calm && !drag) show(idx + 1);
    var tall = cam.aspect < 0.9, s = SLIDES[idx];
    camX += (idx * GAP - camX) * Math.min(1, dt * 3.2);
    var sc = Math.min(1, scrollY / Math.max(1, H));
    /* frame each exhibit; wide screens keep it right of the headline */
    var dist = tall ? (s.r * 2.1) / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect) : 12.4;
    var shift = tall ? 0 : -1.7;
    cam.position.set(camX + shift + Math.sin(time * 0.25) * (calm ? 0 : 0.45), 2.9 + sc * 2.2 + (tall ? 1 : 0), dist - sc * 1.5);
    cam.lookAt(camX + shift, tall ? 1.55 : 1.85 - sc * 0.6, 0);
    SLIDES.forEach(function (sl, i) {
      sl.wordMesh.position.y = (cam.aspect < 0.9 ? 5.2 : 5.0) + sc * 1.8;
      var w = cam.aspect < 0.9 ? 0.55 : 1.12; sl.wordMesh.scale.set(w, w, 1);
      sl.obj.rotation.y = sl.spin + (calm ? 0 : Math.sin(time * 0.5 + i) * 0.22) + (i === idx ? user : 0);
    });
    booth.update(time);
    renderer.render(scene, cam);
  }
  window.__hero = { show: show };
  show(0); tick();
})();
