// ------------------------------------------------------------
// Profils : media kit influenceur + espaces personnels
// ------------------------------------------------------------
import {
  state, infById, brandById, myInfId, totalFollowers,
  brandStats, influencerStats, commissionRate, setPublished, isPublished,
} from "../store.js";
import { t, tf } from "../i18n.js";
import {
  icon, esc, fmtMoney, fmtFollowers, fmtDate, avatarHTML, verifiedHTML,
  starsHTML, ratingInline, statusPill, openSheet, toast, gradCss, initialsOf,
  fmtDayLabel, dayDiff,
} from "../ui.js";
import { rerender, nav } from "../nav.js";
import { messageSheet } from "./feed.js";
import { replyReviewSheet, editProfileSheet, editBrandSheet, withdrawSheet } from "../sheets.js";

let tab = "tarifs";
const TABS = [["tarifs", "profile.tabRates"], ["audience", "profile.tabAudience"], ["portfolio", "profile.tabPortfolio"], ["avis", "profile.tabReviews"], ["dispo", "profile.tabDispo"]];

const RATE_ICON = { Story: "image", Reel: "video", Post: "grid", "Post Instagram": "grid", Pack: "gift", "Pack mensuel": "gift", Live: "megaphone", "Live gaming": "megaphone", "Coaching live": "megaphone", Déplacement: "location", "Pack voyage": "gift", YouTube: "play", "YouTube intégration": "play", Photos: "camera", "Tuto long format": "play" };

const rateIcon = (type) => RATE_ICON[type] || (type.includes("YouTube") ? "play" : type.includes("Pack") ? "gift" : "coins");

// ---------------- Profil public ----------------
export function renderInf(params) {
  const inf = infById(params.id) || infById(myInfId());
  if (!inf) return `<div class="screen"><div class="empty">Profil introuvable</div></div>`;
  const own = state.role === "influencer" && inf.id === myInfId();
  const isBrand = state.role === "brand";
  const fav = state.favorites.includes(inf.id);
  const comp = state.compare.includes(inf.id);
  const total = totalFollowers(inf);

  return `<div class="screen">
    <div class="profile-hero">
      ${inf.photo ? `<img class="cover" src="${inf.photo}" alt="${esc(inf.name)}">` : `<div class="hero-grad" style="background:${gradCss(inf.grad)}">${initialsOf(inf.name)}</div>`}
      <div class="hero-actions">
        <button class="iconbtn on-dark sm" data-back aria-label="${t("common.back")}">${icon("arrowLeft", 19, "rtl-flip")}</button>
        <div class="row gap-8">
          <button class="iconbtn on-dark sm" data-act="share" data-id="${inf.id}">${icon("share", 17)}</button>
          <button class="iconbtn on-dark sm" data-more="${inf.id}">${icon("more", 18)}</button>
        </div>
      </div>
    </div>

    <div class="profile-head">
      <div class="avatar-wrap">
        <span class="avatar-ring">${avatarHTML(inf, "xl", inf.ring ? "ring" : "")}</span>
        <div class="row gap-6" style="padding-bottom:6px">
          ${inf.topVerified ? `<span class="pill accent">${icon("sparkles", 11)} Top créateur</span>` : ""}
          <span class="pill green"><i class="dot"></i>Dispo</span>
        </div>
      </div>

      <div class="profile-name">${esc(inf.name)} ${verifiedHTML(inf, 19)}</div>
      <div class="profile-handle">${esc(inf.handle)}</div>
      <div class="profile-flags">
        <span class="row gap-4">${icon("location", 13)} ${esc(inf.city)}</span>
        <span style="width:3px;height:3px;border-radius:50%;background:var(--faint)"></span>
        <span class="row gap-4">${icon("globe", 13)} ${esc(inf.langs.join(" · "))}</span>
      </div>
      <p class="profile-bio">${esc(inf.bio)}</p>

      <div class="stats-row mt-16" style="grid-template-columns:repeat(4,1fr)">
        <div class="stat"><span class="stat-val">${fmtFollowers(total)}</span><span class="stat-lbl">Followers</span></div>
        <div class="stat"><span class="stat-val">${String(inf.engagement).replace(".", ",")} %</span><span class="stat-lbl">Engagement</span></div>
        <div class="stat"><span class="stat-val" style="color:var(--gold)">${inf.rating.toFixed(1)} ★</span><span class="stat-lbl">${tf("profile.reviewsCount", { n: inf.reviewsCount })}</span></div>
        <div class="stat"><span class="stat-val">${inf.stats.completed}</span><span class="stat-lbl">Collabs</span></div>
      </div>

      <div class="profile-cta">
        ${isBrand ? `
          <button class="btn ghost" data-msg="${inf.id}">${icon("chat", 16)} ${t("common.message")}</button>
          <button class="btn grow" data-nav="create-offer" data-id="${inf.id}">${icon("gift", 16)} Faire une offre</button>
        ` : own ? `
          <button class="btn grow" data-edit-profile>${icon("edit", 16)} Modifier mon profil</button>
        ` : `
          <button class="btn grow" data-fav="${inf.id}">${icon("bookmark", 16)} ${fav ? "Retirer des favoris" : "Ajouter aux favoris"}</button>
        `}
        <button class="iconbtn ${fav ? "soft" : ""}" data-fav="${inf.id}" style="${fav ? "color:var(--gold);border-color:rgba(252,211,77,.4)" : ""}" aria-label="${t("common.favorite")}">${icon("heart", 18)}</button>
        <button class="iconbtn ${comp ? "soft" : ""}" data-compare="${inf.id}" aria-label="${t("common.compare")}" style="${comp ? "color:var(--accent);border-color:rgba(255,61,110,.4)" : ""}">${icon("columns", 18)}</button>
      </div>

      <div class="notice mt-14" style="padding:10px 12px">
        <span class="notice-ic">${icon("lock", 15)}</span>
        <span>Téléphone et email visibles uniquement après acceptation de l'offre.</span>
      </div>
    </div>

    <div class="segmented mt-16" id="p-tabs">
      ${TABS.map(([k, key]) => `<button class="seg ${tab === k ? "active" : ""}" data-ptab="${k}">${t(key)}${k === "avis" ? ` (${inf.reviewsCount})` : ""}</button>`).join("")}
    </div>

    <div class="page" style="padding-top:2px">
      ${content(inf, own)}
    </div>
  </div>`;
}

