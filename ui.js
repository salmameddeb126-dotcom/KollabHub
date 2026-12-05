// ------------------------------------------------------------
// Composants UI, icônes et formatage
// ------------------------------------------------------------
import { t, tf, currentLang, translateText, applyTranslations } from "./i18n.js";

const P = {
  home: '<path d="M3 10.7 12 3l9 7.7V21a1 1 0 0 1-1 1h-5.4v-7H9.4v7H4a1 1 0 0 1-1-1z"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  clipboard: '<rect x="8" y="2.5" width="8" height="4.5" rx="1.4"/><path d="M16 4.8h1.6A2.4 2.4 0 0 1 20 7.2v12.4a2.4 2.4 0 0 1-2.4 2.4H6.4A2.4 2.4 0 0 1 4 19.6V7.2a2.4 2.4 0 0 1 2.4-2.4H8"/><path d="M8.5 12h7M8.5 16h4.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.4"/><path d="M16 3v4M8 3v4M3 10.5h18"/>',
  calendarCheck: '<rect x="3" y="5" width="18" height="16" rx="2.4"/><path d="M16 3v4M8 3v4M3 10.5h18M9 15l2 2 4-4"/>',
  chat: '<path d="M21 11.6a8.4 8.4 0 0 1-8.6 8.3 9 9 0 0 1-3.8-.8L3 21l1.8-4.7a8.2 8.2 0 0 1-.9-3.7A8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.6z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  users: '<circle cx="9" cy="8" r="3.6"/><path d="M2.5 20.5a6.5 6.5 0 0 1 13 0M16.5 4.9a3.6 3.6 0 0 1 0 6.6M18 14.6a6.5 6.5 0 0 1 3.5 5.9"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m16.6 16.6 4.4 4.4"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  heart: '<path d="M20.8 4.6a5.4 5.4 0 0 0-7.7 0L12 5.7l-1.1-1.1a5.4 5.4 0 1 0-7.7 7.7l1.1 1.1L12 21l7.7-7.6 1.1-1.1a5.4 5.4 0 0 0 0-7.7z"/>',
  bookmark: '<path d="M6.5 3h11A1.5 1.5 0 0 1 19 4.5V21l-7-4.6L5 21V4.5A1.5 1.5 0 0 1 6.5 3z"/>',
  badge: '<path d="M12 2.6 14.5 4.6l3.1-.3 1 3 2.8 1.5-.9 3 .9 3-2.8 1.5-1 3-3.1-.3L12 22.1l-2.5-2-3.1.3-1-3L2.6 15.9l.9-3-.9-3L5.4 7.3l1-3 3.1.3z"/><path d="m8.9 12.1 2.1 2.1 4.2-4.2"/>',
  share: '<path d="M4 12.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6.5"/><path d="M16 7l-4-4-4 4M12 3v13"/>',
  play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',
  send: '<path d="M21.5 2.5 11 13"/><path d="M21.5 2.5 15 21.5l-4-8.5-8.5-4z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  bell: '<path d="M18 8.5a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 14.5 18 8.5z"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>',
  moon: '<path d="M20.8 13.2A8.5 8.5 0 1 1 10.8 3.2a6.8 6.8 0 0 0 10 10z"/>',
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.6M12 19.4V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.6M19.4 12H22M4.2 19.8 6 18M18 6l1.8-1.8"/>',
  wallet: '<path d="M20 8V6.5A2.5 2.5 0 0 0 17.5 4H5.6A2.6 2.6 0 0 0 3 6.6V18a3 3 0 0 0 3 3h13a2 2 0 0 0 2-2v-2"/><path d="M3 7.2h16.4A1.6 1.6 0 0 1 21 8.8v6.4a1.6 1.6 0 0 1-1.6 1.6H16a2.4 2.4 0 0 1 0-4.8h5"/><circle cx="16.6" cy="12" r=".8" fill="currentColor" stroke="none"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2.6"/><path d="M2.5 10h19M6 15h4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9.2"/><path d="m8 12.2 2.6 2.6 5.4-5.6"/>',
  clock: '<circle cx="12" cy="12" r="9.2"/><path d="M12 7v5.3l3.4 2"/>',
  more: '<circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.58 15a1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1z"/>',
  logout: '<path d="M9.5 21H5.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 16.5l4.5-4.5L16 7.5M20.5 12H9.5"/>',
  camera: '<path d="M4.5 7.5h2.6L9 5h6l1.9 2.5h2.6A2.4 2.4 0 0 1 22 9.9v8.2a2.4 2.4 0 0 1-2.4 2.4H4.5a2.4 2.4 0 0 1-2.5-2.4V9.9a2.4 2.4 0 0 1 2.5-2.4z"/><circle cx="12" cy="13.8" r="3.6"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22M8.5 22h7"/>',
  file: '<path d="M14 2.5H6.8A2.3 2.3 0 0 0 4.5 4.8v14.4a2.3 2.3 0 0 0 2.3 2.3h10.4a2.3 2.3 0 0 0 2.3-2.3V8z"/><path d="M14 2.5V8h5.5M8.5 13h7M8.5 17h4.5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2.6"/><circle cx="8.7" cy="8.7" r="1.7"/><path d="m3.5 17.5 5-5 4 4 3-3 5 5"/>',
  location: '<path d="M20 10.3c0 6-8 11.2-8 11.2s-8-5.2-8-11.2a8 8 0 1 1 16 0z"/><circle cx="12" cy="10.3" r="2.8"/>',
  globe: '<circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c2.5 2.6 3.8 5.8 3.8 9.2s-1.3 6.6-3.8 9.2c-2.5-2.6-3.8-5.8-3.8-9.2S9.5 5.4 12 2.8z"/>',
  trend: '<path d="m3 16.5 5.5-5.5 4 4L21 6.5"/><path d="M15.5 6.5H21V12"/>',
  shield: '<path d="M12 2.8 4.5 5.9v5.4c0 5 3.2 8.6 7.5 10 4.3-1.4 7.5-5 7.5-10V5.9z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.3"/>',
  lock: '<rect x="4.5" y="10" width="15" height="11" rx="2.4"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10M12 14.5v2.5"/>',
  receipt: '<path d="M5 2.8h14v18.4l-2.3-1.6-2.3 1.6-2.4-1.6-2.3 1.6L7.3 19.6 5 21z"/><path d="M9 7.5h6M9 11h6M9 14.5h3.5"/>',
  coins: '<ellipse cx="9" cy="6.5" rx="5.5" ry="2.6"/><path d="M3.5 6.5v4c0 1.4 2.5 2.6 5.5 2.6s5.5-1.2 5.5-2.6v-4"/><path d="M3.5 10.5v4c0 1.4 2.5 2.6 5.5 2.6 1 0 2-.1 2.9-.4"/><ellipse cx="16.5" cy="15.5" rx="4.5" ry="2.2"/><path d="M12 15.5v3c0 1.2 2 2.2 4.5 2.2s4.5-1 4.5-2.2v-3"/>',
  columns: '<rect x="3" y="4" width="7.5" height="16" rx="1.8"/><rect x="13.5" y="4" width="7.5" height="16" rx="1.8"/>',
  alert: '<path d="M10.6 3.6 2.5 18a1.6 1.6 0 0 0 1.4 2.4h16.2a1.6 1.6 0 0 0 1.4-2.4L13.4 3.6a1.6 1.6 0 0 0-2.8 0z"/><path d="M12 9v4.5M12 17.2v.1"/>',
  video: '<rect x="2.5" y="5.5" width="13" height="13" rx="2.6"/><path d="m15.5 12 6-3.5v11l-6-3.5z"/>',
  eye: '<path d="M2.2 12S5.6 5.5 12 5.5 21.8 12 21.8 12 18.4 18.5 12 18.5 2.2 12 2.2 12z"/><circle cx="12" cy="12" r="3.2"/>',
  ban: '<circle cx="12" cy="12" r="9.2"/><path d="m5.6 5.6 12.8 12.8"/>',
  trash: '<path d="M3.5 6.5h17M8.5 6.5V4.2A1.7 1.7 0 0 1 10.2 2.5h3.6a1.7 1.7 0 0 1 1.7 1.7v2.3M6 6.5l1 13.2a2 2 0 0 0 2 1.8h6a2 2 0 0 0 2-1.8l1-13.2M10 11v6M14 11v6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7.5 18.5l-4 1 1-4z"/>',
  download: '<path d="M12 3v12M7.5 10.5 12 15l4.5-4.5M4 19.5h16"/>',
  upload: '<path d="M12 16V4M7.5 8.5 12 4l4.5 4.5M4 20h16"/>',
  phone: '<path d="M6.6 2.8h3l1.5 4.5-2.2 1.5a13 13 0 0 0 6.3 6.3l1.5-2.2 4.5 1.5v3a2.2 2.2 0 0 1-2.4 2.2A16.6 16.6 0 0 1 4.4 5.2a2.2 2.2 0 0 1 2.2-2.4z"/>',
  mail: '<rect x="2.5" y="4.5" width="19" height="15" rx="2.4"/><path d="m3.5 6 8.5 6.4L20.5 6"/>',
  sparkles: '<path d="m12 3 1.9 4.9L19 9.8l-5.1 1.9L12 16.6l-1.9-4.9L5 9.8l5.1-1.9z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5"/><path d="M12 8S9.5 3 7 4.5 8.5 8 12 8zM12 8s2.5-5 5-3.5S15.5 8 12 8z"/>',
  bank: '<path d="M3 9.5 12 3l9 6.5M3 10.5h18M5 10.5V19M9.5 10.5V19M14.5 10.5V19M19 10.5V19M2.5 21h19"/>',
  truck: '<path d="M2.5 6.5h11v10h-11zM13.5 10h4l3 3v3.5h-7z"/><circle cx="6" cy="18.5" r="1.8"/><circle cx="17" cy="18.5" r="1.8"/>',
  info: '<circle cx="12" cy="12" r="9.2"/><path d="M12 11v5.5M12 7.6v.1"/>',
  xCircle: '<circle cx="12" cy="12" r="9.2"/><path d="m9 9 6 6M15 9l-6 6"/>',
  refresh: '<path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1"/><path d="M20.8 3.5v5h-5"/>',
  paperclip: '<path d="m21 11.5-8.8 8.8a5.5 5.5 0 0 1-7.8-7.8l9.2-9.2a3.7 3.7 0 0 1 5.2 5.2l-9.2 9.2a1.8 1.8 0 0 1-2.6-2.6l8.5-8.5"/>',
  smile: '<circle cx="12" cy="12" r="9.2"/><path d="M8 14.2a5 5 0 0 0 8 0M9 9.5v.1M15 9.5v.1"/>',
  flag: '<path d="M4.5 21V3.5h11l-.8 3 5.3 1.2-1.3 5.3-10.4-1.5-3.8.7"/>',
  briefcase: '<rect x="2.8" y="7" width="18.4" height="13.5" rx="2.4"/><path d="M8.5 7V5.2a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7M2.8 12h18.4"/>',
  megaphone: '<path d="M3 11v2.8a1.7 1.7 0 0 0 1.7 1.7H7l8.5 4.5v-15L7 9.3H4.7A1.7 1.7 0 0 0 3 11z"/><path d="M18.5 9a4.3 4.3 0 0 1 0 6M7 15.5V21"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  clockPlay: '<circle cx="12" cy="12" r="9.2"/><path d="M10 8.5l5 3.5-5 3.5z" fill="currentColor" stroke="none"/>',
  folder: '<path d="M3 7.2A2.2 2.2 0 0 1 5.2 5H9l2 2.4h7.8A2.2 2.2 0 0 1 21 9.6v8.2A2.2 2.2 0 0 1 18.8 20H5.2A2.2 2.2 0 0 1 3 17.8z"/>',
  starFill: '<path d="M12 2.6l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.7 6.1 20.8l1.2-6.6L2.4 9.6l6.7-.9z" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>',
  shieldCheck: '<path d="M12 2.8 4.5 5.9v5.4c0 5 3.2 8.6 7.5 10 4.3-1.4 7.5-5 7.5-10V5.9z"/><path d="m8.8 11.8 2.2 2.2 4.2-4.3"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  list: '<path d="M8.5 6h12M8.5 12h12M8.5 18h12M3.5 6h.1M3.5 12h.1M3.5 18h.1"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM21 14v.1M14 21v.1M21 17v4h-4"/>',
};

