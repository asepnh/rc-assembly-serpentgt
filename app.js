{
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const view = $('view');
  let ok = !!(window.THREE && window.MODEL && THREE.OrbitControls);
  let renderer;
  if (ok) { try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { ok = false; } }
  if (!ok) { $('err').style.display = 'grid'; }
  else {
    const T = THREE;
    const { PARTS, STEPS, SECTIONS } = MODEL;
    const NAMES = window.NAMES;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    view.prepend(renderer.domElement);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(32, 1, 2, 6000);
    camera.position.set(400, 320, 460);
    const controls = new T.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 60;
    controls.maxDistance = 1600;

    scene.add(new T.HemisphereLight(0xffffff, 0x8a8478, 0.75));
    const sun = new T.DirectionalLight(0xffffff, 0.95);
    sun.position.set(220, 520, 260);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -360, right: 360, top: 360, bottom: -360, near: 50, far: 1400 });
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    const fill = new T.DirectionalLight(0xffffff, 0.35); fill.position.set(-300, 200, -260); scene.add(fill);
    const ground = new T.Mesh(new T.PlaneGeometry(3000, 3000), new T.ShadowMaterial({ opacity: 0.16 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -9; ground.receiveShadow = true; scene.add(ground);

    // per-part material clones so highlight/ghost don't leak
    PARTS.forEach((p) => {
      p.meshes = [];
      p.obj.traverse((o) => {
        if (o.isMesh) {
          o.material = o.material.clone();
          o.userData.pid = p.id;
          o.userData.b = { op: o.material.opacity, tr: o.material.transparent };
          p.meshes.push(o);
        }
      });
      p.t = 1; p.tt = 1; p.wait = 0; p.hl = 0;
      scene.add(p.obj);
    });
    const nameOf = (p) => p.note || NAMES[p.no] || p.no;

    // ---------- state ----------
    const S = { mode: 'steps', cur: 0, xs: 0.7, filter: 'all', labels: true, play: null, hover: -1 };
    const secOf = (id) => SECTIONS.find((s) => s.id === id);

    // ---------- camera tween ----------
    let tw = null;
    function goView(v, instant) {
      const aspect = view.clientWidth / Math.max(1, view.clientHeight);
      const d = v.d * Math.max(1, 1.25 / aspect);
      const t = new T.Vector3(...v.t);
      const p = t.clone().add(new T.Vector3(...v.dir).normalize().multiplyScalar(d));
      if (instant || reduce) { controls.target.copy(t); camera.position.copy(p); tw = null; return; }
      tw = { t0: performance.now(), a: controls.target.clone(), b: t, pa: camera.position.clone(), pb: p };
    }

    // ---------- UI ----------
    function chips() {
      const list = S.mode === 'explode' ? [{ id: 'all', title: 'Whole car' }, ...SECTIONS] : SECTIONS;
      const activeSec = S.mode === 'explode' ? S.filter : STEPS[S.cur].sec;
      $('chips').innerHTML = list.map((s) => `<button data-s="${esc(s.id)}" aria-current="${s.id === activeSec}">${esc(s.title.replace(/ \(.*\)/, ''))}</button>`).join('');
      const a = $('chips').querySelector('[aria-current=true]');
      if (a) a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    $('chips').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (S.mode === 'explode') { S.filter = b.dataset.s; applyExplode(true); }
      else goStep(secOf(b.dataset.s).first);
    });

    function partRows(ids) {
      const m = new Map();
      ids.forEach((id) => { const p = PARTS[id]; const k = p.no + '|' + nameOf(p); const r = m.get(k) || { no: p.no, name: nameOf(p), q: 0, ids: [] }; r.q++; r.ids.push(id); m.set(k, r); });
      return [...m.values()];
    }
    function renderList(ids) {
      const rows = partRows(ids);
      $('plist').innerHTML = rows.map((r) => `<tr data-ids="${r.ids.join(',')}"><td class="no">${esc(/^\d+$/.test(r.no) ? r.no : '—')}</td><td>${esc(r.name)}</td><td class="q">${r.q}</td></tr>`).join('');
    }
    $('plist').addEventListener('pointerover', (e) => { const tr = e.target.closest('tr'); setHover(tr ? tr.dataset.ids.split(',').map(Number) : []); });
    $('plist').addEventListener('pointerleave', () => setHover([]));
    let hoverIds = [];
    function setHover(ids) { hoverIds = ids; }

    function renderCard() {
      if (S.mode === 'steps') {
        const st = STEPS[S.cur], sc = secOf(st.sec);
        const inSec = STEPS.filter((x) => x.sec === st.sec);
        $('kick').innerHTML = `<b>${esc(sc.title)}</b><span>Step ${S.cur + 1} of ${STEPS.length} · ${inSec.indexOf(st) + 1}/${inSec.length} in section · manual p.${sc.page}</span>`;
        $('title').textContent = st.title;
        $('text').textContent = st.text;
        renderList(st.parts);
        $('prog').style.width = ((S.cur + 1) / STEPS.length) * 100 + '%';
        $('bPrev').disabled = S.cur === 0;
        $('bNext').disabled = S.cur === STEPS.length - 1;
      } else {
        const sc = S.filter === 'all' ? null : secOf(S.filter);
        const ids = PARTS.filter((p) => !sc || p.sec === sc.id).map((p) => p.id);
        $('kick').innerHTML = `<b>Exploded view</b><span>${ids.length} parts${sc ? ' · manual p.' + sc.page : ''}</span>`;
        $('title').textContent = sc ? sc.title : 'Whole car';
        $('text').textContent = 'Drag the Explode slider to pull the parts apart along their assembly direction. Tap a section above to isolate it, or tap any part in 3D to identify it.';
        renderList(ids);
        $('prog').style.width = '100%';
      }
      chips();
      $('bManual').textContent = 'Manual p.' + currentPage();
    }
    const currentPage = () => (S.mode === 'steps' ? secOf(STEPS[S.cur].sec).page : S.filter === 'all' ? 14 : secOf(S.filter).page);

    // ---------- step logic ----------
    function applySteps(animate) {
      const cur = S.cur;
      PARTS.forEach((p) => {
        p.ghost = false;
        if (p.step < cur) { p.obj.visible = true; p.tt = 0; if (!animate) p.t = 0; p.hl = 0; }
        else if (p.step === cur) {
          p.obj.visible = true; p.tt = 0; p.hl = 1;
          if (animate) { p.t = 1; p.wait = reduce ? 0 : 0.25 + STEPS[cur].parts.indexOf(p.id) * 0.05; } else p.t = 0;
        } else { p.obj.visible = false; p.t = 1; p.tt = 1; p.hl = 0; }
      });
    }
    function goStep(i, instant) {
      S.cur = Math.max(0, Math.min(STEPS.length - 1, i));
      applySteps(!instant);
      const st = STEPS[S.cur];
      const prevView = goStep.lastView;
      if (st.view !== prevView || instant) goView(st.view, instant);
      goStep.lastView = st.view;
      renderCard();
      $('pick').style.display = 'none';
      try { history.replaceState(null, '', '#step-' + (S.cur + 1)); } catch (e) {}
    }
    function applyExplode(refocus) {
      PARTS.forEach((p) => {
        p.obj.visible = true; p.hl = 0; p.wait = 0;
        const inF = S.filter === 'all' || p.sec === S.filter;
        p.ghost = !inF;
        p.tt = inF ? S.xs : 0;
      });
      if (refocus) {
        const sc = S.filter === 'all' ? null : secOf(S.filter);
        goView(sc ? { ...sc.view, d: sc.view.d * 1.45 } : { t: [0, 40, 0], d: 680, dir: [0.8, 0.8, 1] });
      }
      renderCard();
    }
    function setMode(m) {
      S.mode = m; stopPlay();
      $('mSteps').setAttribute('aria-pressed', m === 'steps');
      $('mExp').setAttribute('aria-pressed', m === 'explode');
      $('xpanel').style.display = m === 'explode' ? 'flex' : 'none';
      document.querySelector('.nav').style.display = m === 'steps' ? 'flex' : 'none';
      if (m === 'steps') { goStep.lastView = null; goStep(S.cur); } else applyExplode(true);
    }
    $('mSteps').onclick = () => setMode('steps');
    $('mExp').onclick = () => setMode('explode');
    $('xs').oninput = (e) => { S.xs = e.target.value / 100; applyExplode(false); };
    $('bReset').onclick = () => applyExplode(true);
    $('bPrev').onclick = () => { stopPlay(); goStep(S.cur - 1); };
    $('bNext').onclick = () => { stopPlay(); goStep(S.cur + 1); };
    function stopPlay() { if (S.play) { clearInterval(S.play); S.play = null; $('bPlay').textContent = 'Play'; } }
    $('bPlay').onclick = () => {
      if (S.play) return stopPlay();
      if (S.cur === STEPS.length - 1) goStep(0);
      $('bPlay').textContent = 'Pause';
      S.play = setInterval(() => { if (S.cur >= STEPS.length - 1) return stopPlay(); goStep(S.cur + 1); }, 3200);
    };
    $('bLabels').onclick = () => { S.labels = !S.labels; $('bLabels').textContent = S.labels ? 'Labels on' : 'Labels off'; $('bLabels').setAttribute('aria-pressed', S.labels); };
    $('bManual').onclick = () => { const pg = currentPage(); $('dlgImg').src = 'manual/p-' + pg + '.jpg'; $('dlgT').textContent = 'Manual page ' + pg; $('dlg').showModal(); };
    $('dlgX').onclick = () => $('dlg').close();
    $('dlg').addEventListener('click', (e) => { if (e.target === $('dlg')) $('dlg').close(); });
    addEventListener('keydown', (e) => {
      if (e.target.closest('input,textarea') || $('dlg').open || S.mode !== 'steps') return;
      if (e.key === 'ArrowRight') { stopPlay(); goStep(S.cur + 1); }
      else if (e.key === 'ArrowLeft') { stopPlay(); goStep(S.cur - 1); }
    });

    // ---------- picking ----------
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    let down = null, picked = -1;
    renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    renderer.domElement.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(PARTS.filter((p) => p.obj.visible && !p.ghost).flatMap((p) => p.meshes), false);
      if (!hits.length) { picked = -1; $('pick').style.display = 'none'; return; }
      const p = PARTS[hits[0].object.userData.pid];
      picked = p.id;
      const st = STEPS[p.step];
      $('pick').innerHTML = `<b>${esc(/^\d+$/.test(p.no) ? p.no : 'Part')}</b> · ${esc(nameOf(p))}<br><span style="color:var(--mute)">Fitted in step ${p.step + 1}: ${esc(st.title)}</span><br><button class="btn" id="pgo">Go to step ${p.step + 1}</button>`;
      $('pick').style.display = 'block';
      $('pgo').onclick = () => { if (S.mode !== 'steps') setMode('steps'); goStep(p.step); };
    });

    // ---------- labels ----------
    const lbLayer = $('labels');
    const box3 = new T.Box3(), v3 = new T.Vector3();
    function labelTargets() {
      if (!S.labels) return [];
      let ids;
      if (S.mode === 'steps') ids = STEPS[S.cur].parts;
      else if (S.filter !== 'all') ids = PARTS.filter((p) => p.sec === S.filter).map((p) => p.id);
      else return [];
      const seen = new Set(), out = [];
      ids.forEach((id) => { const p = PARTS[id]; if (!/^\d+$/.test(p.no) || seen.has(p.no)) return; seen.add(p.no); out.push(p); });
      return out.slice(0, 40);
    }
    function drawLabels() {
      const L = labelTargets();
      while (lbLayer.children.length < L.length) { const d = document.createElement('div'); d.className = 'lb'; lbLayer.appendChild(d); }
      [...lbLayer.children].forEach((d, i) => {
        const p = L[i];
        if (!p || !p.obj.visible) { d.style.display = 'none'; return; }
        box3.setFromObject(p.obj); box3.getCenter(v3); v3.y = box3.max.y;
        v3.project(camera);
        if (v3.z > 1) { d.style.display = 'none'; return; }
        d.style.display = 'block';
        d.textContent = p.no;
        d.style.left = ((v3.x + 1) / 2) * view.clientWidth + 'px';
        d.style.top = ((1 - v3.y) / 2) * view.clientHeight + 'px';
      });
    }

    // ---------- render loop ----------
    const orange = new T.Color(0xe8772e), blue = new T.Color(0x2f7bff), black = new T.Color(0);
    let last = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      try { tick(now); } catch (err) { console.error('[assembly]', err); }
    }
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (tw) {
        const k = Math.min(1, (now - tw.t0) / 900), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
        controls.target.lerpVectors(tw.a, tw.b, e);
        camera.position.lerpVectors(tw.pa, tw.pb, e);
        if (k >= 1) tw = null;
      }
      controls.update();
      const pulse = 0.5 + 0.5 * Math.sin(now / 260);
      PARTS.forEach((p) => {
        if (!p.obj.visible) return;
        if (p.wait > 0) p.wait -= dt;
        else p.t += (p.tt - p.t) * Math.min(1, dt * (reduce ? 60 : 4.2));
        if (Math.abs(p.t - p.tt) < 0.001) p.t = p.tt;
        p.obj.position.copy(p.base).addScaledVector(p.ex, p.t);
        const hov = hoverIds.includes(p.id) || picked === p.id;
        const em = hov ? blue : p.hl ? orange : black;
        const amt = hov ? 0.55 : p.hl ? (p.t > 0.02 ? 0.45 : 0.18 + 0.12 * pulse) : 0;
        p.meshes.forEach((m) => {
          if (m.material.emissive) m.material.emissive.copy(em).multiplyScalar(amt);
          const g = p.ghost;
          m.material.transparent = g || m.userData.b.tr;
          m.material.opacity = g ? 0.1 : m.userData.b.op;
          m.material.depthWrite = !g;
          m.castShadow = !g;
        });
      });
      renderer.render(scene, camera);
      drawLabels();
    }
    const ro = new ResizeObserver(() => {
      const w = view.clientWidth, h = view.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    });
    ro.observe(view);

    // ---------- start ----------
    const m = /^#step-(\d+)$/.exec(location.hash);
    goStep(m ? +m[1] - 1 : 0, true);
    addEventListener('hashchange', () => { const k = /^#step-(\d+)$/.exec(location.hash); if (k && +k[1] - 1 !== S.cur) goStep(+k[1] - 1); });
    requestAnimationFrame(frame);
    window.__app = { S, goStep, setMode, PARTS, STEPS };
  }
}