function content(inf, own) {
  if (tab === "audience") return audienceTab(inf);
  if (tab === "portfolio") return portfolioTab(inf, own);
  if (tab === "avis") return reviewsTab(inf, own);
  if (tab === "dispo") return dispoTab(inf, own);
  return ratesTab(inf);
}

function ratesTab(inf) {
  return `
    <div class="row between mb-8"><div class="h3">Tarifs par service</div><span class="pill gray">${icon("lock", 11)} fixes</span></div>
    <div class="card tight">
      ${inf.rates.map(([type, price]) => `
        <div class="price-row">
          <div class="pr-type"><span class="pr-ic">${icon(rateIcon(type), 17)}</span><div><div class="h4">${esc(type)}</div><div class="tiny faint">Tarif indicatif · négociable</div></div></div>
          <div class="row gap-8"><b>${fmtMoney(price)}</b>${state.role === "brand" ? `<button class="iconbtn sm plain" data-nav="create-offer" data-id="${inf.id}" style="color:var(--accent)">${icon("plus", 15)}</button>` : ""}</div>
        </div>`).join("")}
    </div>
    <div class="notice mt-14"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>${tf("profile.escrowNote", { n: Math.round(commissionRate() * 100) })}</span></div>
    <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Les prochains jours</span><button class="sh-link" data-ptab="dispo">Tout voir</button></div>
    <div class="avail-strip">${availabilityDays(inf, 7)}</div>
  `;
}

const WEEK_LOCALE = { fr: "fr-FR", en: "en-GB", ar: "ar-TN" };

function availabilityDays(inf, count = 14) {
  const DAY = 86400000;
  const locale = WEEK_LOCALE[state.lang] || "fr-FR";
  return Array.from({ length: count }, (_, i) => {
    const dt = new Date(Date.now() + i * DAY);
    const busy = inf.busyDays.includes(i);
    return `<div class="avail-day ${busy ? "busy" : "free"}">
      <span>${dt.toLocaleDateString(locale, { weekday: "short" }).replace(".", "")}</span>
      <b>${dt.getDate()}</b>
      <span class="ad-state">${busy ? "Occupé" : "Libre"}</span>
    </div>`;
  }).join("");
}

