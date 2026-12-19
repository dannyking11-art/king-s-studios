/* ===================== PRELOADER ===================== */
window.addEventListener("load", () => {
  setTimeout(() => document.getElementById("preloader").classList.add("done"), 600);
});

/* ===================== NAV, PROGRESS, BACK-TO-TOP, PARALLAX ===================== */
const nav = document.getElementById("nav");
const progress = document.getElementById("progress");
const backTop = document.getElementById("backTop");
const heroBg = document.getElementById("heroBg");
const heroContent = document.getElementById("heroContent");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

let ticking = false;
function onScroll() {
  const y = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;

  nav.classList.toggle("scrolled", y > 60);
  progress.style.width = (y / max * 100) + "%";
  backTop.classList.toggle("show", y > 600);

  if (!reduceMotion && y < window.innerHeight) {
    heroBg.style.transform = `translateY(${y * 0.35}px) scale(1.1)`;
    heroContent.style.setProperty("--hero-shift", (y * 0.25) + "px");
    heroContent.style.opacity = 1 - y / (window.innerHeight * 0.9);
  }
  ticking = false;
}
window.addEventListener("scroll", () => {
  if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
}, { passive: true });

backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

/* ===================== MOBILE MENU ===================== */
const burger = document.getElementById("burger");
const navLinks = document.getElementById("navLinks");
burger.addEventListener("click", () => {
  burger.classList.toggle("open");
  navLinks.classList.toggle("open");
});
navLinks.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  burger.classList.remove("open");
  navLinks.classList.remove("open");
}));

/* Highlight active nav link based on section in view */
const sections = document.querySelectorAll("main section[id]");
const navAnchors = navLinks.querySelectorAll("a");
const spy = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navAnchors.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });
sections.forEach(s => spy.observe(s));

/* ===================== SCROLL REVEAL ===================== */
const revealObs = new IntersectionObserver((entries, obs) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add("in");
      obs.unobserve(e.target);
    }
  });
}, { threshold: 0.15 });
document.querySelectorAll(".reveal, .reveal-left, .reveal-right").forEach(el => revealObs.observe(el));

/* ===================== COUNT-UP STATS ===================== */
const countObs = new IntersectionObserver((entries, obs) => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    const target = +el.dataset.count;
    const duration = 1800;
    const start = performance.now();
    function step(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.floor(eased * target) + (t === 1 ? "+" : "");
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    obs.unobserve(el);
  });
}, { threshold: 0.5 });
document.querySelectorAll("[data-count]").forEach(el => countObs.observe(el));

/* ===================== GALLERY ===================== */
// Photos come from the database (/api/photos). Add new ones from the /admin page.
const grid = document.getElementById("gallery-grid");
let photos = [];
let items = [];

async function loadGallery() {
  try {
    const res = await fetch("/api/photos");
    if (!res.ok) throw new Error();
    photos = await res.json();
  } catch {
    grid.innerHTML = '<p class="gallery-empty">The portfolio could not be loaded. Please try again later.</p>';
    return;
  }
  if (!photos.length) {
    grid.innerHTML = '<p class="gallery-empty">New work is coming soon.</p>';
    return;
  }

  items = photos.map((p, i) => {
    const fig = document.createElement("figure");
    fig.className = "gallery-item";
    fig.dataset.cat = p.cat;
    fig.dataset.index = i;

    const img = document.createElement("img");
    img.src = p.thumb;
    img.alt = p.title;
    img.loading = "lazy";
    if (p.width && p.height) { img.width = p.width; img.height = p.height; }

    const cap = document.createElement("figcaption");
    cap.className = "caption";
    const small = document.createElement("small");
    small.textContent = p.cat;
    const h4 = document.createElement("h4");
    h4.textContent = p.title;
    cap.append(small, h4);

    fig.append(img, cap);
    fig.addEventListener("click", () => openLightbox(i));
    grid.appendChild(fig);
    return fig;
  });

  // Staggered entrance when gallery scrolls into view
  const galleryObs = new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return;
    items.forEach((el, i) => setTimeout(() => el.classList.add("show"), i * 90));
    obs.disconnect();
  }, { threshold: 0.1 });
  galleryObs.observe(grid);
}

// Filtering with animation
document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const f = btn.dataset.filter;
    items.forEach((el, i) => {
      const match = f === "all" || el.dataset.cat === f;
      if (match) {
        el.classList.remove("hide");
        setTimeout(() => el.classList.add("show"), 20 + i * 30);
      } else {
        el.classList.remove("show");
        setTimeout(() => { if (!el.classList.contains("show")) el.classList.add("hide"); }, 500);
      }
    });
  });
});

