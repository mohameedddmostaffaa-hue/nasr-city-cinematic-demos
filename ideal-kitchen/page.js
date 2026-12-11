// Page behaviour + bilingual switcher for Ideal kitchen.
document.documentElement.classList.add("js");

const revealEls = [...document.querySelectorAll(".panel, .giant, .card")];
const reveal = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); }
}, { threshold: 0.08 });
revealEls.forEach((el) => reveal.observe(el));

const revealVisible = () => {
  for (const el of revealEls) {
    if (el.classList.contains("in")) continue;
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight * 0.96 && r.bottom > 0) { el.classList.add("in"); reveal.unobserve(el); }
  }
};
addEventListener("scroll", revealVisible, { passive: true });
revealVisible();

const countEls = [...document.querySelectorAll("[data-count]")];
const runCount = (el) => {
  if (el.dataset.counted) return;
  el.dataset.counted = "1";
  const end = Number(el.dataset.count), dec = Number(el.dataset.decimals || 0), t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / 1300), v = end * (1 - Math.pow(1 - t, 3));
    el.textContent = v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
const counted = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { counted.unobserve(e.target); runCount(e.target); }
}, { threshold: 0.2 });
countEls.forEach((el) => counted.observe(el));
addEventListener("scroll", () => {
  for (const el of countEls) {
    if (el.dataset.counted) continue;
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight * 0.94 && r.bottom > 0) { counted.unobserve(el); runCount(el); }
  }
}, { passive: true });