function audienceTab(inf) {
  const ageMax = Math.max(...inf.audience.age.map((x) => x[1]));
  const genMax = Math.max(...inf.audience.gender.map((x) => x[1]));
  const ctyMax = Math.max(...inf.audience.countries.map((x) => x[1]));
  const bar = (label, val, max) => `<div class="abrow"><span class="muted">${label}</span><span class="track"><i class="fill" style="width:${Math.round((val / max) * 100)}%"></i></span><span class="abval">${val} %</span></div>`;

  return `
    <div class="card tight mb-12">
      <div class="h4 mb-12">Followers par plateforme</div>
      ${[["Instagram", inf.followers.instagram, "g5"], ["TikTok", inf.followers.tiktok, "g1"], ["YouTube", inf.followers.youtube, "g4"]].filter(([, n]) => n > 0).map(([name, n, g]) => `
        <div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)">
          <div class="row gap-10"><span class="avatar xs ${g}" style="border-radius:9px;font-size:9px">${name[0]}</span><span class="small" style="font-weight:700">${name}</span>${inf.verified ? `<span style="color:var(--ok);display:inline-flex" title="Réseau vérifié">${icon("checkCircle", 13)}</span>` : ""}</div>
          <b class="mono" style="font-size:13.5px">${n.toLocaleString("fr-FR")}</b>
        </div>`).join("")}
      <div class="tiny faint mt-8" style="display:flex;align-items:center;gap:5px">${icon("shieldCheck", 12)} <span>${inf.verified ? "Comptes connectés et vérifiés via Google" : "Vérification des réseaux en cours"}</span></div>
      <div class="row between mt-12">
        <span class="small muted">Taux d'engagement</span>
        <span class="row gap-6"><b style="color:var(--ok)">${String(inf.engagement).replace(".", ",")} %</b><span class="tiny faint">vs 3,2 % moy.</span></span>
      </div>
    </div>

    <div class="card tight mb-12">
      <div class="h4 mb-12">Profil de l'audience</div>
      <div class="eyebrow mb-8">Âge</div>
      <div class="audience-bars mb-16">${inf.audience.age.map(([l, v]) => bar(l, v, ageMax)).join("")}</div>
      <div class="eyebrow mb-8">Genre</div>
      <div class="audience-bars mb-16">${inf.audience.gender.map(([l, v]) => bar(l, v, genMax)).join("")}</div>
      <div class="eyebrow mb-8">Pays</div>
      <div class="audience-bars">${inf.audience.countries.map(([l, v]) => bar(l, v, ctyMax)).join("")}</div>
    </div>
    <div class="notice"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>Statistiques vérifiées via captures de compte lors de la validation du profil.</span></div>
  `;
}

