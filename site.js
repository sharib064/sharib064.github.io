// Looping videos: play only while on screen, with a pause button and
// respect for reduced motion. Browsers can stall autoplay, so keep retrying.
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const loops = [...document.querySelectorAll("[data-loop]")].map((el) => {
  const video = el.querySelector("video");
  const button = el.querySelector("[data-loop-toggle]");
  const state = { seen: false, held: calm };

  function sync() {
    video.muted = true;
    if (state.seen && !state.held) {
      if (video.paused) video.play().catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
    button.textContent = state.held ? "Play video" : "Pause video";
  }

  button.addEventListener("click", () => {
    state.held = !state.held;
    sync();
  });
  new IntersectionObserver(([entry]) => {
    state.seen = entry.isIntersecting;
    sync();
  }).observe(el);

  if (calm) video.removeAttribute("autoplay");
  return sync;
});

const syncAll = () => loops.forEach((sync) => sync());
setInterval(syncAll, 1000);
document.addEventListener("click", syncAll, { once: true });
document.addEventListener("touchstart", syncAll, { once: true });

const toggle = document.querySelector(".menu-toggle");
const menu = document.querySelector(".mobile-menu");

function setMenu(open) {
  menu.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
}

toggle.addEventListener("click", () => setMenu(menu.hidden));
menu.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !menu.hidden) {
    setMenu(false);
    toggle.focus();
  }
});

// Contact form: sent in the background to Web3Forms, which emails the owner.
// Without scripting the form posts to Web3Forms and shows its own thank-you page.
const form = document.querySelector(".contact__form");
const send = form.querySelector('button[type="submit"]');
const status = form.querySelector(".contact__status");
const failed = "That did not send. Please email me at sharibkhan064@gmail.com.";

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (form.elements.access_key.value.startsWith("PASTE_")) {
    status.textContent = failed;
    return;
  }
  send.disabled = true;
  send.textContent = "Sending…";
  status.textContent = "";
  try {
    const response = await fetch(form.action, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(result.message || "not accepted");
    form.reset();
    status.textContent = "Message sent.";
  } catch {
    status.textContent = failed;
  } finally {
    send.disabled = false;
    send.textContent = "Send message";
  }
});
