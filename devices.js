/* The Taliko devices, modeled in CSS 3D around the real screenshots. No libraries.

   Every size below is in millimeters, from Apple's published dimensions, so the devices are to scale with each
   other. On the page 1em is 10 mm (.stage sets it from its own width), so the whole set scales without a resize handler.
   Without JavaScript the same screenshots show as plain framed pictures; see .stage in devices.css. */
{
  const stage = document.querySelector('.stage');
  const still = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(hover: hover) and (pointer: fine)');
  const em = mm => `${+(mm / 10).toFixed(4)}em`;
  const rad = d => d * Math.PI / 180, clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const add = (parent, name, css = {}) => { const el = document.createElement('i'); el.className = name; Object.assign(el.style, css); parent.append(el); return el; };

  /* ---------- What each device is ----------
     r: corner radii, from top left, clockwise. rim: metal seen from the front. pad: body edge to lit screen, [side, top].
     Buttons: edge, center along that edge, length, distance of the center behind the front, and how far they stand out. */
  const MODELS = {
    iphone: {
      w: 78, h: 163.4, d: 8.75, r: [12.8, 12.8, 12.8, 12.8], rim: 0.95, screen: { x: 2.55, w: 72.9, ratio: 2868 / 1320, r: [10.3, 10.3, 10.3, 10.3] },
      bands: { left: [22, 141], right: [22, 141], top: [17] },
      buttons: [['left', 37, 7, 4.4], ['left', 52.7, 11.5, 4.4], ['left', 68.2, 11.5, 4.4], ['right', 61, 18.5, 4.4], ['right', 117, 18, 4.4, 0]],
    },
    closed: {
      w: 82.3, h: 117.8, d: 11.3, r: [1.3, 11.4, 11.4, 1.3], rim: 0.95, stacked: true, screen: { x: 2.55, w: 77.2, ratio: 2034 / 1398, r: [0.9, 8.8, 8.8, 0.9] },
      bands: { right: [15.3, 102], top: [15, 66] },
      buttons: [['top', 42.7, 10.9, 8.5], ['top', 56.1, 10.9, 8.5], ['right', 42.8, 18.5, 8.5], ['right', 77, 14, 8.5, 0]],
    },
    half: { w: 82.3, h: 117.8, d: 5.2, rim: 1.05, screen: { x: 3.45, w: 78.85, ratio: 2007 / 2853 * 2 } },
  };
  MODELS.watch = {                                                                  // the 46 mm case; a button may also say how wide it is
    w: 39, h: 46, d: 7.6, r: [11.6, 11.6, 11.6, 11.6], rim: 0.7, screen: { x: 3.3, w: 32.4, ratio: 496 / 416, r: [8.2, 8.2, 8.2, 8.2] },
    bands: {}, buttons: [['right', 14.6, 7.6, 3.6, 1.7, 5.4], ['right', 29.6, 11.5, 3.6, 0.35, 2.4]],
  };
  MODELS.left = { ...MODELS.half, r: [11.4, 0, 0, 11.4], screen: { ...MODELS.half.screen, r: [8, 0, 0, 8] }, open: 'right', bands: { left: [15.3, 102], top: [15.4, 66.9] }, buttons: [] };
  MODELS.right = {
    ...MODELS.half, r: [0, 11.4, 11.4, 0], screen: { ...MODELS.half.screen, x: 0, r: [0, 8, 8, 0] }, open: 'left', bands: { right: [15.3, 102], top: [15.4, 67] },
    buttons: [['top', 42.1, 10.9, 2.6], ['top', 55.6, 10.9, 2.6], ['right', 42.8, 18.5, 2.6], ['right', 69, 14, 2.6, 0]],
  };

  /* ---------- Light on titanium ----------
     Three soft lights: a large one overhead, a tall one front left, a weaker one right. n is a direction in the room (y points down). */
  const METAL = [[17, 18, 20], [52, 53, 57], [104, 103, 102], [170, 167, 162], [246, 243, 237]];
  const unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
  const LIGHTS = [[unit([-0.15, -1, 0.35]), 4, 0.58], [unit([-0.9, -0.15, 0.55]), 8, 0.42], [unit([0.95, -0.1, 0.4]), 6, 0.36]];
  const metal = (n, lift = 0) => {
    let v = 0.17 + lift;
    for (const [l, tight, power] of LIGHTS) v += power * Math.max(0, n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) ** tight;
    v = clamp(v, 0, 0.999) * (METAL.length - 1); const i = v | 0, f = v - i;
    return `rgb(${METAL[i].map((c, k) => Math.round(c + (METAL[i + 1][k] - c) * f))})`;
  };
  const turn = ([x, y, z], yaw) => [x * Math.cos(rad(yaw)) + z * Math.sin(rad(yaw)), y, z * Math.cos(rad(yaw)) - x * Math.sin(rad(yaw))];

  /* ---------- One solid slab: side walls bent around the corners, then the front ---------- */
  const STEPS = 7;                                                                    // flat pieces per rounded corner
  const slab = (parent, model, yaw, at, img) => {
    const { w, h, d, r, rim, screen, stacked, open } = model, body = add(parent, `body${stacked ? ' stacked' : ''}`, { width: em(w), height: em(h) });
    const edge = t => metal(turn([Math.cos(rad(t)), Math.sin(rad(t)), 0], yaw));
    const from = (x, y, along) => `translate3d(${em(x)}, ${em(y)}, ${em(-d)}) rotateZ(${along.toFixed(3)}deg) rotateX(90deg)`;
    // A wall faces t degrees (0 right, 90 down). It is only built if some allowed view can see it: from a camera 1050 mm away,
    // with the set leaning up to 13 degrees either way. That keeps the number of pieces, and the work per frame, small.
    const seen = t => [-13, 0, 7].some(a => { const n = turn([Math.cos(rad(t)), Math.sin(rad(t)), 0], yaw + a); return n[2] - n[1] * 0.17 - n[0] * at / 105 > -0.03; });
    const wall = (x, y, length, t, spread = 0) => seen(t) && add(body, 'wall', {
      width: `calc(${em(length)} + 1px)`, height: em(d), transform: `${from(x, y, t + 90)} translateX(-0.5px)`,
      backgroundImage: `var(${Math.sin(rad(t)) < -0.75 ? '--slab-top' : '--slab'}), ${spread ? '' : 'var(--long), '}linear-gradient(90deg, ${edge(t - spread)}, ${edge(t + spread)})`,
    });
    const corner = (cx, cy, radius, start) => {
      if (!radius) return;
      for (let i = 0; i < STEPS; i++) {
        const a = start + 90 * i / STEPS, b = start + 90 * (i + 1) / STEPS;
        wall(cx + radius * Math.cos(rad(a)), cy + radius * Math.sin(rad(a)), 2 * radius * Math.sin(rad(45 / STEPS)), (a + b) / 2, 45 / STEPS);
      }
    };
    // Straight edges, each with its start point and the direction it faces.
    const edges = {
      top: [r[0], 0, w - r[0] - r[1], -90, r[0]], right: [w, r[1], h - r[1] - r[2], 0, r[1]], left: [0, h - r[3], h - r[3] - r[0], 180, r[0]],
    };
    const place = (side, middle, length) => side === 'left' ? h - r[3] - middle - length / 2 : middle - length / 2 - edges[side][4];   // the left edge runs upward
    for (const side of Object.keys(edges)) {
      if (side === open) continue;                                                    // the hinge side of an open half
      const [x, y, length, t] = edges[side], el = wall(x, y, length, t);
      if (el) for (const spot of model.bands[side] || []) add(el, 'seam', { left: em(place(side, spot, 1)) });
    }
    corner(w - r[1], r[1], r[1], -90); corner(w - r[2], h - r[2], r[2], 0); corner(r[3], h - r[3], r[3], 90); corner(r[0], r[0], r[0], 180);

    for (const [side, middle, length, back, out = 0.5, wide = 2.7] of model.buttons) {
      const [x, y, , t] = edges[side], spot = `${from(x, y, t + 90)} translate3d(${em(place(side, middle, length))}, ${em(d - back - wide / 2)}, ${em(out || 0.03)})`;
      if (seen(t)) add(body, out ? 'key' : 'key flush', { width: em(length), height: em(wide), transform: spot, backgroundColor: edge(t) });
      if (out) add(body, out > 1 ? 'lip crown' : 'lip', { width: em(length - 1), height: em(out), transform: `${spot} translate3d(${em(0.5)}, ${em(wide)}, ${em(-out)}) rotateX(90deg)`, backgroundColor: metal(turn([Math.cos(rad(t)) * 0.4, Math.sin(rad(t)) * 0.4, 0.9], yaw), 0.12) });
    }

    // The front: a polished rim that catches the light as it turns the corner, black glass, then the screenshot at its true proportions.
    const ring = [];
    for (let a = 0; a <= 360; a += 10) { const c = Math.cos(rad(a - 90)), s = Math.sin(rad(a - 90)), k = Math.max(Math.abs(c) / w, Math.abs(s) / h); ring.push(`${metal(turn(unit([Math.sign(c) * (Math.abs(c) / w / k) ** 6, Math.sign(s) * (Math.abs(s) / h / k) ** 6, 0.75]), yaw), 0.06)} ${a}deg`); }
    const round = (radii, less = 0) => radii.map(v => em(Math.max(0, v - less))).join(' ');
    const tall = screen.w * screen.ratio, inner = { left: open === 'left' ? 0 : rim, right: open === 'right' ? 0 : rim };
    const front = add(body, 'front', { borderRadius: round(r), backgroundImage: `conic-gradient(${ring})` });
    const glass = add(front, 'glass', { inset: `${em(rim)} ${em(inner.right)} ${em(rim)} ${em(inner.left)}`, borderRadius: round(r, rim) });
    const lit = add(glass, 'screen', { left: em(screen.x - inner.left), top: em((h - tall) / 2 - rim), width: em(screen.w), height: em(tall), borderRadius: round(screen.r) });
    lit.append(img);
    add(body, 'glare', { inset: em(rim), borderRadius: round(r, rim) });
    return { body, lit, glass };
  };

  /* ---------- The watch band: one closed loop of flat pieces behind the case ----------
     It is an oval seen from the side, and the case takes the place of its front. Each piece gets its outside or its inside color,
     whichever faces the page, and the edge that can be seen. */
  const BAND = [[9, 13, 12], [24, 34, 31], [44, 60, 54], [82, 104, 94], [150, 174, 160]];
  const strap = (body, model, yaw) => {
    const wide = 25, thick = 2.1, high = 30.5, deep = 25, first = 47, pieces = 20, cy = model.h / 2, cz = -model.d * 0.62 - deep * Math.cos(rad(first));
    const at = a => [cy - high * Math.sin(rad(a)), cz + deep * Math.cos(rad(a))], x = (model.w - wide) / 2, side = yaw > 0 ? 0 : 1;
    const shade = (n, less) => { let v = 0.12; for (const [l, , power] of LIGHTS) v += power * 0.95 * Math.max(0, n[0] * l[0] + n[1] * l[1] + n[2] * l[2]) ** 2; v = clamp(v * less, 0, 0.999) * (BAND.length - 1); const i = v | 0; return `rgb(${BAND[i].map((c, k) => Math.round(c + (BAND[i + 1][k] - c) * (v - i)))})`; };
    const pick = a => { const out = turn(unit([0, -Math.sin(rad(a)) / high, Math.cos(rad(a)) / deep]), yaw); return out[2] - out[1] * 0.1 > 0 ? shade(out, 1) : shade(out.map(c => -c), 0.6); };
    for (let i = 0; i < pieces; i++) {
      const a = first + (360 - 2 * first) * i / pieces, b = first + (360 - 2 * first) * (i + 1) / pieces, [y1, z1] = at(a), [y2, z2] = at(b);
      const long = Math.hypot(y2 - y1, z2 - z1), tilt = Math.atan2(z2 - z1, y2 - y1) * 180 / Math.PI, turned = `translate3d(${em(x)}, ${em(y1)}, ${em(z1)}) rotateX(${tilt.toFixed(3)}deg)`;
      const color = `linear-gradient(${pick(a)}, ${pick(b)})`, height = `calc(${em(long)} + 1px)`;
      add(body, 'band', { width: em(wide), height, transform: turned, backgroundImage: `var(--band), ${color}` });
      add(body, 'band', { width: em(thick), height, transform: `${turned} translateX(${em(side * wide)}) rotateY(-90deg)`, backgroundColor: shade(turn([side * 2 - 1, 0, 0], yaw), 0.9) });
    }
  };

  /* ---------- Put the set together ---------- */
  let built = false;
  const build = () => {
    built = true;
    const world = document.createElement('div'), ground = document.createElement('div'); world.className = 'world'; ground.className = 'ground';
    const devices = [...stage.querySelectorAll('.device')], shades = new Map();
    stage.append(ground, world); stage.classList.add('is-3d');
    add(world, 'scrim');
    for (const device of devices) {
      world.append(device);
      const img = device.querySelector('img'), style = getComputedStyle(device), number = name => parseFloat(style.getPropertyValue(name)), yaw = number('--ry'), at = number('--x');
      let glass;
      if (device.classList.contains('duo-open')) {
        const bend = number('--bend'), copy = Object.assign(img.cloneNode(), { alt: '' });
        add(device, 'hinge');
        const a = slab(device, MODELS.left, yaw + bend, at - 4, img), b = slab(device, MODELS.right, yaw - bend, at + 4, copy);
        a.body.classList.add('half', 'half-left'); b.body.classList.add('half', 'half-right'); glass = a.glass;
      } else if (device.classList.contains('duo-closed')) {
        const { body, lit, glass: g } = slab(device, MODELS.closed, yaw, at, img); glass = g;
        add(lit, 'lens');
        add(body, 'spine', { backgroundColor: metal(turn([-1, 0, 0], yaw)) }); add(body, 'spine-front', { backgroundColor: metal(turn(unit([-0.5, 0, 0.8]), yaw), 0.05) }); add(body, 'spine-top');
      } else if (device.classList.contains('watch')) {
        const { body, glass: g } = slab(device, MODELS.watch, yaw, at, img); glass = g;
        strap(body, MODELS.watch, yaw);
      } else {
        const { lit, glass: g } = slab(device, MODELS.iphone, yaw, at, img); glass = g;
        add(lit, 'island');
      }
      // A real button over the glass, so the keyboard and screen readers get the same closer look as a click.
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'look' });
      button.setAttribute('aria-pressed', 'false'); button.setAttribute('aria-label', `Look closer: ${device.dataset.name}`);
      glass.append(button);
      // Its shadow lies on the ground, which is one flat sheet under everything, so shadows never cut into a device.
      const parts = device.classList.contains('duo-open') ? ['shade left', 'shade right'] : ['shade'];
      shades.set(device, parts.map(part => add(ground, `${part} ${device.className.replace('device ', '')}`)));
    }

    /* ---------- The wall of screenshots drifting behind the set ----------
       It loads shortly before it is seen, runs only while it is on screen, and can be stopped. With reduced motion it stands still. */
    const back = document.createElement('div'), lanes = document.createElement('div'), stop = Object.assign(document.createElement('button'), { type: 'button', className: 'wall-stop' });
    back.className = 'wall-back'; lanes.className = 'lanes'; back.append(lanes); add(back, 'veil'); stage.prepend(back);
    let stopped = false, onScreen = false;
    const drift = () => { back.classList.toggle('moving', onScreen && !stopped && !still.matches); stop.textContent = stopped ? 'Start the background' : 'Pause the background'; stop.hidden = still.matches; };
    stop.addEventListener('click', e => { e.stopPropagation(); stopped = !stopped; drift(); });
    stage.nextElementSibling?.append(' ', stop); drift(); still.addEventListener('change', drift);
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; near.disconnect();
      for (const n of [1, 2, 3]) { const lane = document.createElement('div'); lane.className = 'lane'; lane.style.backgroundImage = `url(images/3d/row-${n}.webp)`; lanes.append(lane); }
    }, { rootMargin: '700px' });
    near.observe(stage);
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; drift(); }).observe(stage);

    /* ---------- A closer look: the chosen device comes forward and faces you ---------- */
    let chosen = null;
    const choose = device => {
      chosen = device === chosen ? null : device;
      for (const d of devices) { d.classList.toggle('on', d === chosen); d.querySelector('.look').setAttribute('aria-pressed', d === chosen); for (const s of shades.get(d)) s.classList.toggle('off', d === chosen); }
      stage.classList.toggle('looking', !!chosen); aim();
    };
    for (const d of devices) d.addEventListener('click', () => choose(d));
    addEventListener('click', e => { if (chosen && !e.target.closest('.device')) choose(chosen); });      // anywhere else puts it back
    addEventListener('keydown', e => { if (e.key === 'Escape' && chosen) choose(chosen); });

    /* ---------- The set leans toward the pointer. On touch screens, or with reduced motion, it holds still ---------- */
    const glares = [...world.querySelectorAll('.glare')], pointer = { x: 0, y: 0 };
    let now = { yaw: 0, pitch: -8, depth: 0 }, goal = { ...now }, raf = 0;
    const show = () => {
      // The set turns around the chosen device, so that one stays in the middle however far it has come forward.
      const lean = `translateZ(${now.depth.toFixed(3)}em) rotateX(${now.pitch.toFixed(3)}deg) rotateY(${now.yaw.toFixed(3)}deg) translateZ(${(-now.depth).toFixed(3)}em)`;
      world.style.transform = lean; ground.style.transform = `${lean} translateY(var(--floor)) rotateX(90deg)`;
      lanes.style.transform = `translate3d(${(now.yaw * -0.11).toFixed(3)}em, 0, 0)`;      // the wall is farther away, so it slides the other way
      for (const g of glares) g.style.opacity = (0.72 - now.yaw * 0.04).toFixed(3);      // glass catches more light as it turns to the lamp on the left
    };
    const step = () => {
      const a = goal.yaw - now.yaw, b = goal.pitch - now.pitch, c = goal.depth - now.depth;
      if (still.matches || Math.hypot(a, b, c / 5) < 0.02) { now = { ...goal }; raf = 0; show(); return; }
      now.yaw += a * 0.07; now.pitch += b * 0.07; now.depth += c * 0.07; show(); raf = requestAnimationFrame(step);
    };
    const aim = () => {
      const reach = chosen ? 0.6 : 1, depth = chosen ? parseFloat(getComputedStyle(chosen).getPropertyValue('--near')) || 0 : 0;
      goal = { yaw: pointer.x * 7 * reach, pitch: chosen ? pointer.y * -0.9 : -8 - pointer.y * 3, depth };
      if (!raf) raf = requestAnimationFrame(step);
    };
    stage.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || still.matches) return;
      const s = stage.getBoundingClientRect();
      pointer.x = clamp((e.clientX - s.left) / s.width * 2 - 1, -1, 1); pointer.y = clamp((e.clientY - s.top) / s.height * 2 - 1, -1, 1); aim();
    });
    stage.addEventListener('pointerleave', () => { pointer.x = pointer.y = 0; aim(); });
    show();

    if (mouse.matches && !still.matches) {                                            // one slow turn into place the first time it is seen
      now.yaw = -13; show();
      const first = new IntersectionObserver(([e]) => { if (e.isIntersecting) { first.disconnect(); aim(); } }, { threshold: 0.25 });
      first.observe(stage);
    }
  };

  /* ---------- Start once the styles are in ----------
     The shapes are worked out from --ry and --x in devices.css. Safari can run this file before its style sheets have arrived,
     and the devices would then come out without sides, rims and buttons. So wait until those values can be read. */
  if (stage && CSS.supports('transform-style', 'preserve-3d')) {
    const styled = () => [...stage.querySelectorAll('.device')].every(d => Number.isFinite(parseFloat(getComputedStyle(d).getPropertyValue('--ry'))));
    const start = () => { if (!built && styled()) build(); };
    start();
    if (!built) { for (const sheet of document.querySelectorAll('link[rel="stylesheet"]')) sheet.addEventListener('load', start); addEventListener('load', start); }
  }
}