/* ===================== LIGHTBOX ===================== */
const lb = document.getElementById("lightbox");
const lbImg = document.getElementById("lbImg");
const lbCaption = document.getElementById("lbCaption");
let visible = [];   // indexes of currently filtered photos
let current = 0;    // position in `visible`

function getVisible() {
  return items.filter(el => !el.classList.contains("hide")).map(el => +el.dataset.index);
}
function showPhoto(pos, animate = true) {
  const p = photos[visible[pos]];
  const apply = () => {
    lbImg.src = p.src;
    lbImg.alt = p.title;
    lbCaption.textContent = p.place ? `${p.title} — ${p.place}` : p.title;
    lbImg.classList.remove("swap");
  };
  if (animate && lb.classList.contains("open")) {
    lbImg.classList.add("swap");
    setTimeout(apply, 250);
  } else apply();
}
function openLightbox(index) {
  visible = getVisible();
  current = visible.indexOf(index);
  showPhoto(current, false);
  lb.classList.add("open");
  document.body.style.overflow = "hidden";
}
function closeLightbox() {
  lb.classList.remove("open");
  document.body.style.overflow = "";
}
function step(dir) {
  current = (current + dir + visible.length) % visible.length;
  showPhoto(current);
}

document.getElementById("lbClose").addEventListener("click", closeLightbox);
document.getElementById("lbPrev").addEventListener("click", () => step(-1));
document.getElementById("lbNext").addEventListener("click", () => step(1));
lb.addEventListener("click", e => { if (e.target === lb) closeLightbox(); });
document.addEventListener("keydown", e => {
  if (!lb.classList.contains("open")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") step(-1);
  if (e.key === "ArrowRight") step(1);
});

// Swipe support on touch devices
let touchX = null;
lb.addEventListener("touchstart", e => touchX = e.touches[0].clientX, { passive: true });
lb.addEventListener("touchend", e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  touchX = null;
});

/* ===================== HERO TEXT ENTRANCE ===================== */
// Hero animations are CSS-driven; ensure the hero is visible even without JS.

/* ===================== 3D TILT ON SERVICE CARDS ===================== */
if (!reduceMotion && matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("mousemove", e => {
      const r = card.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const rx = ((y / r.height) - 0.5) * -8;
      const ry = ((x / r.width) - 0.5) * 8;
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-6px)`;
      card.style.setProperty("--mx", x + "px");
      card.style.setProperty("--my", y + "px");
    });
    card.addEventListener("mouseleave", () => card.style.transform = "");
  });
}

/* ===================== TESTIMONIAL SLIDER ===================== */
const quotes = document.querySelectorAll(".quote");
const dotsWrap = document.getElementById("dots");
quotes.forEach((_, i) => {
  const b = document.createElement("button");
  b.className = "dot" + (i === 0 ? " active" : "");
  b.setAttribute("aria-label", "Show testimonial " + (i + 1));
  b.addEventListener("click", () => show(i));
  dotsWrap.appendChild(b);
});
let qi = 0;
function show(i) {
  quotes[qi].classList.remove("active");
  dotsWrap.children[qi].classList.remove("active");
  qi = i;
  quotes[qi].classList.add("active");
  dotsWrap.children[qi].classList.add("active");
}
setInterval(() => show((qi + 1) % quotes.length), 5000);

/* ===================== CONTACT FORM VALIDATION ===================== */
const form = document.getElementById("contactForm");
const formMsg = document.getElementById("formMsg");
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function setInvalid(fieldEl, bad) { fieldEl.classList.toggle("invalid", bad); }

form.addEventListener("submit", async e => {
  e.preventDefault();

  const name = form.name.value.trim();
  const email = form.email.value.trim();
  const message = form.message.value.trim();
  const type = form.type.value;

  const nameField = form.querySelector('[data-field="name"]');
  const emailField = form.querySelector('[data-field="email"]');
  const msgField = form.querySelector('[data-field="message"]');

  setInvalid(nameField, !name);
  setInvalid(emailField, !emailRe.test(email));
  setInvalid(msgField, message.length < 10);

  const ok = !form.querySelector(".invalid");

  if (!ok) return;

  if (!type) {
    formMsg.textContent = "Please choose a session type.";
    formMsg.classList.add("show");
    setTimeout(() => formMsg.classList.remove("show"), 4000);
    return;
  }

  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        email,
        type,
        message
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Something went wrong.");
    }

    formMsg.textContent = result.message;
    formMsg.classList.add("show");

    form.reset();

  } catch (error) {
    formMsg.textContent = error.message || "Unable to send your message.";
    formMsg.classList.add("show");

    console.error("Contact form error:", error);
  }

  setTimeout(() => formMsg.classList.remove("show"), 4000);
});

loadGallery();

/* ===================== FOOTER YEAR ===================== */
document.getElementById("year").textContent = new Date().getFullYear();
