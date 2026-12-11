// Page behaviour + bilingual switcher for Two Elvn - Auto detailing.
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
  brand: "TWO ELVN",
  navServices: "Services",
  navWork: "Bay & Reviews",
  navFacts: "At a glance",
  navContact: "Book",
  navCta: "Book bay",
  ratingBadge: "<b>4.8 ★</b> · 167 Google reviews · Almazah, Heliopolis",
  s1Eyebrow: "Almazah · Heliopolis, Cairo",
  s1Title: "Detailing & finish<br><em>down to the gloss.</em>",
  s1Lead: "Two Elvn Auto Detailing in Almazah, Heliopolis — nano ceramic, graphene protection, scratch repair, paint restoration, and full detailing open until 1 AM.",
  s1BtnPrimary: "Book a slot",
  s1BtnGhost: "Explore services",
  scrollHint: "Scroll",
  s2Eyebrow: "Bay services · <b>01</b> / 03",
  s2Title: "Nano ceramic & graphene",
  s2Lead: "Surface preparation followed by graphene or nano ceramic coating for lasting depth and gloss.",
  s2T1: "Graphene protection",
  s2T2: "Nano ceramic coating",
  s2T3: "Wax protection",
  s2T4: "Indoor climate-lit bays",
  s2M1K: "Hours",
  s2M1V: "Daily · 11 AM – 1 AM",
  s2M2K: "Area",
  s2M2V: "Almazah, Heliopolis",
  s3Eyebrow: "Bay services · <b>02</b> / 03",
  s3Title: "Paint & scratch repair",
  s3Lead: "Bumper touch-ups, swirl correction, multi-stage polishing, and headlight restoration.",
  s3T1: "Paint restoration & polishing",
  s3T2: "Scratch & bumper repair",
  s3T3: "Headlight restoration",
  s3T4: "Agreed pricing upfront",
  s3M1K: "Team",
  s3M1V: "Mr. Youssef & Nour",
  s3M2K: "Focus",
  s3M2V: "Step-by-step inspection",
  s4Eyebrow: "Bay services · <b>03</b> / 03",
  s4Title: "Full car detailing & wash",
  s4Lead: "Deep interior cleaning, seat care, exterior wash, and detailing accessories in one bay.",
  s4T1: "Complete car detailing",
  s4T2: "Deep interior & seat cleaning",
  s4T3: "Exterior foam wash",
  s4T4: "Car accessories",
  s4M1K: "Phone",
  s4M1V: "010 55348484",
  s4M2K: "Open",
  s4M2V: "14 hours every day",
  s5Eyebrow: "From Google Maps · Real studio photos & reviews",
  s5Title: "Inside the bay.<br>From real drivers.",
  fig1: "Mercedes-AMG in Two Elvn bay",
  fig2: "Mini Cooper finished gloss",
  fig3: "BMW M-Sport front polish",
  fig4: "VW Passat detailing bay",
  fig5: "BMW sedan gloss check",
  fig6: "Mitsubishi Lancer front care",
  s5Note: "Quotes copied verbatim from Two Elvn - Auto detailing's public Google Maps reviews.",
  s6Eyebrow: "Verified numbers · Google Maps",
  s6Title: "Rated 4.8 across<br>167 reviews.",
  st1T: "Google rating",
  st1D: "Verified score across 167 driver reviews.",
  st2T: "Reviews",
  st2D: "Praising cleanliness, scratch repair, and follow-up.",
  st3T: "Hours daily",
  st3D: "Open from 11:00 AM until 1:00 AM.",
  st4T: "Days a week",
  st4D: "Open every day including weekends.",
  s7Eyebrow: "Location & Contact",
  s7Title: "Drive into<br>Almazah bay.",
  lblAddr: "Address",
  valAddr: "Parking, Almazah, Heliopolis, Cairo Governorate 4461145",
  lblHours: "Opening hours",
  valHours: "Daily: 11:00 AM – 1:00 AM",
  lblPhone: "Phone / WhatsApp",
  mapLink: "Open on Google Maps",
  chip1: "Nano / Graphene",
  chip2: "Polish & scratches",
  chip3: "Full detailing",
  phName: "Your name",
  phContact: "Car model & phone (demo only)",
  formBtn: "Send booking (demo)",
  formNote: "This is a demo: nothing was sent. Call 010 55348484 to reach Two Elvn.",
  giantWord: "TWO ELVN",
  footerCopy: "© Two Elvn - Auto detailing · Almazah, Heliopolis (Demo built from Google Maps listing)",
  backTop: "Back to top ↑",
};

const AR_CACHE = { text: {}, html: {}, ph: {} };
document.querySelectorAll("[data-i18n]").forEach((el) => { AR_CACHE.text[el.dataset.i18n] = el.textContent; });
document.querySelectorAll("[data-i18n-html]").forEach((el) => { AR_CACHE.html[el.dataset.i18nHtml] = el.innerHTML; });
document.querySelectorAll("[data-i18n-ph]").forEach((el) => { AR_CACHE.ph[el.dataset.i18nPh] = el.getAttribute("placeholder"); });

const langToggle = document.getElementById("langToggle");
const altSec = document.getElementById("work");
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
