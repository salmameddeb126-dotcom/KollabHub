// ------------------------------------------------------------
// Explorer — recherche, filtres, grille (style Instagram)
// ------------------------------------------------------------
import { state, totalFollowers, toggleCompare } from "../store.js";
import { CATEGORIES, CITIES } from "../data.js";
import { t } from "../i18n.js";
import {
  icon, esc, fmtMoney, fmtFollowers, avatarHTML, verifiedHTML, starsHTML,
  openSheet, toast, ratingInline,
} from "../ui.js";
import { rerender, nav } from "../nav.js";

const F = {
  cat: "Tous",
  q: "",
  budget: 2000,
  minFollowers: 0,
  minRating: 0,
  city: "Toutes",
  platform: "Toutes",
  avail: false,
  sort: "pop",
};

const SORTS = [["pop", "Populaires"], ["rating", "Mieux notés"], ["price", "Moins chers"], ["new", "Nouveaux"]];

function results() {
  let list = state.influencers.filter((i) => {
    if (F.cat !== "Tous" && !i.tags.includes(F.cat)) return false;
    if (F.city !== "Toutes" && i.city !== F.city) return false;
    if (F.platform !== "Toutes" && !(i.followers[F.platform.toLowerCase()] > 0)) return false;
    if (totalFollowers(i) < F.minFollowers) return false;
    if (i.rating < F.minRating) return false;
    if (i.priceFrom > F.budget) return false;
    if (F.avail) {
      const soon = i.busyDays.some((d) => d >= 1 && d <= 3);
      if (soon) return false;
    }
    if (F.q) {
      const hay = (i.name + " " + i.handle + " " + i.catLabel + " " + i.city).toLowerCase();
      if (!hay.includes(F.q.toLowerCase())) return false;
    }
    return true;
  });
  switch (F.sort) {
    case "rating": list = list.slice().sort((a, b) => b.rating - a.rating); break;
    case "price": list = list.slice().sort((a, b) => a.priceFrom - b.priceFrom); break;
    case "new": list = list.slice().sort((a, b) => (a.verifiedAt ? 1 : 0) - (b.verifiedAt ? 1 : 0) || b.reviewsCount - a.reviewsCount); break;
    default: list = list.slice().sort((a, b) => totalFollowers(b) - totalFollowers(a));
  }
  return list;
}

