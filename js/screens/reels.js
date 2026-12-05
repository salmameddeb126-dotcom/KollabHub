// ------------------------------------------------------------
// Reels — format court vertical, côté marques & créateurs
// ------------------------------------------------------------
import { state, infById, totalFollowers } from "../store.js";
import { t } from "../i18n.js";
import {
  icon, esc, fmtFollowers, avatarHTML, verifiedHTML, toast,
} from "../ui.js";
import { reels } from "../data.js";
import { messageSheet } from "./feed.js";

let liked = new Set();

export function render() {
  const role = state.role;
  const slides = reels.map((r, idx) => {
    const inf = infById(r.infId);
    if (!inf) return "";
    const fav = state.favorites.includes(r.infId);
    const likes = r.likes + (liked.has(r.id) ? 1 : 0);
    return `<article class="feed-slide" data-slide="${idx}" data-reel="${r.id}" data-inflight="${r.infId}">
      <img class="cover" src="${r.poster}" alt="${esc(r.title)}" draggable="false" ${idx === 0 ? "" : 'loading="lazy"'}>
      <div class="feed-shade"></div>
      <div class="reel-chip"><span class="rc-play">${icon("play", 11)}</span><span>Reel</span><span class="rc-dur">${r.dur}</span></div>
      <div class="reel-views">${icon("eye", 12)} ${fmtFollowers(r.views)}</div>

      <div class="feed-rail">
        <button class="rail-btn" data-nav="inf" data-id="${inf.id}">
          <span class="rb-avatar">${avatarHTML(inf, "")}<span class="rb-plus">${icon("plus", 11)}</span></span>
          <span>Profil</span>
        </button>
        <button class="rail-btn ${liked.has(r.id) ? "liked" : ""}" data-reel-like="${r.id}" data-likes="${r.likes}">
          <span class="rb-ic">${icon("heart", 22)}</span>
          <span data-reel-count="${r.id}">${fmtFollowers(likes)}</span>
        </button>
        <button class="rail-btn" data-reel-msg="${inf.id}">
          <span class="rb-ic">${icon("chat", 21)}</span>
          <span>Message</span>
        </button>
        <button class="rail-btn ${fav ? "saved" : ""}" data-fav="${inf.id}">
          <span class="rb-ic">${icon("bookmark", 21)}</span>
          <span>${fav ? "Enregistré" : "Favori"}</span>
        </button>
        <button class="rail-btn" data-reel-share="${r.id}">
          <span class="rb-ic">${icon("share", 20)}</span>
          <span>Partager</span>
        </button>
      </div>

      <div class="feed-info">
        <div class="feed-name">${esc(inf.name)} ${verifiedHTML(inf, 16)}</div>
        <div class="feed-meta">
          <span>${esc(inf.catLabel)}</span><span class="sep"></span>
          <span>${fmtFollowers(totalFollowers(inf))} ${t("common.followers")}</span><span class="sep"></span>
          <span>${fmtFollowers(r.likes)} <span>likes</span></span>
        </div>
        <p class="feed-tagline">${esc(r.caption)}</p>
        <div class="row gap-6 wrap mt-6">${r.hashtags.map((h) => `<span class="reel-tag">${esc(h)}</span>`).join("")}</div>
        <div class="feed-actions">
          ${role === "brand" ? `
            <button class="btn glass" data-nav="inf" data-id="${inf.id}">${icon("user", 15)} Profil</button>
            <button class="btn glass" data-reel-msg="${inf.id}">${icon("chat", 15)} ${t("common.message")}</button>
            <button class="btn primary-feed grow" data-nav="create-offer" data-id="${inf.id}">${icon("gift", 15)} ${t("common.offer")}</button>
          ` : `
            <button class="btn glass grow" data-nav="inf" data-id="${inf.id}">${icon("user", 15)} Voir le profil</button>
            <button class="btn glass" data-fav="${inf.id}">${icon("bookmark", 17)}</button>
          `}
        </div>
      </div>
    </article>`;
  }).join("");

  return `<div class="screen feed-screen flat">
    <div class="feed-top">
      <button class="iconbtn on-dark sm" style="position:absolute;left:14px;top:10px" data-back aria-label="${t("common.back")}">${icon("arrowLeft", 18, "rtl-flip")}</button>
      <span class="feed-tab active" style="pointer-events:none">${icon("play", 12)} Reels</span>
      <button class="iconbtn on-dark sm" style="position:absolute;right:14px;top:10px" data-root="explore" aria-label="${t("common.search")}">${icon("search", 18)}</button>
    </div>
    <div class="feed" id="reels-feed">${slides}</div>
    <div class="feed-progress" id="reels-progress">${reels.map((_, i) => `<i class="${i === 0 ? "on" : ""}"></i>`).join("")}</div>
    <div class="feed-hint">${icon("chevronDown", 15)}<span>Glissez pour découvrir</span></div>
  </div>`;
}

export function mount() {
  document.querySelectorAll("[data-reel-like]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.reelLike;
    const wasLiked = liked.has(id);
    if (wasLiked) liked.delete(id); else liked.add(id);
    b.classList.toggle("liked", !wasLiked);
    const countEl = document.querySelector(`[data-reel-count="${id}"]`);
    if (countEl) countEl.textContent = fmtFollowers(Number(b.dataset.likes) + (wasLiked ? 0 : 1));
    if (!wasLiked) b.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 260 });
  }));

  document.querySelectorAll("[data-reel-msg]").forEach((b) => b.addEventListener("click", () => messageSheet(b.dataset.reelMsg)));

  document.querySelectorAll("[data-reel-share]").forEach((b) => b.addEventListener("click", async () => {
    const r = reels.find((x) => x.id === b.dataset.reelShare);
    const inf = infById(r?.infId);
    try { await navigator.clipboard.writeText(`${location.origin}/#reel/${r?.id}`); } catch {}
    toast("Lien du reel copié", "success");
    if (inf) b.closest(".feed-slide")?.animate?.([{ filter: "brightness(1.15)" }, { filter: "brightness(1)" }], { duration: 260 });
  }));

  const feed = document.getElementById("reels-feed");
  const dots = [...document.querySelectorAll("#reels-progress i")];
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