function portfolioTab(inf, own) {
  const collabs = state.offers.filter((o) => o.infId === inf.id && ["completed", "delivered"].includes(o.status));
  const published = state.offers.filter((o) => o.infId === inf.id && isPublished(o.id));
  return `
    ${inf.portfolio.length ? `<div class="portfolio">${inf.portfolio.map(([title, result, type, img]) => `
      <div class="pcard">
        <div class="pimg">${img ? `<img src="${img}" alt="">` : ""}<span class="pres">${esc(type)}</span></div>
        <div class="pbody"><b>${esc(title)}</b><span>${esc(result)}</span></div>
      </div>`).join("")}</div>` : `<div class="empty"><div class="e-ic">${icon("folder", 26)}</div><div class="e-title">Portfolio en construction</div><div class="e-sub">Ce créateur démarre sur KollabHub.</div></div>`}

    <div class="sectionhead" style="padding-left:0;padding-right:0">
      <span class="sh-title">Collaborations publiées</span>
      <button class="sh-link" data-root="reels">${icon("play", 11)} Voir les reels</button>
    </div>
    ${published.length ? `<div class="stack gap-8">${published.map((o) => {
      const b = brandById(o.brandId);
      const dl = (o.deliverables || []).map(([tp, n]) => `${n} ${tp}`).join(" · ");
      return `<div class="card tight">
        <div class="row between"><span class="pill green"><i class="dot"></i>Publié</span><span class="tiny faint">${fmtDate(o.updatedAt)}</span></div>
        <div class="row gap-10 mt-8">
          <span class="avatar sm ${b.grad}">${esc(b.initials)}</span>
          <div class="grow"><div class="h4">${esc(b.name)}</div><div class="tiny faint">${esc(o.title)}</div></div>
        </div>
        <div class="row gap-6 mt-8 wrap"><span class="pill gray">${esc(dl)}</span><span class="pill gray">${icon("video", 10)} Reel</span></div>
        ${o.deliverable?.link ? `<div class="doc-chip mt-8" style="margin:0"><span class="dc-ic">${icon("play", 12)}</span><span class="grow" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(o.deliverable.link)}</span></div>` : ""}
      </div>`;
    }).join("")}</div>` : `<div class="card tight"><div class="tiny faint">Aucune collaboration publiée pour l'instant. Le créateur peut rendre ses campagnes terminées visibles depuis son espace.</div></div>`}

    ${own && state.role === "influencer" ? `<div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Mes collaborations terminées</span></div>
    <div class="card tight" style="padding:4px 16px">
      ${collabs.length ? collabs.map((o) => {
        const pub = isPublished(o.id);
        return `<div class="listrow">
          <span class="lr-icon accent">${icon("video", 16)}</span>
          <span class="grow"><span class="h4" style="display:block;font-size:12.5px">${esc(o.title)}</span><span class="tiny faint">${esc(brandById(o.brandId).name)} · ${pub ? "Visible par les marques" : "Non publiée"}</span></span>
          <button class="btn xs ${pub ? "ghost" : ""}" data-publish="${o.id}" data-on="${pub ? "0" : "1"}">${pub ? "Retirer" : "Publier"}</button>
        </div>`;
      }).join("") : `<div class="tiny faint" style="padding:12px 0">Aucune collaboration terminée.</div>`}
    </div>` : ""}

    <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Expériences avec les marques</span></div>
    <div class="card tight">
      ${(collabs.length ? collabs : [
        { title: "Campagne beauté", brandId: "b2", updatedAt: new Date(Date.now() - 60 * 86400000).toISOString() },
        { title: "Opération food", brandId: "b1", updatedAt: new Date(Date.now() - 120 * 86400000).toISOString() },
      ]).slice(0, 4).map((o) => {
        const b = brandById(o.brandId);
        return `<div class="listrow">
          <span class="avatar sm ${b.grad}">${esc(b.initials)}</span>
          <span class="grow"><span class="h4" style="display:block">${esc(b.name)}</span><span class="tiny faint">${esc(o.title)}</span></span>
          <span class="tiny faint">${fmtDate(o.updatedAt)}</span>
        </div>`;
      }).join("")}
    </div>
    <div class="notice mt-14"><span class="notice-ic">${icon("info", 16)}</span><span>Les collaborations publiées sont visibles par toutes les marques : elles prouvent vos résultats et peuvent générer de nouvelles offres.</span></div>
  `;
}

function reviewsTab(inf, own) {
  const list = state.reviews.filter((r) => r.infId === inf.id);
  const dist = [0.79, 0.14, 0.05, 0.01, 0.01];
  return `
    <div class="card tight mb-12">
      <div class="row gap-16">
        <div style="text-align:center;flex:none">
          <div style="font-size:38px;font-weight:800;letter-spacing:-.04em;line-height:1">${inf.rating.toFixed(1)}</div>
          <div style="color:var(--gold);margin-top:4px">${starsHTML(inf.rating, 14)}</div>
          <div class="tiny faint mt-4">${tf("profile.reviewsCount", { n: inf.reviewsCount })}</div>
        </div>
        <div class="grow stack gap-4">
          ${[5, 4, 3, 2, 1].map((s, i) => `<div class="row gap-6"><span class="tiny faint" style="width:8px">${s}</span><span class="track" style="flex:1;height:6px;background:var(--surface-3);border-radius:4px;overflow:hidden;display:block"><i style="display:block;height:100%;width:${dist[i] * 100}%;background:var(--gold);border-radius:4px"></i></span><span class="tiny faint" style="width:30px;text-align:end">${Math.round(dist[i] * inf.reviewsCount)}</span></div>`).join("")}
        </div>
      </div>
    </div>
    <div class="card tight">
      ${list.length ? list.map((r) => {
        const b = brandById(r.brandId);
        return `<div class="review">
          <div class="rhead">
            ${b ? `<span class="avatar sm ${b.grad}">${esc(b.initials)}</span>` : `<span class="avatar sm g1">${esc((r.brandName || "M")[0])}</span>`}
            <div class="grow"><div class="small" style="font-weight:750">${esc(r.brandName)} ${b?.verified ? verifiedHTML({ verified: true }, 12) : ""}</div><div class="tiny faint">${fmtDate(r.at, { long: true })} · ${t("profile.collabDone")}</div></div>
            <span style="color:var(--gold);display:inline-flex">${starsHTML(r.stars, 12)}</span>
          </div>
          <p class="rtext">${esc(r.text)}</p>
          ${r.reply ? `<div class="rreply"><b>${tf("profile.replyFrom", { name: esc(inf.name.split(" ")[0]) })}</b><br>${esc(r.reply)}</div>` : own ? `<button class="btn xs ghost mt-8" data-reply="${r.id}">${icon("chat", 13)} ${t("common.reply")}</button>` : ""}
        </div>`;
      }).join("") : `<div class="empty"><div class="e-ic">${icon("starFill", 24)}</div><div class="e-title">Pas encore d'avis</div><div class="e-sub">Les avis apparaissent après une collaboration terminée sur la plateforme.</div></div>`}
    </div>
    <div class="notice mt-14"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>Seuls les clients ayant terminé une collaboration peuvent laisser un avis. Les faux avis sont impossibles.</span></div>
  `;
}

function dispoTab(inf, own) {
  return `
    <div class="row between mb-8"><div class="h3">Disponibilités</div><span class="tiny faint">14 prochains jours</span></div>
    <div class="avail-strip">${availabilityDays(inf, 14)}</div>
    <div class="notice mt-16"><span class="notice-ic">${icon("calendar", 16)}</span><span>Les jours occupés correspondent aux campagnes déjà acceptées. Une offre acceptée crée automatiquement un événement dans le calendrier.</span></div>
    <div class="card tight mt-14">
      <div class="h4 mb-8">Temps de réponse</div>
      <div class="kv"><span>Réponse aux offres</span><b>${inf.stats.responseRate} %</b></div>
      <div class="kv"><span>Délivrance à temps</span><b>${inf.stats.deliveryRate} %</b></div>
      <div class="kv"><span>Délai moyen</span><b>${esc(inf.stats.avgDelay)}</b></div>
    </div>
    ${own ? `<button class="btn ghost block mt-16" data-root="calendar">${icon("calendarCheck", 16)} Voir mon calendrier</button>` : state.role === "brand" ? `<button class="btn block mt-16" data-nav="create-offer" data-id="${inf.id}">${icon("gift", 16)} Réserver une date</button>` : ""}
  `;
}

export function mountInf(params) {
  const root = document.querySelector(".screen");
  if (!root) return;
  const infId = params.id;
  root.querySelectorAll("[data-ptab]").forEach((b) => b.addEventListener("click", () => {
    tab = b.dataset.ptab;
    rerender();
  }));
  root.querySelectorAll("[data-reply]").forEach((b) => b.addEventListener("click", () => replyReviewSheet(b.dataset.reply)));
  root.querySelectorAll("[data-publish]").forEach((b) => b.addEventListener("click", () => {
    const on = b.dataset.on === "1";
    setPublished(b.dataset.publish, on);
    rerender();
    toast(on ? "Collaboration publiée sur votre profil" : "Collaboration retirée du profil", "success");
  }));
  root.querySelector("[data-msg]")?.addEventListener("click", () => messageSheet(infId));
  root.querySelector("[data-edit-profile]")?.addEventListener("click", editProfileSheet);
  root.querySelector("[data-more]")?.addEventListener("click", () => {
    openSheet({
      title: "Options",
      body: `<div class="stack gap-8">
        <button class="listrow" data-opt="share"><span class="lr-icon">${icon("share", 17)}</span><span class="grow h4">Copier le lien du profil</span></button>
        <button class="listrow" data-opt="report"><span class="lr-icon" style="color:var(--warn)">${icon("flag", 17)}</span><span class="grow h4">Signaler ce profil</span></button>
        <button class="listrow" data-opt="block"><span class="lr-icon" style="color:var(--danger)">${icon("ban", 17)}</span><span class="grow h4">Bloquer</span></button>
      </div><p class="tiny faint mt-12">La modération KollabHub traite les signalements sous 24 h.</p>`,
      onMount: (close, r) => {
        r.querySelectorAll("[data-opt]").forEach((b) => b.addEventListener("click", () => {
          close();
          toast(b.dataset.opt === "share" ? "Lien copié" : b.dataset.opt === "report" ? "Profil signalé à la modération" : "Profil bloqué (démo)", "info");
        }));
      },
    });
  });
}

// ---------------- Espace personnel ----------------
export function renderOwn() {
  if (state.role === "brand") return ownBrand();
  if (state.role === "admin") return ownAdmin();
  return ownInfluencer();
}

function settingsRows(extra = "") {
  return `
    <div class="card tight mt-16" style="padding:4px 16px">
      ${extra}
      <button class="listrow" data-sheet="invoices"><span class="lr-icon">${icon("receipt", 17)}</span><span class="grow"><span class="h4" style="display:block">Factures</span><span class="tiny faint">Télécharger les PDF</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
      <button class="listrow" data-root="favorites"><span class="lr-icon">${icon("heart", 17)}</span><span class="grow"><span class="h4" style="display:block">Mes favoris</span><span class="tiny faint">${state.favorites.length > 1 ? tf("profile.savedMany", { n: state.favorites.length }) : tf("profile.savedOne", { n: state.favorites.length })}</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
      <button class="listrow" data-act="theme"><span class="lr-icon">${icon(state.theme === "dark" ? "sun" : "moon", 17)}</span><span class="grow"><span class="h4" style="display:block">${state.theme === "dark" ? "Mode clair" : "Mode sombre"}</span><span class="tiny faint">Apparence de l'application</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
      <button class="listrow" data-sheet="lang"><span class="lr-icon">${icon("globe", 17)}</span><span class="grow"><span class="h4" style="display:block">Langue</span><span class="tiny faint">${state.lang === "fr" ? "Français" : state.lang === "en" ? "English" : "العربية"}</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
      <button class="listrow" data-root="settings"><span class="lr-icon">${icon("settings", 17)}</span><span class="grow"><span class="h4" style="display:block">Réglages</span><span class="tiny faint">Notifications, séquestre, sécurité</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
      <button class="listrow" data-root="help"><span class="lr-icon">${icon("info", 17)}</span><span class="grow"><span class="h4" style="display:block">Aide & FAQ</span><span class="tiny faint">Support client</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
      <button class="listrow" data-sheet="role"><span class="lr-icon" style="color:var(--violet)">${icon("refresh", 17)}</span><span class="grow"><span class="h4" style="display:block">Changer de rôle</span><span class="tiny faint">Démo : marque · influenceur · admin</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
      <button class="listrow" data-act="logout"><span class="lr-icon" style="color:var(--danger)">${icon("logout", 17)}</span><span class="grow"><span class="h4" style="display:block">Se déconnecter</span></span></button>
    </div>`;
}

function ownInfluencer() {
  const inf = infById(myInfId());
  const s = influencerStats();
  const upcoming = state.offers
    .filter((o) => o.infId === myInfId() && ["accepted", "in_progress", "delivered"].includes(o.status))
    .sort((a, b) => dayDiff(a.deadline) - dayDiff(b.deadline)).slice(0, 2);

  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">Espace créateur</div><h1 class="h1">Mon profil</h1></div>
      <div class="topbar-actions">
        <button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}</button>
        <button class="iconbtn" data-root="settings">${icon("settings", 18)}</button>
      </div>
    </header>

    <div class="page">
      <div class="card grad">
        <div class="row gap-12">
          ${avatarHTML(inf, "lg", "ring")}
          <div class="grow">
            <div class="h3 row gap-6">${esc(inf.name)} ${verifiedHTML(inf, 15)}</div>
            <div class="small faint">${esc(inf.handle)} · ${esc(inf.city)}</div>
            <div class="row gap-6 mt-8"><span class="pill accent">${icon("sparkles", 11)} Top créateur</span><span class="pill green">${icon("check", 11)} Vérifié</span></div>
          </div>
        </div>
        <div class="row gap-8 mt-16">
          <button class="btn outline grow" data-nav="inf" data-id="${inf.id}">${icon("eye", 15)} Profil public</button>
          <button class="btn grow" data-edit-profile>${icon("edit", 15)} Modifier</button>
        </div>
      </div>

      <div class="metric-tiles mt-12">
        <div class="metric-tile"><div class="mt-ic pink">${icon("eye", 16)}</div><div class="mt-val">${fmtFollowers(inf.stats.profileViews)}</div><div class="mt-lbl">Vues du profil (30 j)</div></div>
        <div class="metric-tile"><div class="mt-ic green">${icon("starFill", 15)}</div><div class="mt-val">${inf.rating.toFixed(1)}</div><div class="mt-lbl">${inf.reviewsCount} avis clients</div></div>
        <div class="metric-tile"><div class="mt-ic violet">${icon("clipboard", 16)}</div><div class="mt-val">${s.active}</div><div class="mt-lbl">Offres en cours</div></div>
        <div class="metric-tile"><div class="mt-ic blue">${icon("trend", 16)}</div><div class="mt-val">${inf.stats.responseRate}%</div><div class="mt-lbl">Taux de réponse</div></div>
      </div>

      <div class="mt-16" style="border-radius:20px;padding:18px;background:linear-gradient(135deg,rgba(255,61,110,.14),rgba(255,122,69,.06));border:1px solid rgba(255,61,110,.24)">
        <div class="row between">
          <div><div class="eyebrow">Portefeuille</div><div style="font-size:26px;font-weight:800;letter-spacing:-.03em;margin-top:3px">${fmtMoney(state.wallet.available)}</div><div class="tiny faint mt-2">${tf("wallet.inEscrow", { n: fmtMoney(state.wallet.pending) })}</div></div>
          <button class="iconbtn grad" data-root="wallet" aria-label="Portefeuille">${icon("wallet", 20)}</button>
        </div>
        <div class="row gap-8 mt-12">
          <button class="btn sm grow" data-withdraw>${icon("download", 14)} Retirer</button>
          <button class="btn sm ghost grow" data-root="wallet">Détail</button>
        </div>
      </div>

      ${upcoming.length ? `<div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Prochaines échéances</span><button class="sh-link" data-root="calendar">Calendrier</button></div>
      <div class="stack gap-8">${upcoming.map((o) => {
        const dd = dayDiff(o.deadline);
        return `<button class="todo ${dd < 0 ? "late" : ""}" data-nav="offer" data-id="${o.id}">
          <span class="todo-ic">${icon("video", 17)}</span>
          <span class="grow"><span class="todo-title" style="display:block">${esc(o.title)}</span><span class="todo-meta">${icon("clock", 12)} ${fmtDayLabel(o.deadline)} · ${statusPill(o.status)}</span></span>
          ${icon("chevronRight", 16, "lr-arrow")}
        </button>`;
      }).join("")}</div>` : ""}

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Mon activité</span></div>
      <div class="stack gap-8">
        <button class="listrow" style="padding:13px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)" data-root="offers"><span class="lr-icon accent">${icon("clipboard", 17)}</span><span class="grow"><span class="h4" style="display:block">Offres reçues</span><span class="tiny faint">${tf("profile.offersWaiting", { n: s.incoming })}</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" style="padding:13px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)" data-root="dashboard"><span class="lr-icon accent">${icon("trend", 17)}</span><span class="grow"><span class="h4" style="display:block">Mes performances</span><span class="tiny faint">Revenus, vues, campagnes</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" style="padding:13px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)" data-root="reels"><span class="lr-icon accent">${icon("play", 17)}</span><span class="grow"><span class="h4" style="display:block">Reels des créateurs</span><span class="tiny faint">Vidéos courtes publiées sur la plateforme</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
      </div>

      ${settingsRows("")}
      <button class="btn plain block mt-12" data-act="reset" style="color:var(--danger)">${icon("refresh", 14)} Réinitialiser la démo</button>
      <div class="auth-foot">KollabHub v0.1 · prototype · Tunisie</div>
    </div>
  </div>`;
}