export function icon(name, size = 20, cls = "") {
  const body = P[name] || P.info;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const initialsOf = (name = "") => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export function avatarHTML(entity, size = "", extra = "") {
  if (!entity) return `<span class="avatar ${size} g1">?</span>`;
  const grad = entity.grad || "g1";
  const photo = entity.photo || entity.logo || null;
  const initials = entity.initials || initialsOf(entity.name);
  return `<span class="avatar ${size} ${grad} ${extra}">${photo ? `<img src="${photo}" alt="${esc(entity.name)}" loading="lazy">` : esc(initials)}</span>`;
}

export function verifiedHTML(entity, size = 14) {
  if (!entity || !entity.verified) return "";
  const cls = entity.topVerified ? "gold" : "";
  return `<span class="verified ${cls}" title="${t("common.verified")}"><svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.8 14.8 4l3.5-.2 1.1 3.3 3 1.9-1 3.3 1 3.3-3 1.9-1.1 3.3-3.5-.2L12 22.2 9.2 20l-3.5.2-1.1-3.3-3-1.9 1-3.3-1-3.3 3-1.9 1.1-3.3 3.5.2z"/><path d="m8.6 12 2.3 2.3 4.5-4.6" stroke="var(--bg)" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
}

// ---------------- Formatage ----------------
const LOCALES = { fr: "fr-FR", en: "en-GB", ar: "ar-TN" };
const locale = () => LOCALES[currentLang()] || "fr-FR";

export function fmtMoney(n, suffix = true) {
  const v = Number(n) || 0;
  const s = v.toLocaleString(locale(), { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return suffix ? `${s}\u202FTND` : s;
}

export function fmtFollowers(n) {
  n = Number(n) || 0;
  const sep = currentLang() === "en" ? "." : ",";
  if (n >= 1e6) return (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1).replace(".", sep) + "\u202FM";
  if (n >= 1000) return Math.round(n / 1000) + "\u202Fk";
  return String(n);
}

const MONTHS = {
  fr: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ar: ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};
const MONTHS_LONG = {
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ar: ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};
const DAYS_SHORT = {
  fr: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ar: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
};

const startOfDay = (dt) => { const x = new Date(dt); x.setHours(0, 0, 0, 0); return x; };
export const dayDiff = (iso) => Math.round((startOfDay(iso) - startOfDay(new Date())) / 86400000);

export function fmtDate(iso, { weekday = false, time = false, long = false } = {}) {
  if (!iso) return "—";
  const lang = currentLang();
  const dt = new Date(iso);
  const months = long ? MONTHS_LONG[lang] || MONTHS_LONG.fr : MONTHS[lang] || MONTHS.fr;
  let s = `${dt.getDate()} ${months[dt.getMonth()]}`;
  if (weekday) s = (DAYS_SHORT[lang] || DAYS_SHORT.fr)[dt.getDay()] + " " + s;
  if (time) s += " · " + dt.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
  return s;
}

export function fmtDayLabel(iso) {
  if (!iso) return "—";
  const diff = dayDiff(iso);
  if (diff === 0) return t("time.today");
  if (diff === 1) return t("time.tomorrow");
  if (diff === -1) return t("time.yesterday");
  if (diff > 1 && diff < 7) return (DAYS_SHORT[currentLang()] || DAYS_SHORT.fr)[new Date(iso).getDay()] + " " + fmtDate(iso, { time: true });
  return fmtDate(iso, { weekday: true, time: true });
}

export function relTime(iso) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return t("time.now");
  if (mins < 60) return tf("time.minAgo", { n: mins });
  const h = Math.round(mins / 60);
  if (h < 24) return tf("time.hAgo", { n: h });
  if (h < 48) return t("time.yesterday");
  const dd = Math.round(h / 24);
  if (dd < 30) return tf("time.dAgo", { n: dd });
  return fmtDate(iso);
}

export function isOverdue(iso) { return dayDiff(iso) < 0; }

export function clockNow() {
  return new Date().toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
}

// ---------------- Statuts ----------------
export const STATUS = {
  pending: { key: "st.pending", cls: "amber", label: "En attente" },
  negotiating: { key: "st.negotiating", cls: "violet", label: "Négociation" },
  accepted: { key: "st.accepted", cls: "blue", label: "Acceptée" },
  in_progress: { key: "st.in_progress", cls: "blue", label: "En cours" },
  delivered: { key: "st.delivered", cls: "accent", label: "Livrée" },
  validated: { key: "st.validated", cls: "green", label: "Validée" },
  completed: { key: "st.completed", cls: "green", label: "Terminée" },
  cancelled: { key: "st.cancelled", cls: "gray", label: "Annulée" },
  dispute: { key: "st.dispute", cls: "red", label: "Litige" },
};

export function statusLabel(status) {
  const s = STATUS[status];
  return s ? (t(s.key) || s.label) : status;
}

export function statusPill(status, extra = "") {
  const s = STATUS[status] || { cls: "gray", label: status };
  return `<span class="pill ${s.cls} ${extra}"><i class="dot"></i>${esc(statusLabel(status))}</span>`;
}

export const STEP_KEYS = ["st.pending", "st.accepted", "st.in_progress", "st.delivered", "st.validated"];
export function stepperHTML(status) {
  const map = { pending: 0, negotiating: 0, accepted: 1, in_progress: 2, delivered: 3, validated: 4, completed: 4, cancelled: 0, dispute: 3 };
  const cur = map[status] ?? 0;
  return `<div class="stepper">${STEP_KEYS.map((key, i) => {
    const st = i < cur ? "done" : i === cur ? "current" : "";
    return `<div class="step ${st}"><span class="sdot">${i < cur ? icon("check", 11) : `<i style="width:5px;height:5px;border-radius:50%;background:currentColor"></i>`}</span><span class="slabel">${t(key)}</span></div>`;
  }).join("")}</div>`;
}

// ---------------- Étoiles ----------------
export function starsHTML(rating, size = 12) {
  const full = Math.round(Number(rating) || 0);
  let out = `<span class="stars">`;
  for (let i = 1; i <= 5; i++) {
    out += `<svg class="${i > full ? "off" : ""}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.7 6.1 20.8l1.2-6.6L2.4 9.6l6.7-.9z"/></svg>`;
  }
  return out + "</span>";
}

export function ratingInline(inf, withCount = true) {
  return `<span class="row gap-4" style="font-size:11.5px;font-weight:700;color:var(--muted)">
    <span style="color:var(--gold);display:inline-flex">${starsHTML(inf.rating, 11)}</span>
    ${inf.rating.toFixed(1)}${withCount ? `<span class="faint" style="font-weight:600">(${inf.reviewsCount})</span>` : ""}
  </span>`;
}

// ---------------- Overlays ----------------
export function openOverlay(html, { sheet = true, onMount } = {}) {
  const root = document.getElementById("overlays");
  root.innerHTML = `<div class="scrim"></div><div class="${sheet ? "sheet" : "modal"}" role="dialog" aria-modal="true">${html}</div>`;
  applyTranslations(root);
  root.classList.add("open");
  const scrim = root.querySelector(".scrim");
  const panel = root.querySelector(sheet ? ".sheet" : ".modal");
  requestAnimationFrame(() => { scrim.classList.add("show"); panel.classList.add("show"); });
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    scrim.classList.remove("show");
    panel.classList.remove("show");
    setTimeout(() => { root.innerHTML = ""; root.classList.remove("open"); }, 280);
  };
  scrim.addEventListener("click", close);
  root.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
  onMount?.(close, panel);
  return close;
}

export function sheetHTML({ title, body, foot = "", handle = true }) {
  return `${handle ? '<div class="sheet-handle"></div>' : ""}
    <div class="sheet-head">
      <div class="h2">${esc(title)}</div>
      <button class="iconbtn sm" data-close aria-label="${t("common.close")}">${icon("x", 17)}</button>
    </div>
    <div class="sheet-body">${body}</div>
    ${foot ? `<div class="sheet-foot">${foot}</div>` : ""}`;
}

export function openSheet({ title, body, foot, onMount }) {
  return openOverlay(sheetHTML({ title, body, foot }), { sheet: true, onMount });
}

export function openModal({ title, body, foot, onMount }) {
  return openOverlay(`
    <div class="modal-head">
      <div class="row between gap-12">
        <div class="h2">${esc(title)}</div>
        <button class="iconbtn sm plain" data-close>${icon("x", 16)}</button>
      </div>
    </div>
    <div class="modal-body">${body}</div>
    ${foot ? `<div class="modal-foot">${foot}</div>` : ""}`, { sheet: false, onMount });
}

export function confirmDialog({ title = t("common.confirm"), body = "", confirmLabel = t("common.confirm"), danger = false } = {}) {
  return new Promise((resolve) => {
    const close = openModal({
      title,
      body: `<p class="body">${body}</p>`,
      foot: `<button class="btn ghost grow" data-close>${t("common.cancel")}</button><button class="btn ${danger ? "danger" : ""} grow" id="confirm-yes">${esc(confirmLabel)}</button>`,
      onMount: (cl, root) => {
        root.querySelector("#confirm-yes").addEventListener("click", () => { cl(); resolve(true); });
        root.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => resolve(false)));
      },
    });
    document.getElementById("overlays").querySelector(".scrim").addEventListener("click", () => resolve(false));
  });
}

let toastTimer = 0;
export function toast(msg, kind = "success") {
  const root = document.getElementById("toasts");
  const el = document.createElement("div");
  el.className = "toast";
  const ic = kind === "error" ? "xCircle" : kind === "warn" ? "alert" : kind === "info" ? "info" : "checkCircle";
  const label = translateText(msg) ?? msg;
  el.innerHTML = `<span class="t-ic ${kind === "error" ? "err" : kind === "warn" ? "warn" : kind === "info" ? "info" : ""}">${icon(ic, 18)}</span><span>${esc(label)}</span>`;
  root.appendChild(el);
  const remove = () => { el.classList.add("out"); setTimeout(() => el.remove(), 250); };
  setTimeout(remove, 2800);
  toastTimer = toastTimer;
  return el;
}

// ---------------- Divers ----------------
export function counterpartOf(offer, role) {
  return role === "influencer" ? offer && null : null;
}

export function backdropImage(entity) {
  return entity.photo ? `<img class="cover" src="${entity.photo}" alt="${esc(entity.name)}">` : `<div class="hero-grad" style="background:${gradCss(entity.grad)}">${esc(initialsOf(entity.name))}</div>`;
}

export function gradCss(grad = "g1") {
  const map = {
    g1: "linear-gradient(135deg,#FF3D6E,#FF7A45)",
    g2: "linear-gradient(135deg,#8B5CF6,#3B82F6)",
    g3: "linear-gradient(135deg,#10B981,#14B8A6)",
    g4: "linear-gradient(135deg,#F59E0B,#EF4444)",
    g5: "linear-gradient(135deg,#EC4899,#8B5CF6)",
    g6: "linear-gradient(135deg,#06B6D4,#3B82F6)",
  };
  return map[grad] || map.g1;
}

export function sectionHead(title, linkLabel = "", act = "") {
  return `<div class="sectionhead"><div class="sh-title">${esc(title)}</div>${linkLabel ? `<button class="sh-link" data-act="${act}">${esc(linkLabel)}</button>` : ""}</div>`;
}

export function emptyState(ic, title, sub, cta = "") {
  return `<div class="empty"><div class="e-ic">${icon(ic, 26)}</div><div class="e-title">${esc(title)}</div><div class="e-sub">${esc(sub)}</div>${cta}</div>`;
}

export const platformRows = (inf) => [
  ["Instagram", inf.followers.instagram, "g5"],
  ["TikTok", inf.followers.tiktok, "g1"],
  ["YouTube", inf.followers.youtube, "g4"],
].filter(([, n]) => n > 0);

export function deadlineMeta(offer) {
  const dd = dayDiff(offer.deadline);
  if (dd < 0) return { label: tf("deadline.late", { n: Math.abs(dd) }), tone: "red" };
  if (dd === 0) return { label: t("time.today"), tone: "amber" };
  if (dd === 1) return { label: t("time.tomorrow"), tone: "amber" };
  return { label: tf("deadline.daysLeft", { n: dd }), tone: "gray" };
}
