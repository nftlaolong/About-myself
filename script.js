const root = document.documentElement;
const languageButton = document.querySelector(".language-toggle");
const progressBar = document.querySelector(".scroll-progress");
const cursor = document.querySelector(".cursor-dot");
const canvas = document.querySelector("#light-field");
const ctx = canvas.getContext("2d");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (navigator.language && !navigator.language.toLowerCase().startsWith("zh")) {
  root.dataset.lang = "en";
  root.lang = "en";
}

languageButton?.addEventListener("click", () => {
  const nextLanguage = root.dataset.lang === "zh" ? "en" : "zh";
  root.dataset.lang = nextLanguage;
  root.lang = nextLanguage === "zh" ? "zh-CN" : "en";
});

function copyText(value) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(value);
  }

  const helper = document.createElement("textarea");
  helper.value = value;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.left = "-9999px";
  document.body.appendChild(helper);
  helper.select();
  document.execCommand("copy");
  helper.remove();
  return Promise.resolve();
}

document.querySelectorAll(".copy-button").forEach((button) => {
  const defaultLabel = button.dataset.label || button.getAttribute("aria-label") || "";
  const copiedLabel = button.dataset.copiedLabel || "已复制";
  button.addEventListener("click", async () => {
    const value = button.dataset.copy;
    if (!value) return;

    try {
      await copyText(value);
      button.setAttribute("aria-label", copiedLabel);
      button.classList.add("is-copied");
      window.setTimeout(() => {
        button.setAttribute("aria-label", defaultLabel);
        button.classList.remove("is-copied");
      }, 1400);
    } catch {
      button.setAttribute("aria-label", "复制失败");
      window.setTimeout(() => {
        button.setAttribute("aria-label", defaultLabel);
      }, 1400);
    }
  });
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
);

document.querySelectorAll(".reveal").forEach((item, index) => {
  item.style.transitionDelay = `${Math.min(index % 4, 3) * 80}ms`;
  revealObserver.observe(item);
});

function updateProgress() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll <= 0 ? 0 : window.scrollY / maxScroll;
  progressBar.style.transform = `scaleX(${progress})`;
}

window.addEventListener("scroll", updateProgress, { passive: true });
updateProgress();

const pointer = {
  x: window.innerWidth * 0.64,
  y: window.innerHeight * 0.22,
  tx: window.innerWidth * 0.64,
  ty: window.innerHeight * 0.22,
  active: false,
};

if (cursor && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  window.addEventListener("pointermove", (event) => {
    cursor.classList.add("is-active");
    cursor.style.left = `${event.clientX}px`;
    cursor.style.top = `${event.clientY}px`;
  });

  document.querySelectorAll("a, button, .work-card, .focus-item, .method-item").forEach((element) => {
    element.addEventListener("pointerenter", () => cursor.classList.add("is-hovering"));
    element.addEventListener("pointerleave", () => cursor.classList.remove("is-hovering"));
  });
}

let width = 0;
let height = 0;
let ratio = 1;
let particles = [];
let beams = [];

function resizeCanvas() {
  ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  particles = createParticles();
  beams = createBeams();
}

function createParticles() {
  const amount = Math.floor(Math.min(150, Math.max(72, width / 12)));
  return Array.from({ length: amount }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    ox: Math.random() * width,
    oy: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.08,
    vy: (Math.random() - 0.5) * 0.08,
    r: Math.random() * 1.8 + 0.45,
    hue: index % 6 === 0 ? 84 : index % 5 === 0 ? 202 : 42,
    alpha: Math.random() * 0.28 + 0.12,
    phase: Math.random() * Math.PI * 2,
  }));
}

function createBeams() {
  return Array.from({ length: 7 }, (_, index) => ({
    y: (index / 6) * height + (Math.random() - 0.5) * 90,
    speed: 0.05 + Math.random() * 0.08,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.055 + Math.random() * 0.045,
  }));
}

function drawBackground(time) {
  const gradient = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, Math.max(width, height) * 0.72);
  gradient.addColorStop(0, "rgba(200, 255, 123, 0.2)");
  gradient.addColorStop(0.24, "rgba(134, 216, 255, 0.09)");
  gradient.addColorStop(1, "rgba(7, 8, 7, 0)");
  ctx.fillStyle = "#070807";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  beams.forEach((beam, index) => {
    const drift = Math.sin(time * 0.00045 + beam.phase) * 90;
    const line = ctx.createLinearGradient(0, beam.y + drift, width, beam.y + drift + 150);
    line.addColorStop(0, "rgba(255, 255, 255, 0)");
    line.addColorStop(0.38, `rgba(200, 255, 123, ${beam.alpha})`);
    line.addColorStop(0.64, `rgba(134, 216, 255, ${beam.alpha * 0.75})`);
    line.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-80, beam.y + drift + index * 12);
    ctx.bezierCurveTo(width * 0.25, beam.y + drift - 60, width * 0.72, beam.y + drift + 120, width + 80, beam.y + drift + 16);
    ctx.stroke();
  });
  ctx.restore();
}

function drawParticles(time) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  particles.forEach((particle, index) => {
    const wave = Math.sin(time * 0.00065 + particle.phase);
    const dx = particle.x - pointer.x;
    const dy = particle.y - pointer.y;
    const distance = Math.sqrt(dx * dx + dy * dy) || 1;
    const influence = Math.max(0, 1 - distance / 260);

    particle.x += particle.vx + Math.sin(time * 0.00022 + index) * 0.055 + (dx / distance) * influence * 0.18;
    particle.y += particle.vy + Math.cos(time * 0.0002 + index) * 0.045 + (dy / distance) * influence * 0.18;

    if (particle.x < -40) particle.x = width + 40;
    if (particle.x > width + 40) particle.x = -40;
    if (particle.y < -40) particle.y = height + 40;
    if (particle.y > height + 40) particle.y = -40;

    const glow = particle.alpha + influence * 0.38 + (wave + 1) * 0.045;
    ctx.beginPath();
    ctx.fillStyle = `hsla(${particle.hue}, 96%, 72%, ${glow})`;
    ctx.arc(particle.x, particle.y, particle.r + influence * 1.8, 0, Math.PI * 2);
    ctx.fill();
  });

  for (let i = 0; i < particles.length; i += 1) {
    const a = particles[i];
    for (let j = i + 1; j < particles.length; j += 1) {
      const b = particles[j];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < 126) {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(244, 241, 232, ${(1 - distance / 126) * 0.07})`;
        ctx.lineWidth = 1;
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

function drawLightField(time = 0) {
  pointer.x += (pointer.tx - pointer.x) * 0.045;
  pointer.y += (pointer.ty - pointer.y) * 0.045;
  root.style.setProperty("--light-x", `${(pointer.x / width) * 100}%`);
  root.style.setProperty("--light-y", `${(pointer.y / height) * 100}%`);

  drawBackground(time);
  drawParticles(time);

  if (!prefersReducedMotion) {
    requestAnimationFrame(drawLightField);
  }
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener(
  "pointermove",
  (event) => {
    pointer.tx = event.clientX;
    pointer.ty = event.clientY;
    pointer.active = true;
  },
  { passive: true },
);
window.addEventListener("pointerleave", () => {
  pointer.active = false;
  pointer.tx = width * 0.64;
  pointer.ty = height * 0.22;
});

resizeCanvas();
drawLightField();