const steps = [...document.querySelectorAll(".steps li")];
if (steps.length) {
  const sec = steps[0].closest("section");
  const onScroll = () => {
    const r = sec.getBoundingClientRect();
    const t = Math.min(0.999, Math.max(0, (innerHeight * 0.6 - r.top) / r.height));
    const n = Math.floor(t * steps.length);
    steps.forEach((li, i) => li.classList.toggle("on", i === n));
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
}

document.querySelectorAll("form[data-demo]").forEach((f) => f.addEventListener("submit", (e) => {
  e.preventDefault();
  f.querySelector(".form-note")?.removeAttribute("hidden");
}));

const EN = {
  brand: "IDEAL KITCHEN",
  navShowroom: "Kitchens",
  navWork: "Projects & Reviews",
  navFacts: "At a glance",
  navContact: "Visit",
  navCta: "Consultation",
  ratingBadge: "<b>4.8 ★</b> · 249 Google reviews · Nasr City",
  s1Eyebrow: "Mostafa El-Nahaas · Nasr City",
  s1Title: "Kitchens built to<br><em>exacting craft.</em>",
  s1Lead: "Ideal Kitchen on Mostafa El-Nahaas St., Nasr City — custom kitchens, interiors, dressing units, precision fabrication, and respected delivery & warranty deadlines.",
  s1BtnPrimary: "Visit showroom",
  s1BtnGhost: "Explore work",
  scrollHint: "Scroll",
  s2Eyebrow: "In the showroom · <b>01</b> / 03",
  s2Title: "Bespoke kitchen islands",
  s2Lead: "Fluted wood fronts, dark veined marble countertops, and warm under-counter lighting tailored to your room.",
  s2T1: "Tailored island layouts",
  s2T2: "Natural wood & matte finishes",
  s2T3: "Engineered site measurements",
  s2T4: "Clean final finishing touches",
  s2M1K: "Hours",
  s2M1V: "Sat–Thu 12–11 PM · Fri 2–11 PM",
  s2M2K: "Street",
  s2M2V: "Mostafa El-Nahaas, Nasr City",
  s3Eyebrow: "In the showroom · <b>02</b> / 03",
  s3Title: "Glass pantries & storage",
  s3Lead: "Illuminated bronze glass towers, built-in appliance walls, and crisp walnut cabinetry built to fit flush.",
  s3T1: "Illuminated glass cabinets",
  s3T2: "Built-in oven & storage towers",
  s3T3: "Soft-close hardware",
  s3T4: "Custom dressing & interiors",
  s3M1K: "Quality",
  s3M1V: "99+ quality review mentions",
  s3M2K: "Design",
  s3M2V: "Mr. Ibrahim & engineering team",
  s4Eyebrow: "In the showroom · <b>03</b> / 03",
  s4Title: "On-time delivery & warranty",
  s4Lead: "A dedicated engineering and technician team known for meeting delivery schedules and honoring maintenance commitments.",
  s4T1: "Respects delivery deadlines",
  s4T2: "Honors product warranty",
  s4T3: "Dedicated engineering follow-up",
  s4T4: "After-sales maintenance support",
  s4M1K: "Phone",
  s4M1V: "010 07502758",
  s4M2K: "Showroom",
  s4M2V: "Project 17, Bldg 20",
  s5Eyebrow: "From Google Maps · Real projects & reviews",
  s5Title: "Built in Cairo.<br>Client reviews.",
  fig1: "Fluted oak island & marble top",
  fig2: "Backlit glass pantry & walnut",
  fig3: "Mostafa El-Nahaas showroom",
  fig4: "High-gloss champagne galley",
  fig5: "Brass pantry & warm LED",
  fig6: "Two-tone L-shape kitchen",
  s5Note: "Quotes copied verbatim from Ideal kitchen's public Google Maps reviews.",
  s6Eyebrow: "Verified numbers · Google Maps",
  s6Title: "Rated 4.8 across<br>249 reviews.",
  st1T: "Google rating",
  st1D: "Verified score across 249 client reviews.",
  st2T: "Reviews",
  st2D: "Praising materials, timing, and warranty care.",
  st3T: "Quality mentions",
  st3D: "Reviews specifically highlighting kitchen quality.",
  st4T: "Days a week",
  st4D: "Sat–Thu 12–11 PM · Friday 2–11 PM.",
  s7Eyebrow: "Showroom & Contact",
  s7Title: "Visit the showroom<br>on Mostafa El-Nahaas.",
  lblAddr: "Address",
  valAddr: "Project 17, Building 20, Mostafa El-Nahaas St., Nasr City, Cairo",
  lblHours: "Opening hours",
  valHours: "Sat – Thu: 12:00 PM – 11:00 PM · Friday: 2:00 PM – 11:00 PM",
  lblPhone: "Phone / WhatsApp",
  mapLink: "Open on Google Maps",
  chip1: "Custom kitchen",
  chip2: "Dressing & storage",
  chip3: "Site measurement",
  phName: "Your name",
  phContact: "Phone or room size (demo only)",
  formBtn: "Send inquiry (demo)",
  formNote: "This is a demo: nothing was sent. Call 010 07502758 to reach Ideal Kitchen.",
  giantWord: "IDEAL KITCHEN",
  footerCopy: "© Ideal kitchen · Mostafa El-Nahaas, Nasr City (Demo built from Google Maps listing)",
  backTop: "Back to top ↑",
};

const AR_CACHE = { text: {}, html: {}, ph: {} };
document.querySelectorAll("[data-i18n]").forEach((el) => { AR_CACHE.text[el.dataset.i18n] = el.textContent; });
document.querySelectorAll("[data-i18n-html]").forEach((el) => { AR_CACHE.html[el.dataset.i18nHtml] = el.innerHTML; });
document.querySelectorAll("[data-i18n-ph]").forEach((el) => { AR_CACHE.ph[el.dataset.i18nPh] = el.getAttribute("placeholder"); });

const langToggle = document.getElementById("langToggle");
const altSec = document.getElementById("projects");
let currentLang = "ar";

function applyLang(lang) {
  currentLang = lang;
  const isEn = lang === "en";
  document.documentElement.lang = isEn ? "en" : "ar";
  document.documentElement.dir = isEn ? "ltr" : "rtl";
  if (altSec) altSec.dataset.side = isEn ? "right" : "left";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const k = el.dataset.i18n;
    el.textContent = isEn ? (EN[k] ?? AR_CACHE.text[k]) : AR_CACHE.text[k];
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const k = el.dataset.i18nHtml;
    el.innerHTML = isEn ? (EN[k] ?? AR_CACHE.html[k]) : AR_CACHE.html[k];
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    const k = el.dataset.i18nPh;
    el.setAttribute("placeholder", isEn ? (EN[k] ?? AR_CACHE.ph[k]) : AR_CACHE.ph[k]);
  });
  if (langToggle) langToggle.textContent = isEn ? "عربي" : "EN";
}
langToggle?.addEventListener("click", () => applyLang(currentLang === "ar" ? "en" : "ar"));