function ownBrand() {
  const b = state.brandProfile;
  const s = brandStats();
  const pct = Math.min(100, Math.round((b.spent / b.budget) * 100));
  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">Espace marque</div><h1 class="h1">Mon entreprise</h1></div>
      <div class="topbar-actions">
        <button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}</button>
        <button class="iconbtn" data-root="settings">${icon("settings", 18)}</button>
      </div>
    </header>

    <div class="page">
      <div class="card grad">
        <div class="row gap-12">
          <span class="avatar lg ${b.logoGrad}" style="border-radius:20px;font-size:24px">${esc(b.initials)}</span>
          <div class="grow">
            <div class="h3 row gap-6">${esc(b.name)} <span class="verified" title="Entreprise vérifiée"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.8 14.8 4l3.5-.2 1.1 3.3 3 1.9-1 3.3 1 3.3-3 1.9-1.1 3.3-3.5-.2L12 22.2 9.2 20l-3.5.2-1.1-3.3-3-1.9 1-3.3-1-3.3 3-1.9 1.1-3.3 3.5.2z"/></svg></span></div>
            <div class="small faint"><span>${esc(b.sector)}</span> · ${esc(b.city)}</div>
            <div class="tiny faint mt-4"><span>${esc(b.member)}</span> · ${esc(b.manager)}</div>
          </div>
        </div>
        <div class="row gap-8 mt-16">
          <button class="btn ghost grow" data-act="share" data-id="brand">${icon("share", 15)} Partager</button>
          <button class="btn grow" data-edit-brand>${icon("edit", 15)} Modifier</button>
        </div>
      </div>

      <div class="metric-tiles mt-12">
        <div class="metric-tile"><div class="mt-ic pink">${icon("megaphone", 16)}</div><div class="mt-val">${s.active}</div><div class="mt-lbl">Campagnes actives</div></div>
        <div class="metric-tile"><div class="mt-ic green">${icon("checkCircle", 16)}</div><div class="mt-val">${s.completed}</div><div class="mt-lbl">Campagnes terminées</div></div>
        <div class="metric-tile"><div class="mt-ic blue">${icon("lock", 16)}</div><div class="mt-val">${fmtMoney(s.pending, false)}</div><div class="mt-lbl">TND en séquestre</div></div>
        <div class="metric-tile"><div class="mt-ic violet">${icon("wallet", 16)}</div><div class="mt-val">${fmtMoney(s.spent, false)}</div><div class="mt-lbl">TND dépensés</div></div>
      </div>

      <div class="card tight mt-12">
        <div class="row between"><span class="small" style="font-weight:700">Budget annuel</span><span class="small mono muted">${fmtMoney(b.spent)} / ${fmtMoney(b.budget)}</span></div>
        <div class="progressbar mt-8"><i style="width:${pct}%"></i></div>
        <div class="tiny faint mt-6">${tf("profile.budgetLeft", { amount: fmtMoney(b.budget - b.spent), pct })}</div>
      </div>

      <div class="row gap-8 mt-12">
        <button class="btn grow" data-root="explore">${icon("search", 15)} Trouver un créateur</button>
        <button class="btn ghost grow" data-root="offers">${icon("clipboard", 15)} Mes offres</button>
      </div>
      <button class="listrow mt-12" style="padding:13px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)" data-root="reels"><span class="lr-icon accent">${icon("play", 17)}</span><span class="grow"><span class="h4" style="display:block">Reels des créateurs</span><span class="tiny faint">Voir les collaborations en vidéo courte</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>

      ${settingsRows(`<button class="listrow" data-root="dashboard"><span class="lr-icon">${icon("trend", 17)}</span><span class="grow"><span class="h4" style="display:block">Tableau de bord</span><span class="tiny faint">Budget, campagnes, performances</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>`)}
      <button class="btn plain block mt-12" data-act="reset" style="color:var(--danger)">${icon("refresh", 14)} Réinitialiser la démo</button>
      <div class="auth-foot">KollabHub v0.1 · prototype · Tunisie</div>
    </div>
  </div>`;
}

function ownAdmin() {
  const st = state.admin.stats;
  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">Back-office</div><h1 class="h1">Mon compte</h1></div>
      <div class="topbar-actions"><button class="iconbtn" data-root="settings">${icon("settings", 18)}</button></div>
    </header>
    <div class="page">
      <div class="card grad">
        <div class="row gap-12">
          <span class="avatar lg g3" style="border-radius:20px">YC</span>
          <div class="grow"><div class="h3">${esc(state.account.name)}</div><div class="small faint">${esc(state.account.email)}</div><div class="row gap-6 mt-6"><span class="role-pill">${icon("shieldCheck", 11)} Administratrice</span></div></div>
        </div>
      </div>
      <div class="metric-tiles mt-12">
        <div class="metric-tile"><div class="mt-ic pink">${icon("users", 16)}</div><div class="mt-val">${st.users.toLocaleString("fr-FR")}</div><div class="mt-lbl">Utilisateurs</div></div>
        <div class="metric-tile"><div class="mt-ic green">${icon("coins", 16)}</div><div class="mt-val">${(st.gmv / 1000).toFixed(1)}k</div><div class="mt-lbl">GMV (TND)</div></div>
        <div class="metric-tile"><div class="mt-ic blue">${icon("percent", 16)}</div><div class="mt-val">${Math.round(state.admin.commission * 100)}%</div><div class="mt-lbl">Commission</div></div>
        <div class="metric-tile"><div class="mt-ic violet">${icon("alert", 16)}</div><div class="mt-val">${state.offers.filter((o) => o.status === "dispute").length}</div><div class="mt-lbl">Litiges ouverts</div></div>
      </div>
      <div class="card tight mt-16" style="padding:4px 16px">
        <button class="listrow" data-root="verifications"><span class="lr-icon">${icon("shieldCheck", 17)}</span><span class="grow"><span class="h4" style="display:block">Vérifications</span><span class="tiny faint">${tf("admin.pendingFiles", { n: state.admin.verifQueue.filter((v) => v.status === "pending").length })}</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" data-root="disputes"><span class="lr-icon">${icon("alert", 17)}</span><span class="grow"><span class="h4" style="display:block">Litiges</span><span class="tiny faint">Arbitrage et séquestre</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" data-sheet="commission"><span class="lr-icon">${icon("percent", 17)}</span><span class="grow"><span class="h4" style="display:block">Commission plateforme</span><span class="tiny faint">${tf("admin.commissionNow", { n: Math.round(state.admin.commission * 100) })}</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" data-root="settings"><span class="lr-icon">${icon("settings", 17)}</span><span class="grow"><span class="h4" style="display:block">Réglages</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" data-sheet="role"><span class="lr-icon" style="color:var(--violet)">${icon("refresh", 17)}</span><span class="grow"><span class="h4" style="display:block">Changer de rôle</span><span class="tiny faint">Voir l'app côté marque ou créateur</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" data-act="logout"><span class="lr-icon" style="color:var(--danger)">${icon("logout", 17)}</span><span class="grow"><span class="h4" style="display:block">Se déconnecter</span></span></button>
      </div>
      <button class="btn plain block mt-12" data-act="reset" style="color:var(--danger)">${icon("refresh", 14)} Réinitialiser la démo</button>
      <div class="auth-foot">KollabHub · back-office de démonstration</div>
    </div>
  </div>`;
}

export function mountOwn() {
  const root = document.querySelector(".screen");
  if (!root) return;
  root.querySelector("[data-edit-profile]")?.addEventListener("click", editProfileSheet);
  root.querySelector("[data-edit-brand]")?.addEventListener("click", editBrandSheet);
  root.querySelector("[data-withdraw]")?.addEventListener("click", withdrawSheet);
}
