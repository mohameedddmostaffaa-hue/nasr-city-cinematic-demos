// Page behaviour + bilingual switcher (Egyptian Arabic default, English toggle).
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
  brand: "ECLAT D'OR",
  navCollections: "Collections",
  navReviews: "Reviews",
  navFacts: "At a glance",
  navContact: "Visit",
  navCta: "Inquire",
  ratingBadge: "<b>4.6 ★</b> · 79 Google reviews · Nasr City",
  s1Eyebrow: "Abbas El-Akkad · Nasr City",
  s1Title: "Gold & BTC<br><em>you can trust.</em>",
  s1Lead: "Eclat D'or Jewellery on Mohammed Hussein Haykal St., parallel to Abbas El-Akkad — wedding rings, fine gold chains, and authorized BTC ingots served by Mr. Youssef and Mr. Peter.",
  s1BtnPrimary: "Visit & inquire",
  s1BtnGhost: "See collections",
  scrollHint: "Scroll",
  s2Eyebrow: "In store · <b>01</b> / 03",
  s2Title: "Gold chains & bracelets",
  s2Lead: "Curb, figaro, and everyday gold pieces weighed and priced openly in front of you.",
  s2T1: "Solid curb & figaro chains",
  s2T2: "Bracelets & daily wear",
  s2T3: "Transparent workshop pricing",
  s2T4: "In-store inspection & pickup",
  s2M1K: "Hours",
  s2M1V: "Mon–Sat · 12:30 PM – 11 PM",
  s2M2K: "Sunday",
  s2M2V: "Closed",
  s3Eyebrow: "In store · <b>02</b> / 03",
  s3Title: "Wedding rings & necklaces",
  s3Lead: "Layered gold sets, gift pieces, and wedding bands families have returned to for over 10 years.",
  s3T1: "Bridal & wedding rings",
  s3T2: "Layered rope & curb necklaces",
  s3T3: "Gift-ready presentation",
  s3T4: "10+ years trusted service",
  s3M1K: "Service",
  s3M1V: "In-store shopping & pickup",
  s3M2K: "Team",
  s3M2V: "Mr. Youssef & Mr. Peter",
  s4Eyebrow: "In store · <b>03</b> / 03",
  s4Title: "Authorized BTC ingots",
  s4Lead: "Certified gold bars, sovereign medallions, and direct bullion rates from an authorized BTC dealer.",
  s4T1: "Authorized BTC dealer",
  s4T2: "Gold ingots & coin pendants",
  s4T3: "Sealed authentic packaging",
  s4T4: "Honest market guidance",
  s4M1K: "Phone",
  s4M1V: "012 86668920",
  s4M2K: "Area",
  s4M2V: "23 Mohammed Hussein Haykal St.",
  s5Eyebrow: "From Google Maps · Real photos & reviews",
  s5Title: "Inside the boutique.<br>In customers' words.",
  fig1: "Storefront · Abbas El-Akkad area",
  fig2: "Gold chains collection",
  fig3: "Layered necklaces & sets",
  fig4: "Sovereign gold medallion",
  fig5: "Disc chain necklace",
  fig6: "Daily & occasion wear",
  s5Note: "Quotes copied verbatim from Eclat D'or Jewellery's public Google Maps reviews.",
  s6Eyebrow: "Verified numbers · Google Maps",
  s6Title: "Rated 4.6 across<br>79 reviews.",
  st1T: "Google rating",
  st1D: "Verified score across 79 customer reviews.",
  st2T: "Reviews",
  st2D: "Highlighting honesty, pricing, and friendly service.",
  st3T: "Years+",
  st3D: "Long-standing customers buying family gold & gifts.",
  st4T: "Days a week",
  st4D: "Open Monday through Saturday, 12:30 PM – 11:00 PM.",
  s7Eyebrow: "Showroom & Contact",
  s7Title: "Visit us off<br>Abbas El-Akkad.",
  lblAddr: "Address",
  valAddr: "23 Mohammed Hussein Haykal (parallel to Abbas El-Akkad), Nasr City, Cairo 11311",
  lblHours: "Opening hours",
  valHours: "Mon – Sat: 12:30 PM – 11:00 PM · Sunday: Closed",
  lblPhone: "Phone / WhatsApp",
  mapLink: "Open on Google Maps",
  chip1: "Wedding rings",
  chip2: "BTC bullion",
  chip3: "Gold chains & gifts",
  phName: "Your name",
  phContact: "Phone or note (demo only)",
  formBtn: "Send inquiry (demo)",
  formNote: "This is a demo: nothing was sent. Call 012 86668920 to reach the showroom.",
  giantWord: "ECLAT D'OR",
  footerCopy: "© Eclat D'or Jewellery · Nasr City, Cairo (Demo built from Google Maps listing)",
  backTop: "Back to top ↑",
};

const AR_CACHE = { text: {}, html: {}, ph: {} };
document.querySelectorAll("[data-i18n]").forEach((el) => { AR_CACHE.text[el.dataset.i18n] = el.textContent; });
document.querySelectorAll("[data-i18n-html]").forEach((el) => { AR_CACHE.html[el.dataset.i18nHtml] = el.innerHTML; });
document.querySelectorAll("[data-i18n-ph]").forEach((el) => { AR_CACHE.ph[el.dataset.i18nPh] = el.getAttribute("placeholder"); });

const langToggle = document.getElementById("langToggle");
const altSec = document.getElementById("reviews");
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