function card(inf) {
  const fav = state.favorites.includes(inf.id);
  const comp = state.compare.includes(inf.id);
  return `<div class="xcard" data-nav="inf" data-id="${inf.id}" data-search="${esc((inf.name + " " + inf.handle + " " + inf.catLabel + " " + inf.city + " " + inf.tags.join(" ")).toLowerCase())}">
    <div class="xmedia">
      ${inf.photo ? `<img src="${inf.photo}" alt="${esc(inf.name)}" loading="lazy">` : `<div class="xgrad" style="background:${inf.grad === "g2" ? "linear-gradient(135deg,#8B5CF6,#3B82F6)" : "linear-gradient(135deg,#F59E0B,#EF4444)"}">${esc(inf.name.split(" ").map((w) => w[0]).join(""))}</div>`}
      <div class="xbadge">${inf.verified ? `<span class="pill" style="background:rgba(8,9,12,.55);color:#60A5FA;backdrop-filter:blur(8px)">${icon("badge", 12)} ${t("common.verified")}</span>` : `<span class="pill" style="background:rgba(8,9,12,.5);color:#fff">Nouveau</span>`}</div>
      <button class="xscore" data-fav="${inf.id}" title="${t("common.favorite")}" style="${fav ? "color:var(--gold)" : ""}">${icon("heart", 12)} ${fav ? "✓" : ""}</button>
      <div class="xname">
        <b>${esc(inf.name)} ${verifiedHTML(inf, 12)}</b>
        <span><span>${esc(inf.catLabel)}</span> · ${fmtFollowers(totalFollowers(inf))}</span>
        <span style="margin-top:4px;color:var(--gold)">${"★".repeat(Math.round(inf.rating))}<span style="color:rgba(255,255,255,.35)">${"★".repeat(5 - Math.round(inf.rating))}</span> ${inf.rating.toFixed(1)}</span>
      </div>
    </div>
    <div class="xfoot">
      <div><b>${fmtMoney(inf.priceFrom)}</b><small style="display:block">${t("common.from")}</small></div>
      <button class="xcompare ${comp ? "on" : ""}" data-compare="${inf.id}" title="${t("common.compare")}">${icon("columns", 14)}</button>
    </div>
  </div>`;
}

export function render() {
  const list = results();
  const activeFilters = [
    F.budget < 2000, F.minFollowers > 0, F.minRating > 0, F.city !== "Toutes", F.platform !== "Toutes", F.avail,
  ].filter(Boolean).length;

  return `<div class="screen">
    <header class="topbar">
      <div>
        <div class="eyebrow">Découvrir</div>
        <h1 class="h1">${t("title.explore")}</h1>
      </div>
      <div class="topbar-actions">
        <button class="iconbtn" data-sheet="lang" aria-label="Langue">${icon("globe", 18)}</button>
        <button class="iconbtn" data-sheet="notifs" aria-label="${t("common.notifications")}">${icon("bell", 18)}${state.notifications.filter((n) => n.role === state.role && !n.read).length ? '<span class="dotcount">' + state.notifications.filter((n) => n.role === state.role && !n.read).length + "</span>" : ""}</button>
      </div>
    </header>

    <div class="page narrow">
      <div class="searchbar">
        ${icon("search", 18)}
        <input id="x-search" placeholder="Nom, @pseudo, catégorie, ville…" value="${esc(F.q)}" autocomplete="off">
        <button id="x-clear" class="${F.q ? "" : "hidden"}" style="color:var(--faint)">${icon("x", 15)}</button>
      </div>
    </div>

    <div class="filterbar mt-12">
      ${CATEGORIES.map((c) => `<button class="chip ${F.cat === c ? "active" : ""}" data-cat="${c}">${c}</button>`).join("")}
    </div>

    <div class="row between" style="padding:0 20px 8px">
      <div class="small muted"><b id="x-count" style="color:var(--text)">${list.length}</b> créateur${list.length > 1 ? "s" : ""}</div>
      <button class="chip tiny ${activeFilters ? "active" : ""}" data-filters>
        ${icon("sliders", 14)} Filtres${activeFilters ? ` · ${activeFilters}` : ""}
      </button>
    </div>

    <div class="sortrow">
      ${SORTS.map(([key, label]) => `<button class="sbtn ${F.sort === key ? "active" : ""}" data-sort="${key}">${label}</button>`).join("")}
    </div>

    <div class="page narrow">
      <div class="explore-grid" id="x-grid">${list.map(card).join("")}</div>
      <div id="x-empty" class="hidden">${`<div class="empty"><div class="e-ic">${icon("search", 26)}</div><div class="e-title">Aucun résultat</div><div class="e-sub">Essayez un autre budget, une autre catégorie ou réinitialisez les filtres.</div><button class="btn sm ghost" id="x-reset2">Réinitialiser</button></div>`}</div>
      <div style="height:16px"></div>
      <div class="notice"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>Les profils vérifiés ont fourni une pièce d'identité et leurs statistiques de comptes. Les avis ne sont possibles qu'après une collaboration terminée.</span></div>
    </div>

    ${state.compare.length ? `<div class="compare-bar">
      <div class="avatars">${state.compare.map((id) => { const i = state.influencers.find((x) => x.id === id); return i ? avatarHTML(i, "xs") : ""; }).join("")}</div>
      <div class="grow small"><b>${state.compare.length} profil${state.compare.length > 1 ? "s" : ""}</b><br><span class="faint">sélectionné${state.compare.length > 1 ? "s" : ""}</span></div>
      <button class="iconbtn sm" data-compare-clear>${icon("trash", 15)}</button>
      <button class="btn sm" data-sheet="compare">${t("common.compare")}</button>
    </div>` : ""}
  </div>`;
}

export function mount() {
  const root = document.querySelector(".screen");
  if (!root) return;

  const input = root.querySelector("#x-search");
  const cards = [...root.querySelectorAll(".xcard")];
  const countEl = root.querySelector("#x-count");
  const emptyEl = root.querySelector("#x-empty");
  const clearBtn = root.querySelector("#x-clear");

  const applyLive = () => {
    const q = input.value.trim().toLowerCase();
    F.q = input.value;
    let visible = 0;
    cards.forEach((c) => {
      const ok = !q || c.dataset.search.includes(q);
      c.classList.toggle("hidden", !ok);
      if (ok) visible++;
    });
    if (countEl) countEl.textContent = String(visible);
    emptyEl?.classList.toggle("hidden", visible > 0);
    clearBtn?.classList.toggle("hidden", !input.value);
  };

  input?.addEventListener("input", applyLive);
  clearBtn?.addEventListener("click", () => { input.value = ""; applyLive(); input.focus(); });

  root.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
    F.cat = b.dataset.cat;
    rerender();
  }));

  root.querySelectorAll("[data-sort]").forEach((b) => b.addEventListener("click", () => {
    F.sort = b.dataset.sort;
    rerender();
  }));

  root.querySelector("[data-filters]")?.addEventListener("click", filtersSheet);
  root.querySelector("#x-reset2")?.addEventListener("click", () => { resetF(); rerender(); });

  root.querySelectorAll("[data-compare-clear]").forEach((b) => b.addEventListener("click", () => {
    state.compare = [];
    import("../store.js").then(({ save }) => save());
    rerender();
  }));
}

function resetF() {
  Object.assign(F, { cat: "Tous", q: "", budget: 2000, minFollowers: 0, minRating: 0, city: "Toutes", platform: "Toutes", avail: false, sort: "pop" });
}

function filtersSheet() {
  openSheet({
    title: "Filtres",
    body: `<div class="stack" style="gap:18px">
      <div>
        <div class="row between mb-8"><span class="h4">Budget maximum</span><b id="ft-budget-val" class="small" style="color:var(--accent)">${fmtMoney(F.budget)}</b></div>
        <input id="ft-budget" type="range" class="range" min="100" max="2000" step="50" value="${F.budget}">
        <div class="row between tiny faint mt-4"><span>100 TND</span><span>2 000 TND</span></div>
      </div>
      <div class="field"><label>Followers minimum</label><div class="select-wrap"><select id="ft-followers" class="select">
        ${[["0", "Peu importe"], ["10000", "10 k+"], ["50000", "50 k+"], ["100000", "100 k+"], ["250000", "250 k+"]].map(([v, l]) => `<option value="${v}" ${Number(v) === F.minFollowers ? "selected" : ""}>${l}</option>`).join("")}
      </select></div></div>
      <div>
        <div class="h4 mb-8">Note minimum</div>
        <div class="row gap-6 wrap">${[[0, "Toutes"], [4, "4+"], [4.5, "4,5+"], [4.8, "4,8+"]].map(([v, l]) => `<button class="chip tiny ${F.minRating === v ? "active" : ""}" data-ft-rating="${v}">${l}</button>`).join("")}</div>
      </div>
      <div class="grid2">
        <div class="field"><label>Ville</label><div class="select-wrap"><select id="ft-city" class="select">${CITIES.map((c) => `<option ${c === F.city ? "selected" : ""}>${c}</option>`).join("")}</select></div></div>
        <div class="field"><label>Plateforme</label><div class="select-wrap"><select id="ft-platform" class="select">${["Toutes", "Instagram", "TikTok", "YouTube"].map((p) => `<option ${p === F.platform ? "selected" : ""}>${p}</option>`).join("")}</select></div></div>
      </div>
      <div class="row between"><span class="h4">Disponible cette semaine</span><button class="switch ${F.avail ? "on" : ""}" id="ft-avail"></button></div>
      <div class="notice"><span class="notice-ic">${icon("calendar", 16)}</span><span>La disponibilité est calculée à partir des campagnes acceptées. Les jours occupés apparaissent sur le profil.</span></div>
    </div>`,
    foot: `<button class="btn ghost grow" id="ft-reset">Réinitialiser</button><button class="btn grow" id="ft-apply">Afficher les résultats</button>`,
    onMount: (close, root) => {
      let rating = F.minRating;
      let avail = F.avail;
      const budget = root.querySelector("#ft-budget");
      budget.addEventListener("input", () => { root.querySelector("#ft-budget-val").textContent = `${Number(budget.value).toLocaleString("fr-FR")}\u202FTND`; });
      const availBtn = root.querySelector("#ft-avail");
      availBtn.addEventListener("click", () => { avail = !avail; availBtn.classList.toggle("on", avail); });
      root.querySelectorAll("[data-ft-rating]").forEach((b) => b.addEventListener("click", () => {
        rating = Number(b.dataset.ftRating);
        root.querySelectorAll("[data-ft-rating]").forEach((x) => x.classList.toggle("active", x === b));
      }));
      root.querySelector("#ft-reset").addEventListener("click", () => { resetF(); close(); rerender(); });
      root.querySelector("#ft-apply").addEventListener("click", () => {
        F.budget = Number(budget.value);
        F.minFollowers = Number(root.querySelector("#ft-followers").value);
        F.minRating = rating;
        F.city = root.querySelector("#ft-city").value;
        F.platform = root.querySelector("#ft-platform").value;
        F.avail = avail;
        close(); rerender();
      });
    },
  });
}
