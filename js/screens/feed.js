// ------------------------------------------------------------
// Fil vertical plein écran (style TikTok)
// ------------------------------------------------------------
import { state, infById, totalFollowers, toggleFavorite, myBrandId, notifUnread } from "../store.js";
import { t } from "../i18n.js";
import {
  icon, esc, fmtMoney, fmtFollowers, avatarHTML, verifiedHTML, starsHTML,
  fmtDate, openSheet, toast, statusLabel,
} from "../ui.js";
import { rerender, nav, go } from "../nav.js";
import { notificationsSheet } from "../sheets.js";

const ORDER = ["inf1", "inf5", "inf3", "inf4", "inf6", "inf2"];
const LIKES = { inf1: 18400, inf5: 31200, inf3: 26700, inf4: 12900, inf6: 9800, inf2: 15600 };
let tab = "for";
let liked = new Set();

const nextFree = (inf) => {
  for (let i = 1; i <= 21; i++) if (!inf.busyDays.includes(i)) return fmtDate(Date.now() + i * 86400000, { weekday: true });
  return "—";
};

export function render() {
  const role = state.role;
  let ids = ORDER;
  if (tab === "fav") ids = state.favorites.filter((id) => ORDER.includes(id));
  if (!ids.length) {
    return `<div class="screen feed-screen flat" style="display:flex;align-items:center;justify-content:center;padding:40px">
      <div class="empty"><div class="e-ic">${icon("heart", 26)}</div><div class="e-title">Aucun favori pour l'instant</div><div class="e-sub">Ajoutez des créateurs à vos favoris depuis le fil ou l'explorateur.</div><div class="row gap-8"><button class="btn sm" data-root="explore">Explorer les profils</button><button class="btn ghost sm" data-feedtab="for">Retour au fil</button></div></div>
    </div>`;
  }

  const slides = ids.map((id, idx) => {
    const inf = infById(id);
    if (!inf) return "";
    const fav = state.favorites.includes(id);
    const likes = LIKES[id] + (liked.has(id) ? 1 : 0);
    return `<article class="feed-slide" data-slide="${idx}" data-inflight="${id}">
      ${inf.photo ? `<img class="cover" src="${inf.photo}" alt="${esc(inf.name)}" draggable="false" ${idx === 0 ? "" : 'loading="lazy"'}>` : `<div class="xgrad" style="background:linear-gradient(135deg,#8B5CF6,#3B82F6)">${esc(inf.name.split(" ").map((w) => w[0]).join(""))}</div>`}
      <div class="feed-shade"></div>

      <div class="feed-rail">
        <button class="rail-btn" data-nav="inf" data-id="${id}">
          <span class="rb-avatar">${avatarHTML(inf, "")}<span class="rb-plus">${icon("plus", 11)}</span></span>
          <span>Profil</span>
        </button>
        <button class="rail-btn ${liked.has(id) ? "liked" : ""}" data-like="${id}">
          <span class="rb-ic">${icon("heart", 22)}</span>
          <span data-like-count="${id}">${fmtFollowers(likes)}</span>
        </button>
        <button class="rail-btn" data-msg="${id}">
          <span class="rb-ic">${icon("chat", 21)}</span>
          <span>Message</span>
        </button>
        <button class="rail-btn ${fav ? "saved" : ""}" data-fav="${id}">
          <span class="rb-ic">${icon("bookmark", 21)}</span>
          <span>${fav ? "Enregistré" : "Favori"}</span>
        </button>
        <button class="rail-btn" data-share="${id}">
          <span class="rb-ic">${icon("share", 20)}</span>
          <span>Partager</span>
        </button>
      </div>

      <div class="feed-info">
        <div class="feed-name">${esc(inf.name)} ${verifiedHTML(inf, 16)}</div>
        <div class="feed-meta">
          <span>${esc(inf.catLabel)}</span><span class="sep"></span>
          <span>${fmtFollowers(totalFollowers(inf))} ${t("common.followers")}</span><span class="sep"></span>
          <span>${esc(inf.city)}</span>
        </div>
        <div class="row gap-6 mt-6">
          <span style="color:var(--gold);display:inline-flex">${starsHTML(inf.rating, 12)}</span>
          <span class="small" style="color:#fff;font-weight:700">${inf.rating.toFixed(1)}</span>
          <span class="small" style="color:rgba(255,255,255,.6)">(${inf.reviewsCount} ${t("common.reviews")})</span>
        </div>
        <p class="feed-tagline">${esc(inf.caption || inf.tagline)}</p>
        <div class="feed-price"><span>${t("common.from")}</span><b>${fmtMoney(inf.priceFrom)}</b><span>· ${t("feed.nextAvail")} ${nextFree(inf)}</span></div>

        <div class="feed-actions">
          ${role === "brand" ? `
            <button class="btn glass" data-nav="inf" data-id="${id}">${icon("user", 15)} Profil</button>
            <button class="btn glass" data-msg="${id}">${icon("chat", 15)} ${t("common.message")}</button>
            <button class="btn primary-feed grow" data-nav="create-offer" data-id="${id}">${icon("gift", 15)} ${t("common.offer")}</button>
            <button class="btn glass icon-only" data-compare="${id}" title="${t("common.compare")}" style="${state.compare.includes(id) ? "color:var(--gold);border-color:rgba(252,211,77,.5)" : ""}">${icon("columns", 17)}</button>
          ` : `
            <button class="btn glass grow" data-nav="inf" data-id="${id}">${icon("user", 15)} Voir le profil</button>
            <button class="btn glass" data-compare="${id}">${icon("columns", 16)} ${t("common.compare")}</button>
            <button class="btn glass icon-only" data-fav="${id}">${icon("bookmark", 17)}</button>
          `}
        </div>
      </div>
    </article>`;
  }).join("");

  return `<div class="screen feed-screen flat">
    <div class="feed-top">
      <button class="iconbtn on-dark sm" style="position:absolute;left:14px;top:10px" data-sheet="notifs" aria-label="${t("common.notifications")}">
        ${icon("bell", 18)}${notifUnread() ? '<span class="dotcount" style="border-color:#000">' + notifUnread() + "</span>" : ""}
      </button>
      <button class="feed-tab ${tab === "for" ? "active" : ""}" data-feedtab="for">Pour vous</button>
      <button class="feed-tab" data-root="reels">${icon("play", 11)} Reels</button>
      <button class="feed-tab ${tab === "fav" ? "active" : ""}" data-feedtab="fav">Favoris</button>
      <button class="iconbtn on-dark sm" style="position:absolute;right:14px;top:10px" data-root="explore" aria-label="${t("common.search")}">${icon("search", 18)}</button>
    </div>
    <div class="feed" id="feed">${slides}</div>
    <div class="feed-progress" id="feed-progress">${ids.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</div>
    <div class="feed-hint">${icon("chevronDown", 15)}<span>Glissez pour découvrir</span></div>
  </div>`;
}

