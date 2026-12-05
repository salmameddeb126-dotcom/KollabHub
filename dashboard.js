// ------------------------------------------------------------
// Tableaux de bord marque & influenceur
// ------------------------------------------------------------
import { state, infById, brandById, myBrandId, brandStats, influencerStats, totalFollowers } from "../store.js";
import { t, tf } from "../i18n.js";
import {
  icon, esc, fmtMoney, fmtFollowers, avatarHTML, verifiedHTML,
  statusPill, deadlineMeta,
} from "../ui.js";

export function renderDashboard(params) {
  return state.role === "influencer" ? influencerDash() : brandDash(params);
}

const MONTH_LABELS = {
  fr: ["Juil", "Août", "Sept", "Oct", "Nov", "Déc"],
  en: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ar: ["جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};
const WEEK_LABELS = {
  fr: ["L", "M", "M", "J", "V", "S", "D"],
  en: ["M", "T", "W", "T", "F", "S", "S"],
  ar: ["إث", "ثل", "أر", "خم", "جم", "سب", "أح"],
};
const langKey = () => (MONTH_LABELS[state.lang] ? state.lang : "fr");

function barChart(rows, tone = "accent") {
  const max = Math.max(...rows.map((r) => r[1]), 1);
  return `<div class="bar-chart">
    ${rows.map(([label, val]) => `<div class="bc-col">
      <div class="bc-track"><i class="bc-bar ${tone}" style="height:${Math.max(6, Math.round((val / max) * 100))}%" title="${val}"></i></div>
      <span class="bc-label">${label}</span>
    </div>`).join("")}
  </div>`;
}

function campaignRow(o) {
  const inf = infById(o.infId);
  const dm = deadlineMeta(o);
  const pct = { pending: 10, negotiating: 20, accepted: 35, in_progress: 60, delivered: 85, completed: 100, validated: 100, dispute: 70, cancelled: 0 }[o.status] || 0;
  return `<button class="camp-row" data-nav="offer" data-id="${o.id}">
    ${avatarHTML(inf, "sm")}
    <span class="grow" style="min-width:0;text-align:start">
      <span class="camp-title">${esc(o.title)}</span>
      <span class="camp-sub">${esc(inf.name)} · ${fmtMoney(o.price)} <span class="oc-deadline ${dm.tone}" style="padding:1px 6px">${dm.label}</span></span>
      <span class="progressbar thin mt-6"><i style="width:${pct}%"></i></span>
    </span>
    ${statusPill(o.status)}
  </button>`;
}

// ---------------- Marque ----------------
function brandDash() {
  const b = state.brandProfile;
  const s = brandStats();
  const list = state.offers.filter((o) => o.brandId === myBrandId());
  const active = list.filter((o) => ["accepted", "in_progress", "delivered", "negotiating"].includes(o.status));
  const held = list.filter((o) => o.payment?.status === "held").reduce((n, o) => n + o.payment.amount, 0);
  const pct = Math.min(100, Math.round((s.spent / b.budget) * 100));
  const creators = list.map((o) => infById(o.infId)).filter(Boolean);
  const unique = [...new Map(creators.map((i) => [i.id, i])).values()];
  const avgRating = unique.length ? (unique.reduce((n, i) => n + i.rating, 0) / unique.length).toFixed(1) : "—";
  const recos = [...state.influencers].filter((i) => i.id !== "inf1").sort((a, b2) => b2.rating - a.rating).slice(0, 3);

  const byCat = {};
  unique.forEach((i) => { byCat[i.catLabel] = (byCat[i.catLabel] || 0) + 1; });
  const catMax = Math.max(...Object.values(byCat), 1);

  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">${esc(b.name)}</div><h1 class="h1">Tableau de bord</h1></div>
      <div class="topbar-actions"><button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}</button><button class="iconbtn" data-root="settings">${icon("settings", 18)}</button></div>
    </header>
    <div class="page">
      <div class="dash-hero">
        <div class="eyebrow">Budget annuel consommé</div>
        <div class="dh-num">${fmtMoney(s.spent)} <span class="dh-of">/ ${fmtMoney(b.budget)}</span></div>
        <div class="progressbar mt-10"><i style="width:${pct}%"></i></div>
        <div class="row between mt-6"><span class="tiny faint">${tf("dashboard.pctUsed", { n: pct })}</span><span class="tiny faint">${tf("dashboard.remaining", { amount: fmtMoney(b.budget - s.spent) })}</span></div>
        <div class="dh-stats">
          <div><b>${s.active}</b><span>Actives</span></div>
          <div><b>${s.completed}</b><span>Terminées</span></div>
          <div><b>${fmtMoney(held, false)}</b><span>TND séquestre</span></div>
        </div>
      </div>

      <div class="card tight mt-12">
        <div class="row between mb-10"><div class="h4">${icon("trend", 15)} Dépenses par mois</div><span class="pill gray">TND</span></div>
        ${barChart(b.monthly.map(([label, v], i) => [MONTH_LABELS[langKey()][i] || label, v]))}
      </div>

      <div class="metric-tiles mt-12">
        <div class="metric-tile"><div class="mt-ic pink">${icon("users", 16)}</div><div class="mt-val">${unique.length}</div><div class="mt-lbl">Créateurs collaborés</div></div>
        <div class="metric-tile"><div class="mt-ic green">${icon("starFill", 15)}</div><div class="mt-val">${avgRating}</div><div class="mt-lbl">Note moyenne reçue</div></div>
      </div>

      <div class="card tight mt-12">
        <div class="h4 mb-10">${icon("folder", 15)} Répartition par catégorie</div>
        <div class="audience-bars">
          ${Object.entries(byCat).map(([cat, n]) => `<div class="abrow"><span class="muted">${esc(cat)}</span><span class="track"><i class="fill" style="width:${Math.round((n / catMax) * 100)}%"></i></span><span class="abval">${n}</span></div>`).join("")}
        </div>
      </div>

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Campagnes en cours</span><button class="sh-link" data-root="offers">Tout voir</button></div>
      <div class="stack gap-8">
        ${active.length ? active.map(campaignRow).join("") : `<div class="empty"><div class="e-title">Aucune campagne active</div><div class="e-sub">Lancez une collaboration pour voir vos performances ici.</div></div>`}
      </div>

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Suggestions pour vous</span><button class="sh-link" data-root="explore">Explorer</button></div>
      <div class="reco-row">
        ${recos.map((i) => `<button class="reco-card" data-nav="inf" data-id="${i.id}">
          ${avatarHTML(i, "md", "ring")}
          <span class="reco-name">${esc(i.name.split(" ")[0])} ${verifiedHTML(i, 11)}</span>
          <span class="reco-cat">${esc(i.catLabel)}</span>
          <span class="reco-price"><span>dès</span> ${fmtMoney(i.priceFrom)}</span>
        </button>`).join("")}
      </div>

      <div class="notice mt-16"><span class="notice-ic">${icon("lock", 16)}</span><span>${tf("dashboard.escrowHeld", { amount: fmtMoney(held) })}</span></div>
    </div>
  </div>`;
}

// ---------------- Influenceur ----------------
function influencerDash() {
  const inf = infById("inf1");
  const s = influencerStats();
  const list = state.offers.filter((o) => o.infId === "inf1");
  const active = list.filter((o) => ["accepted", "in_progress", "delivered"].includes(o.status));
  const monthVals = [560, 380, 720, 480, 1050, 760];
  const viewVals = [820, 1140, 960, 1320, 1580, 1210, 990];
  const months = MONTH_LABELS[langKey()].map((l, i) => [l, monthVals[i]]);
  const views = WEEK_LABELS[langKey()].map((l, i) => [l, viewVals[i]]);

  return `<div class="screen">
    <header class="topbar">
      <button class="iconbtn plain" data-root="profile">${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Mes performances</div><div class="tiny faint">30 derniers jours</div></div>
      <span style="width:38px"></span>
    </header>
    <div class="page">
      <div class="dash-hero accent">
        <div class="eyebrow">Revenus disponibles</div>
        <div class="dh-num">${fmtMoney(state.wallet.available)} <span class="dh-of">dispo.</span></div>
        <div class="row gap-16 mt-6"><span class="wh-sub">${icon("lock", 11)} ${tf("wallet.inEscrow", { n: fmtMoney(state.wallet.pending) })}</span><span class="wh-sub">${icon("trend", 11)} ${tf("dashboard.cumulative", { amount: fmtMoney(state.wallet.lifetime) })}</span></div>
        <div class="dh-stats">
          <div><b>${s.active}</b><span>En cours</span></div>
          <div><b>${inf.rating.toFixed(1)} ★</b><span>Note</span></div>
          <div><b>${inf.stats.responseRate}%</b><span>Réponse</span></div>
        </div>
      </div>

      <div class="card tight mt-12">
        <div class="row between mb-10"><div class="h4">${icon("coins", 15)} Revenus nets / mois</div><span class="pill gray">TND</span></div>
        ${barChart(months, "green")}
      </div>

      <div class="card tight mt-12">
        <div class="row between mb-10"><div class="h4">${icon("eye", 15)} Vues du profil cette semaine</div><b class="small">${fmtFollowers(inf.stats.profileViews)} / ${t("dashboard.d30")}</b></div>
        ${barChart(views, "violet")}
      </div>

      <div class="metric-tiles mt-12">
        <div class="metric-tile"><div class="mt-ic pink">${icon("users", 16)}</div><div class="mt-val">${fmtFollowers(totalFollowers(inf))}</div><div class="mt-lbl">Followers cumulés</div></div>
        <div class="metric-tile"><div class="mt-ic green">${icon("bolt", 16)}</div><div class="mt-val">${String(inf.engagement).replace(".", ",")} %</div><div class="mt-lbl">Engagement</div></div>
        <div class="metric-tile"><div class="mt-ic violet">${icon("checkCircle", 16)}</div><div class="mt-val">${inf.stats.completed}</div><div class="mt-lbl">Collabs terminées</div></div>
        <div class="metric-tile"><div class="mt-ic blue">${icon("clock", 16)}</div><div class="mt-val">${esc(inf.stats.avgDelay)}</div><div class="mt-lbl">Délai moyen</div></div>
      </div>

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Campagnes actives</span><button class="sh-link" data-root="offers">Tout voir</button></div>
      <div class="stack gap-8">
        ${active.length ? active.map((o) => {
          const b = brandById(o.brandId);
          const dm = deadlineMeta(o);
          return `<button class="camp-row" data-nav="offer" data-id="${o.id}">
            ${avatarHTML(b, "sm")}
            <span class="grow" style="min-width:0;text-align:start">
              <span class="camp-title">${esc(o.title)}</span>
              <span class="camp-sub"><span>Net</span> ${fmtMoney(o.price * (1 - state.admin.commission))} · <span class="oc-deadline ${dm.tone}" style="padding:1px 6px">${dm.label}</span></span>
            </span>
            ${statusPill(o.status)}
          </button>`;
        }).join("") : `<div class="empty"><div class="e-title">Aucune campagne active</div></div>`}
      </div>

      <div class="tip-card mt-16">
        <span class="tip-ic">${icon("sparkles", 18)}</span>
        <div><b>Conseil KollabHub</b><p class="tiny muted mt-4">Ajoutez 2 collaborations à votre portfolio et des disponibilités à jour : les profils complets reçoivent en moyenne 20 % d'offres en plus.</p></div>
      </div>
    </div>
  </div>`;
}

export function mountDashboard() {}
