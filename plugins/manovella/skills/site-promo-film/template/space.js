/*
 * space.js — a 3D shot inside a film: a model, a camera and lights, drawn by seek(t) with three.js
 * and laid on the film's canvas like any other layer. For a physical product or a hero object; a
 * product's UI is still rebuilt as vector (parts.js), never shown as a model of a screen.
 *
 * A CLASSIC script, after three.js and film.js. A page that has no 3D loads none of this:
 *   <script src="three/three.min.js"></script>     three.js r187 as one classic script (MIT; LICENSE beside it)
 *   <script src="film.js"></script> <script src="space.js"></script>
 *   <script src="models/acme.glb.js"></script>     the model, as a script: a page from file:// fetches nothing
 *                                                  (scripts/blender.mjs prepare writes it beside the .glb)
 *
 *   const SHOT = SPACE.shot({ W, H, rig: 'auto', tone: LOOK.tone, accent: C.accent })
 *   const pod = await SHOT.load('models/acme.glb')            before frame 0, in window.ready
 *   const CAM = SPACE.orbit([[1, 140, 22, 2.4, 0.7, 0.9], …], { yaw: 28, pitch: 14, dist: 2.9 })
 *   // in seek(t), after the backdrop and before the headlines:
 *   pod.turn(360 * FILM.spr(t, 1, 0.5, 1));                   everything that moves is set from t, every frame
 *   pod.pose('Dial', t - 4);                                  the glTF's own animation, at a time
 *   SHOT.draw(ctx, CAM(t));                                   render, and lay it on the frame
 *
 * SPACE.shot(o) → SHOT      o: W, H (the frame); rig 'auto' | 'daylight' | 'studio' | 'soft' (below); tone
 *                           'light' | 'dark' (what 'auto' reads: LOOK.tone); accent [r, g, b] (the studio rig's
 *                           rim light); floor (true: a ground at y = 0 that shows only the shadow), shadow
 *                           (its opacity, 0-1), exposure (1), env (the room light's strength, by rig)
 *   SHOT.load(url, o) → Promise<model>   a .glb, taken by its file name from the script that holds it (as often as
 *                           it is loaded: every load is a model of its own), else fetched (a page served over http). o.fit (1): its longest side in scene units; o.ground (true):
 *                           stood on y = 0 and centred on the vertical axis (false: centred in height too)
 *   SHOT.add(object)        a three.js object of your own (THREE.Mesh…), into the scene
 *   SHOT.draw(ctx, pose, o) the scene through `pose`, onto ctx. o.alpha (1), o.shift [x, y] px: the whole
 *                           picture moved on the frame as a lens shift (the model beside a headline), with
 *                           no change of perspective
 *   SHOT.box(model, pose, o) → [x, y, w, h]   where the model is on the frame, in px, turned as it is now (its
 *                           bounds as loaded, through the camera; o.shift as for draw): PROMO_META.box, which
 *                           layoutcheck.mjs sizes, and the box of FILM.mark, which keeps the headlines off it
 *   SHOT.project(p, pose) → [x, y, depth]   where a point of the scene [x, y, z] lands on the frame, in px:
 *                           for a label, a line or a cursor that points at a part (depth > 1: behind the camera's far side)
 *   SHOT.scene, SHOT.camera, SHOT.lights { key, fill, rim }, SHOT.renderer      three.js's own, to go further
 * model                     .object (the pivot the page turns and moves), .size [w, h, d], .clips { name: seconds }
 *   model.turn(deg)         about the vertical axis: a turntable is model.turn(360 * t / period)
 *   model.pose(name, s, o)  the model's whole animated state: its animation `name` at s seconds, held at either
 *                           end (o.loop: wrapped round), and everything any other animation moves back where
 *                           the model was loaded. Several at once: model.pose({ Dial: 1.2, Lid: 0.4 }); none:
 *                           model.pose(). So a frame never shows what a clip posed on another frame left behind
 *   model.tint(name, rgb)   the material called `name` in a colour, its glow with it: the brand's accent
 *   model.part(name)        a named node of the model (THREE.Object3D), to move by hand or to point at
 * SPACE.orbit(keys, home) → (t) => pose   a camera on springs, like FILM.camera: keys [[t, yaw, pitch, dist, f, z], …]
 *                           (degrees; dist in scene units, its log on the spring), home { yaw, pitch, dist }
 *                           plus whatever else a pose takes, passed through
 * pose                      { yaw, pitch, dist, fov: 30, target: [0, h/2, 0], roll: 0 }: yaw 0 is the model's
 *                           front, positive round to its right; pitch up from the horizon; fov vertical.
 *                           scripts/blender.mjs render --pose takes the same four numbers.
 * SPACE.sequence(name) → Promise<seq>   a hero shot rendered by blender.mjs (<script src="<name>/sequence.js">
 *                           first): seq.draw(ctx, t, { x, y, w, h, loop, alpha }) draws frame floor(t × fps) in
 *                           ctx's transform, seq.duration its seconds. Its motion blur is Blender's, inside
 *                           each picture: render it at the film's fps and shutter. In a video render give it
 *                           the frame's own moment, seq.draw(ctx, (opts.frame ?? t) - t0, …): with a shutter
 *                           that opens before the frame (SHUTTER_PHASE) the subframes' own times fall in two
 *                           pictures, each already blurred by Blender, and the blend would show both; t
 *                           still places and fades it. SPACE.sequence(name, { dir: 'shots/hero/' }) when its
 *                           folder is not <name>/ beside the page. Every frame is loaded up front: Chrome keeps
 *                           them as PNGs and decodes on the draw, so a page holds 192 MB with 60 frames of
 *                           1920x1080 and 464 MB with 240 (about 1.5 MB a frame over the page's own 100 MB),
 *                           flat however often it plays; a window of frames or decoding ahead measured worse
 *                           (up to 400 MB and an async seek; 670 to 800 MB).
 * SPACE.gpu()               what draws WebGL here, as the browser names it (a GPU, or SwiftShader in software)
 *
 * How it stays a film:
 * - Deterministic: nothing here reads a clock or a random number. three.js's scene is state, so the rule
 *   is the page's: set from t, on every frame, everything that moves (model.turn, model.pose, a part's
 *   rotation). Two seeks of one t are then one picture, on every worker. A model's animations are read
 *   straight off their keyframes at the time given, with no mixer keeping a state between frames.
 * - The engine's motion blur and antialias: each of render.mjs's subframes is one draw at its own
 *   moment, so a turning model blurs as a moving card does; and the subframe's subpixel jitter goes into
 *   the 3D camera (a view offset), not into the blit, so edges in a slow orbit do not shimmer. MSAA is
 *   on as well, for stills and previews, which have one sample.
 * - Looks and transitions: the 3D layer is premultiplied alpha over whatever the look drew; in a
 *   timeline scene it is drawn into that scene's buffer, so every transition carries it.
 * - One WebGL context a page, whatever the number of shots and of their sizes (Chrome keeps 16 a page,
 *   and render.mjs fails a capture whose page lost one): every SPACE.shot draws with the one renderer,
 *   sized to the shot being drawn.
 * - Colour: sRGB out, Khronos PBR Neutral tone mapping (a brand colour stays that colour; ACES shifts it).
 * - Light, by look. 'daylight': a soft room, a key from the upper left, a light shadow: for a light
 *   backdrop. 'studio': a dim room, a hard key, a rim in the accent from behind: for a dark one. 'soft':
 *   the room alone, nearly shadowless. 'auto' is daylight on a light tone and studio on a dark one.
 * - A preview's share: ?gl=0.5 (the Studio's) renders at that share of the pixels, as fx.js's WebGL
 *   backdrops do. A film's URL has none.
 * - The film without its 3D: #space=off in the page's address (PAGE='space.html#space=off') draws no
 *   shot at all, everything else as it is. For an A/B, and for a check that the model is in the picture.
 *
 * Measured on the demo, space.html (1920x1080, an M1 Max, Chrome 158): the same frame after other frames
 * is the same file; half a second at full quality (30 frames of 16 subframes, 3 workers) took 39 to 41 s,
 * twice the same file to the byte; loopcheck is inf, on CI's Linux and Windows runners too. What a
 * subframe costs, on a GPU and in software, is in render.mjs's header (GL=software).
 */
