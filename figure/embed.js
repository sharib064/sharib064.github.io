/*
 * Mounts a Hairline figure into the page. kernel.js is an unchanged copy from
 * the hairline-create skill. Hairline is MIT licensed, see LICENSE here.
 */
function hairline(figure) {
  const stage = document.querySelector(`[data-figure="${figure.name}"]`);
  if (!stage) return;
  HL.inject(document);
  stage.setAttribute("data-hairline", figure.name);
  stage.setAttribute("role", "img");
  stage.setAttribute("aria-label", `Diagram. ${figure.means}`);
  const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);
  const buttons = [...document.querySelectorAll(`[data-controls="${figure.name}"] button`)];
  const rest = buttons.find((b) => b.getAttribute("aria-pressed") === "true");
  const read = {
    set textContent(text) {
      const current = text === "rest" ? rest?.dataset.stage : text;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.stage === current)));
    },
  };
  const handle = figure.mount({ stage, svg, read }, figure.range[1]);
  buttons.forEach((b, i) => b.addEventListener("click", () => handle.go(i)));
}
