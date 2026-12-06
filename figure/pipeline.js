/**
 * Pipeline: four stages on a rail with one package riding above them. The
 * package travels to the stage under the pointer; stages already passed stand
 * half raised, the current one stands tallest, the ones ahead stay low. Each
 * stage carries its number as dots on its front face.
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, seg, tween, tset, tval, tdone,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const N = 4, W = 32, D = 32, G = 50;
const LOW = 8, PASSED = 18, TALL = 28, HOME = 2;
const BOX = 20, ZB = 38, ZT = 53;
const NAMES = ["commit", "build", "test", "deploy"];

function mountPipeline({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const end = (N - 1) * G + W;

  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-14, 0, 0], [end + 14, D, 0], [end + 14, 0, 0], [-14, D, 0], [0, 0, ZT], [end, 0, ZT]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const rail = solid(g);
  const [railRing, railInner] = rings(-14, 10, end + 14, D - 10, 5, 1.6);
  put(rail, prism(P, front, railRing, railInner, 0, 4));

  const stages = [];
  for (let i = 0; i < N; i++) {
    const x = i * G;
    const group = mk("g", {}, g);
    const body = solid(group);
    const [ring, inner] = rings(x, 0, x + W, D, 7, 1.8);
    const dots = [];
    for (let k = 0; k <= i; k++) dots.push(mk("circle", { r: 1.4, class: "dot m" }, group));
    const h0 = i < HOME ? PASSED : i === HOME ? TALL : LOW;
    stages.push({ x, group, body, ring, inner, dots, h: tween(h0) });
  }

  const crate = mk("g", {}, g);
  const box = solid(crate);
  box.sil.classList.add("hi");
  const strapA = mk("path", { class: "nf" }, crate), strapB = mk("path", { class: "nf lo" }, crate);
  const at = tween(HOME * G);
  let over = -1;

  function draw(now) {
    stages.forEach((s, i) => {
      const h = tval(s.h, now);
      put(s.body, prism(P, front, s.ring, s.inner, 0, h));
      s.dots.forEach((el, k) => place(el, P(s.x + W / 2 + (k - i / 2) * 6, D, h / 2)));
    });
    const x = tval(at, now), x0 = x + (W - BOX) / 2, y0 = (D - BOX) / 2;
    const [ring, inner] = rings(x0, y0, x0 + BOX, y0 + BOX, 4, 1.5);
    put(box, prism(P, front, ring, inner, ZB, ZT));
    strapA.setAttribute("d", seg(P(x0 + BOX / 2, y0 + 2, ZT), P(x0 + BOX / 2, y0 + BOX - 2, ZT)));
    strapB.setAttribute("d", seg(P(x0 + BOX / 2, y0 + BOX, ZB + 2), P(x0 + BOX / 2, y0 + BOX, ZT - 2)));
    // keep the package painted just in front of the stage it is passing
    const k = Math.max(0, Math.min(N - 1, Math.round(x / G)));
    if (k !== over) { over = k; stages[k].group.after(crate); }
  }

  const B = register(stage, (_dt, now) => {
    draw(now);
    return !tdone(at, now) || stages.some((s) => !tdone(s.h, now));
  });
  bag.add(B.unregister);

  // hit test on the resting centres, which never move
  const centres = stages.map((s) => P(s.x + W / 2, D / 2, 0)[0]);
  const nearest = ([sx]) => centres.reduce((best, c, i) => (Math.abs(c - sx) < Math.abs(centres[best] - sx) ? i : best), 0);

  let act = HOME;
  function choose(a, label) {
    read.textContent = label;
    if (a === act) return;
    const now = performance.now();
    act = a;
    stages.forEach((s, i) => tset(s.h, i < a ? PASSED : i === a ? TALL : LOW, now, Math.abs(i - a) * stag));
    tset(at, a * G, now, 0);
    B.wake();
  }

  draw(performance.now());
  bag.add(pointer(stage, {
    move: (p) => choose(nearest(p), NAMES[nearest(p)]),
    down: (p) => choose(nearest(p), NAMES[nearest(p)]),
    leave: () => choose(HOME, "rest"),
  }));
  bag.add(() => svg.replaceChildren());

  return {
    go: (i) => choose(i, NAMES[i]),
    set: (v) => { stag = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pipeline",
  means: "A delivery pipeline: the package moves to the stage you point at, from commit to deploy.",
  rules: [1, 2, 8, 10],
  range: [0, 40, 90],
  tour: [[80, 130], [160, 170], [320, 240], null],
  mount: mountPipeline,
});