(function () {
  'use strict';
  const need = () => { if (!window.THREE) throw new Error('space: three.js is not loaded: <script src="three/three.min.js"></script> before space.js'); return window.THREE; };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const RAD = Math.PI / 180;
  // a preview's share of the frame's pixels (the Studio's ?gl=), as in fx.js
  const GL_SHARE = (() => { try { const q = Number(new URLSearchParams(location.search).get('gl')); return q >= 0.25 && q < 1 ? q : 1; } catch { return 1; } })();
  // #space=off: the film without its 3D layer
  const OFF = (() => { try { return new URLSearchParams(location.hash.slice(1)).get('space') === 'off'; } catch { return false; } })();

  const RIGS = {
    //          room   key                                     fill   rim   shadow
    daylight: { env: 0.7, key: 1.6, keyAt: [-2.6, 4.2, 3.2], fill: 0.2, rim: 0.0, shadow: 0.28 },
    studio: { env: 0.42, key: 3.4, keyAt: [-3.0, 4.0, 2.4], fill: 0.0, rim: 3.2, shadow: 0.5 },
    soft: { env: 1.3, key: 0.7, keyAt: [-2.0, 5.0, 2.0], fill: 0.5, rim: 0.0, shadow: 0.14 },
  };

  // ---------------------------------------------------------------- one renderer a page
  // Shots of any number of sizes draw with it, resized when the shot being drawn is of another size than
  // the last: a renderer a size was a WebGL context a size, and a page with seventeen sizes lost its first.
  let ONE = null;
  function renderer() {
    if (ONE) return ONE;
    const THREE = need();
    const cv = document.createElement('canvas');
    let gl;
    try { gl = new THREE.WebGLRenderer({ canvas: cv, alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); }
    catch (e) { throw new Error(`space: a 3D shot draws with WebGL2, which this browser does not offer here (${e.message})`); }
    gl.setPixelRatio(1);
    gl.setClearColor(0x000000, 0);
    gl.outputColorSpace = THREE.SRGBColorSpace;
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    // the room: three's own procedural studio, baked once into a prefiltered map. No file, no clock.
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    pm.dispose();
    ONE = { gl, cv, env, w: 0, h: 0 };
    return ONE;
  }
  /** The renderer at a shot's size (a preview's share of it): only when it is not there already. */
  function sized(R, W, H) {
    const w = Math.round(W * GL_SHARE), h = Math.round(H * GL_SHARE);
    if (R.w !== w || R.h !== h) { R.gl.setSize(w, h, false); R.w = w; R.h = h; }
  }
  function gpu() {
    // the shots' own context when there is one: a context made to ask would be one more of the page's sixteen
    const c = ONE ? ONE.gl.getContext() : document.createElement('canvas').getContext('webgl2');
    if (!c) return 'no WebGL2';
    const x = c.getExtension('WEBGL_debug_renderer_info');
    return x ? c.getParameter(x.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER);
  }

  // ---------------------------------------------------------------- a model
  const bytesOf = (b64) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  // A model's bytes, by its file name: the script's text is decoded once and let go, the bytes kept, so
  // a second shot can load the same model (deleted with the text, its load failed at window.ready).
  const BYTES = new Map();
  async function glbBytes(url) {
    const name = url.split(/[\\/]/).pop().split(/[?#]/)[0];
    const held = (window.SPACE_ASSETS || {})[name];
    if (held) { BYTES.set(name, bytesOf(held)); delete window.SPACE_ASSETS[name]; }
    if (BYTES.has(name)) return BYTES.get(name);
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${r.status}`);
      return await r.arrayBuffer();
    } catch (e) {
      throw new Error(`space: ${url} could not be loaded (${e.message}). A page opened from disk cannot fetch a file: load the model as a script, <script src="${url}.js"></script> (scripts/blender.mjs prepare or embed writes it), before this runs`);
    }
  }
  function wrapModel(THREE, gltf, o) {
    const inner = gltf.scene, pivot = new THREE.Group();
    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const k = (o.fit ?? 1) / Math.max(size.x, size.y, size.z, 1e-9);
    inner.scale.multiplyScalar(k);
    inner.position.sub(new THREE.Vector3(mid.x, o.ground === false ? mid.y : box.min.y, mid.z).multiplyScalar(k));
    pivot.add(inner);
    inner.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
    // A clip is read straight off its keyframes at the time asked: a track's interpolant, a pure function of
    // time. (three's AnimationMixer keeps what it last wrote and writes again only when that changes, so a
    // pose depended on the frames drawn before it.) base: where everything a clip moves stood at load.
    const clips = {}, tracks = {}, base = new Map();
    for (const c of gltf.animations || []) {
      clips[c.name] = c.duration;
      tracks[c.name] = [];
      for (const tr of c.tracks) {
        const dot = tr.name.lastIndexOf('.'), who = tr.name.slice(0, dot), prop = tr.name.slice(dot + 1);
        const node = inner.getObjectByName(who) || inner.getObjectByProperty('uuid', who);
        if (!node || node[prop] == null) continue; // a track for something the file does not hold
        if (!base.has(tr.name)) base.set(tr.name, { node, prop, value: Array.isArray(node[prop]) ? node[prop].slice() : node[prop].clone() });
        tracks[c.name].push({ node, prop, interp: tr.createInterpolant() });
      }
    }
    const put = (node, prop, v) => { const to = node[prop]; if (Array.isArray(to)) for (let i = 0; i < to.length; i++) to[i] = v[i]; else to.fromArray(v); };
    const rest = () => { for (const b of base.values()) { if (Array.isArray(b.value)) put(b.node, b.prop, b.value); else b.node[b.prop].copy(b.value); } };
    const materials = () => { const out = new Map(); inner.traverse((n) => { for (const m of [].concat(n.material || [])) out.set(m.name, m); }); return out; };
    const bounds = new THREE.Box3().setFromObject(pivot); // as loaded, in the pivot's own space: what SHOT.box turns with it
    return {
      object: pivot, scene: inner, size: [size.x * k, size.y * k, size.z * k], clips, bounds,
      turn(deg) { pivot.rotation.y = deg * RAD; return this; },
      pose(what, s, opt) {
        const named = typeof what === 'string', set = named ? { [what]: s } : what || {}, { loop = false } = (named ? opt : s) || {};
        for (const name of Object.keys(set)) if (!tracks[name]) throw new Error(`space: the model has no animation '${name}' (${Object.keys(clips).join(', ') || 'none'})`);
        rest(); // first where the model was loaded, then the clips named: nothing of the frame before is left
        for (const [name, at] of Object.entries(set)) {
          const d = clips[name], time = loop ? ((at % d) + d) % d : clamp(at, 0, d);
          for (const tr of tracks[name]) put(tr.node, tr.prop, tr.interp.evaluate(time));
        }
        return this;
      },
      tint(name, rgb) {
        const m = materials().get(name);
        if (!m) throw new Error(`space: the model has no material '${name}' (${[...materials().keys()].join(', ')})`);
        m.color.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
        if (m.emissive && m.emissive.getHex() !== 0) m.emissive.copy(m.color);
        return this;
      },
      part(name) {
        const n = inner.getObjectByName(name) || inner.getObjectByName(name.replace(/ /g, '_')); // glTF names lose their spaces
        if (!n) { const all = []; inner.traverse((x) => x.name && all.push(x.name)); throw new Error(`space: the model has no part '${name}' (${all.join(', ')})`); }
        return n;
      },
    };
  }

  // ---------------------------------------------------------------- a shot
  function shot(o = {}) {
    const THREE = need();
    const { W, H } = o;
    if (!(W > 0 && H > 0)) throw new Error('space: SPACE.shot({ W, H }) needs the frame\'s size');
    const R = renderer();
    const name = !o.rig || o.rig === 'auto' ? (o.tone === 'dark' ? 'studio' : 'daylight') : o.rig;
    const rig = RIGS[name];
    if (!rig) throw new Error(`space: no rig '${o.rig}' (auto, ${Object.keys(RIGS).join(', ')})`);
    const scene = new THREE.Scene();
    scene.environment = R.env;
    scene.environmentIntensity = o.env ?? rig.env;
    const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 200);
    const key = new THREE.DirectionalLight(0xffffff, rig.key);
    key.position.set(...rig.keyAt);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera; sc.left = -1.8; sc.right = 1.8; sc.top = 1.8; sc.bottom = -1.8; sc.near = 0.5; sc.far = 14;
    key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.012;
    const fill = new THREE.DirectionalLight(0xffffff, rig.fill);
    fill.position.set(3, 1.5, 3);
    const a = o.accent || [255, 255, 255];
    const rim = new THREE.DirectionalLight(new THREE.Color().setRGB(a[0] / 255, a[1] / 255, a[2] / 255, THREE.SRGBColorSpace), rig.rim);
    rim.position.set(2.6, 2.2, -3.4);
    scene.add(key, key.target, fill, rim);
    let floor = null;
    if (o.floor !== false) {
      floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: o.shadow ?? rig.shadow }));
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);
    }
    let height = null; // the default target's: half the first model's height
    let reach = 1; // the largest model's longest side: the key light and its shadow keep that much in
    const light = (k) => {
      reach = k;
      key.position.set(...rig.keyAt.map((v) => v * k));
      Object.assign(sc, { left: -1.8 * k, right: 1.8 * k, top: 1.8 * k, bottom: -1.8 * k, near: 0.5 * k, far: 14 * k });
      sc.updateProjectionMatrix();
    };
    const aim = (pose) => {
      const yaw = (pose.yaw ?? 0) * RAD, pitch = (pose.pitch ?? 0) * RAD, d = pose.dist ?? 3, t = pose.target || [0, height ?? 0.5, 0];
      camera.fov = pose.fov ?? 30;
      camera.position.set(t[0] + d * Math.sin(yaw) * Math.cos(pitch), t[1] + d * Math.sin(pitch), t[2] + d * Math.cos(yaw) * Math.cos(pitch));
      camera.up.set(0, 1, 0);
      camera.lookAt(t[0], t[1], t[2]);
      if (pose.roll) camera.rotateZ(pose.roll * RAD);
    };
    return {
      scene, camera, renderer: R.gl, lights: { key, fill, rim }, floor, rig: name,
      async load(url, lo = {}) {
        const buf = await glbBytes(url);
        const gltf = await new Promise((ok, ko) => new THREE.GLTFLoader().parse(buf, url.replace(/[^\\/]*$/, ''), ok, (e) => ko(new Error(`space: ${url} is not a model this loader reads (${e.message || e}). A GLB compressed with Draco or meshopt needs a decoder the kit does not carry: scripts/blender.mjs prepare writes it plain`))));
        const m = wrapModel(THREE, gltf, lo);
        scene.add(m.object);
        height ??= m.size[1] / 2;
        if (Math.max(...m.size) > reach) light(Math.max(...m.size)); // a model fitted larger than 1 keeps its whole shadow
        R.gl.compile(scene, camera); // its shaders, before frame 0 rather than inside it
        return m;
      },
      add(object) { scene.add(object); return object; },
      draw(ctx, pose = {}, d = {}) {
        if (OFF) return;
        const J = ctx.jitter || [0, 0], s = d.shift || [0, 0];
        aim(pose);
        // the subframe's jitter and the shift, as a window on the frame: the picture moves, the perspective does not
        camera.setViewOffset(W, H, -(J[0] + s[0]), -(J[1] + s[1]), W, H);
        camera.updateProjectionMatrix();
        // the renderer is every shot's: what is this shot's own, its size and its exposure, is set here, where it is drawn
        sized(R, W, H);
        R.gl.toneMappingExposure = o.exposure ?? 1;
        R.gl.render(scene, camera);
        ctx.save();
        (ctx.rawSetTransform || ctx.setTransform).call(ctx, 1, 0, 0, 1, 0, 0); // on the pixel grid: the jitter is in the camera
        ctx.globalAlpha *= d.alpha ?? 1;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(R.cv, 0, 0, W, H);
        ctx.restore();
      },
      box(model, pose = {}, d = {}) {
        const { min, max } = model.bounds, xs = [], ys = [];
        model.object.updateWorldMatrix(true, false);
        for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
          const w = model.object.localToWorld(new THREE.Vector3(x, y, z)), [px, py] = this.project([w.x, w.y, w.z], pose, d);
          xs.push(px); ys.push(py);
        }
        return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
      },
      project(p, pose = {}, d = {}) {
        const s = d.shift || [0, 0];
        aim(pose);
        camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
        const v = new THREE.Vector3(p[0], p[1], p[2]).project(camera);
        return [(v.x * 0.5 + 0.5) * W + s[0], (0.5 - v.y * 0.5) * H + s[1], v.z];
      },
    };
  }

  // ---------------------------------------------------------------- the camera, on springs
  function orbit(keys, home = {}) {
    const F = window.FILM;
    if (!F) throw new Error('space: SPACE.orbit uses film.js\'s springs: load film.js first');
    const h = { yaw: 28, pitch: 14, dist: 2.9, ...home };
    const col = (i, v0, f = (x) => x) => F.track(f(v0), keys.map((k) => [k[0], f(k[i]), k[4] ?? 1, k[5] ?? 0.9]));
    const Y = col(1, h.yaw), P = col(2, h.pitch), D = col(3, h.dist, Math.log);
    return (t) => ({ ...h, yaw: Y(t), pitch: P(t), dist: Math.exp(D(t)) });
  }

  // ---------------------------------------------------------------- a rendered sequence, drawn by t
  async function sequence(name, o = {}) {
    const s = typeof name === 'string' ? (window.SPACE_SEQUENCES || {})[name] : name;
    if (!s) throw new Error(`space: no sequence '${name}': load its script first, <script src="${name}/sequence.js"></script> (scripts/blender.mjs render writes it)`);
    const dir = o.dir ?? `${s.name}/`;
    // every frame loaded before the page is ready, so seq.draw is as synchronous as the rest of seek(t).
    // Chrome keeps them as PNGs and decodes one when it is drawn: what that costs is in the header.
    const load = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error(`space: ${src} of the sequence '${s.name}' is missing`)); i.src = src; });
    const frames = await Promise.all(Array.from({ length: s.frames }, (_, i) => load(`${dir}${String(i + 1).padStart(4, '0')}.png`)));
    const at = (t, loop) => { const i = Math.floor(t * s.fps + 1e-6); return loop ? ((i % s.frames) + s.frames) % s.frames : clamp(i, 0, s.frames - 1); };
    return {
      ...s, duration: s.frames / s.fps, at,
      draw(ctx, t, d = {}) {
        const img = frames[at(t, d.loop)], w = d.w ?? s.width, h = d.h ?? s.height;
        ctx.save();
        ctx.globalAlpha *= d.alpha ?? 1;
        if (window.FILM) window.FILM.draw(ctx, img, d.x ?? 0, d.y ?? 0, w, h); else ctx.drawImage(img, d.x ?? 0, d.y ?? 0, w, h);
        ctx.restore();
      },
    };
  }

  window.SPACE = { shot, orbit, sequence, gpu, RIGS: Object.keys(RIGS) };
})();