export function messageSheet(infId) {
  const inf = infById(infId);
  const existing = state.offers
    .filter((o) => o.brandId === myBrandId() && o.infId === infId && o.status !== "cancelled")
    .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
  openSheet({
    title: "Message à " + inf.name.split(" ")[0],
    body: `<div class="row gap-12 mb-16">${avatarHTML(inf, "md")}<div><div class="h3">${esc(inf.name)} ${verifiedHTML(inf, 14)}</div><div class="tiny faint"><span>${esc(inf.catLabel)}</span> · ${esc(inf.city)}</div></div></div>
      <div class="notice mb-16"><span class="notice-ic">${icon("info", 16)}</span><span>Sur KollabHub, un fil de discussion est rattaché à chaque offre. Les coordonnées personnelles restent masquées jusqu'au paiement.</span></div>
      ${existing.length ? `<div class="stack gap-8">${existing.slice(0, 3).map((o) => `
        <button class="listrow" data-openchat="${o.id}" style="border:1px solid var(--line);border-radius:14px;padding:12px 13px;background:var(--surface)">
          <span class="lr-icon accent">${icon("chat", 18)}</span>
          <span class="grow"><span class="h4" style="display:block">${esc(o.title)}</span><span class="tiny faint">${statusLabel(o.status)} · ${fmtMoney(o.price)}</span></span>
          <span class="lr-arrow">${icon("chevronRight", 16)}</span>
        </button>`).join("")}</div>` : `<p class="body mb-16">Aucune conversation pour l'instant. Envoyez une offre pour ouvrir un fil de discussion avec ${esc(inf.name.split(" ")[0])}.</p>`}
      `,
    foot: `<button class="btn ghost grow" data-close>Fermer</button><button class="btn grow" data-newoffer="${infId}">${icon("gift", 16)} Nouvelle offre</button>`,
    onMount: (close, root) => {
      root.querySelectorAll("[data-openchat]").forEach((b) => b.addEventListener("click", () => { close(); nav("chat", { offerId: b.dataset.openchat }); }));
      root.querySelector("[data-newoffer]")?.addEventListener("click", () => { close(); nav("create-offer", { id: infId }); });
    },
  });
}

export function mount() {
  document.querySelectorAll("[data-feedtab]").forEach((b) => b.addEventListener("click", () => {
    tab = b.dataset.feedtab;
    rerender();
  }));

  document.querySelectorAll("[data-like]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.like;
    const isLiked = liked.has(id);
    if (isLiked) liked.delete(id); else liked.add(id);
    b.classList.toggle("liked", !isLiked);
    const countEl = document.querySelector(`[data-like-count="${id}"]`);
    if (countEl) countEl.textContent = fmtFollowers(LIKES[id] + (isLiked ? 0 : 1));
    if (!isLiked) {
      b.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 260 });
    }
  }));

  document.querySelectorAll("[data-msg]").forEach((b) => b.addEventListener("click", () => messageSheet(b.dataset.msg)));

  document.querySelectorAll("[data-share]").forEach((b) => b.addEventListener("click", async () => {
    const inf = infById(b.dataset.share);
    try { await navigator.clipboard.writeText(`${location.origin}/#${inf.handle}`); } catch {}
    toast("Lien du profil copié", "success");
  }));

  const feed = document.getElementById("feed");
  const dots = [...document.querySelectorAll("#feed-progress i")];
  if (feed && dots.length) {
    const slides = [...feed.querySelectorAll(".feed-slide")];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && e.intersectionRatio > 0.55) {
          const i = Number(e.target.dataset.slide);
          dots.forEach((d, k) => d.classList.toggle("on", k === i));
        }
      });
    }, { root: feed, threshold: [0.55] });
    slides.forEach((s) => io.observe(s));
  }
}
