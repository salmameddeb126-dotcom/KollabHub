// ------------------------------------------------------------
// KollabHub — application (routeur, navigation, délégation)
// ------------------------------------------------------------
import {
  state, totalUnreadThreads, logout, resetDemo, setTheme,
  validateDelivery, toggleFavorite, toggleCompare,
} from "./store.js";
import { t, applyLocale, applyTranslations } from "./i18n.js";
import { icon, toast, confirmDialog } from "./ui.js";
import { router, setRenderer, rerender, go, nav, back, homeFor } from "./nav.js";

import * as Auth from "./screens/auth.js";
import * as Feed from "./screens/feed.js";
import * as Reels from "./screens/reels.js";
import * as Explore from "./screens/explore.js";
import * as Profile from "./screens/profile.js";
import * as Offers from "./screens/offers.js";
import * as Calendar from "./screens/calendar.js";
import * as Messages from "./screens/messages.js";
import * as Payments from "./screens/payments.js";
import * as Dashboard from "./screens/dashboard.js";
import * as Admin from "./screens/admin.js";
import * as Misc from "./screens/misc.js";

import {
  langSheet, roleSheet, notificationsSheet, compareSheet, invoicesSheet,
  editProfileSheet, editBrandSheet, withdrawSheet, commissionSheet,
  deliverySheet, reviewSheet,
} from "./sheets.js";

const app = document.getElementById("app");
const bottomnav = document.getElementById("bottomnav");
const phone = document.getElementById("phone");

// ---------------- Routes ----------------
const routes = {
  auth: { render: Auth.render, mount: Auth.mount },
  feed: { render: Feed.render, mount: Feed.mount },
  reels: { render: Reels.render, mount: Reels.mount },
  explore: { render: Explore.render, mount: Explore.mount },
  offers: { render: Offers.renderOffers, mount: Offers.mountOffers },
  calendar: { render: Calendar.renderCalendar, mount: Calendar.mountCalendar },
  offer: { render: Offers.renderOffer, mount: Offers.mountOffer },
  "create-offer": { render: Offers.renderCreate, mount: Offers.mountCreate },
  "brand-profile": { render: Offers.renderBrandProfile, mount: Offers.mountBrandProfile },
  messages: { render: Messages.renderMessages, mount: Messages.mountMessages },
  chat: { render: Messages.renderChat, mount: Messages.mountChat },
  pay: { render: Payments.renderPay, mount: Payments.mountPay },
  "pay-success": { render: Payments.renderPaySuccess, mount: Payments.mountPaySuccess },
  wallet: { render: Payments.renderWallet, mount: Payments.mountWallet },
  dashboard: {
    render: () => (state.role === "admin" ? Admin.renderAdminDashboard() : Dashboard.renderDashboard()),
    mount: () => (state.role === "admin" ? Admin.mountAdmin() : Dashboard.mountDashboard()),
  },
  verifications: { render: Admin.renderVerifications, mount: Admin.mountAdmin },
  disputes: { render: Admin.renderDisputes, mount: Admin.mountAdmin },
  profile: { render: Profile.renderOwn, mount: Profile.mountOwn },
  inf: { render: Profile.renderInf, mount: Profile.mountInf },
  favorites: { render: Misc.renderFavorites, mount: Misc.mountFavorites },
  settings: { render: Misc.renderSettings, mount: Misc.mountSettings },
  help: { render: Misc.renderHelp, mount: Misc.mountHelp },
};

const HIDE_NAV = new Set(["auth", "chat", "offer", "create-offer", "pay", "pay-success", "reels"]);

// ---------------- Bottom nav ----------------
const NAVS = {
  brand: [
    ["feed", "nav.home", "home"],
    ["explore", "nav.explore", "compass"],
    ["offers", "nav.offers", "clipboard"],
    ["messages", "nav.messages", "chat"],
    ["profile", "nav.profile", "user"],
  ],
  influencer: [
    ["feed", "nav.home", "home"],
    ["explore", "nav.explore", "compass"],
    ["offers", "nav.offers", "clipboard"],
    ["messages", "nav.messages", "chat"],
    ["profile", "nav.profile", "user"],
  ],
  admin: [
    ["dashboard", "nav.dashboard", "trend"],
    ["verifications", "nav.verifications", "shieldCheck"],
    ["disputes", "nav.disputes", "alert"],
    ["profile", "nav.profile", "user"],
  ],
};

function activeKey(name) {
  if (name === "feed") return "feed";
  if (name === "explore" || name === "inf") return "explore";
  if (["offers", "calendar", "offer", "create-offer", "pay", "pay-success"].includes(name)) return "offers";
  if (["messages", "chat"].includes(name)) return "messages";
  if (["profile", "settings", "help", "favorites"].includes(name)) return "profile";
  if (name === "wallet") return "profile";
  if (name === "dashboard") return state.role === "admin" ? "dashboard" : "profile";
  if (["verifications", "disputes"].includes(name)) return name;
  return "";
}

function countBadge(key) {
  if (key === "messages") return totalUnreadThreads();
  if (key === "offers") return actionableOffers();
  if (key === "verifications") return state.admin.verifQueue.filter((v) => v.status === "pending").length;
  if (key === "disputes") return state.offers.filter((o) => o.status === "dispute" && o.dispute?.status === "open").length;
  return 0;
}

function actionableOffers() {
  if (state.role === "brand") {
    return state.offers.filter((o) => o.brandId === "b1" && (
      (o.status === "accepted" && !o.payment) || o.status === "delivered" ||
      (o.status === "negotiating" && o.negotiation?.by === "influencer")
    )).length;
  }
  if (state.role === "influencer") {
    return state.offers.filter((o) => o.infId === "inf1" && (
      o.status === "pending" ||
      (o.status === "negotiating" && o.negotiation?.by === "brand") ||
      (o.status === "accepted" && o.payment) ||
      o.deliverable?.status === "changes_requested" ||
      (o.status === "in_progress" && o.deliverable?.status === "pending")
    )).length;
  }
  return 0;
}

function renderNav(name) {
  if (!bottomnav) return;
  if (!state.role || HIDE_NAV.has(name)) { bottomnav.classList.add("hidden"); bottomnav.innerHTML = ""; return; }
  bottomnav.classList.remove("hidden");
  const items = NAVS[state.role] || NAVS.brand;
  const active = activeKey(name);
  bottomnav.innerHTML = items.map(([key, labelKey, ic]) => {
    const n = countBadge(key);
    const pulse = (key === "offers" || key === "messages") && n > 0;
    return `<button class="nav-item ${active === key ? "active" : ""} ${pulse ? "pulse" : ""}" data-root="${key}" aria-label="${escAttr(t(labelKey))}">
      ${icon(ic, 22)}
      <span>${t(labelKey)}</span>
      ${n > 0 ? `<span class="nav-badge">${n > 9 ? "9+" : n}</span>` : ""}
    </button>`;
  }).join("");
}

const escAttr = (s) => String(s).replace(/"/g, "&quot;");

// ---------------- Rendu ----------------
function guardRoute() {
  const name = router.current.name;
  if (!state.role) {
    if (name !== "auth") router.current = { name: "auth", params: {} };
    return;
  }
  if (name === "auth") { router.current = { name: homeFor(state.role), params: {} }; return; }
  if (state.role === "admin") {
    const allowed = ["dashboard", "verifications", "disputes", "profile", "settings", "help", "offer"];
    if (!allowed.includes(name)) router.current = { name: "dashboard", params: {} };
  } else if (["verifications", "disputes"].includes(name)) {
    router.current = { name: "feed", params: {} };
  }
}

function renderApp() {
  guardRoute();
  const { name = "feed", params = {} } = router.current;
  const route = routes[name] || routes.feed;

  document.documentElement.dataset.theme = state.theme;
  applyLocale();

  let html = "";
  try {
    html = route.render(params) || "";
  } catch (err) {
    console.error("Render error", err);
    html = `<div class="screen"><div class="page"><div class="empty"><div class="e-ic">${icon("alert", 26)}</div><div class="e-title">Écran indisponible</div><div class="e-sub">${String(err.message || err)}</div><button class="btn mt-14" data-root="feed">Retour à l'accueil</button></div></div></div>`;
  }

  app.innerHTML = html;
  const screen = app.querySelector(".screen");
  if (screen) screen.classList.add("enter");

  try { route.mount?.(params); }
  catch (err) { console.error("Mount error", err); }

  renderNav(name);
  applyTranslations(phone);
  phone.classList.toggle("is-feed", name === "feed");

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", state.theme === "dark" ? "#08090C" : "#F5F6FA");
}

// ---------------- Délégation globale ----------------
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-fav],[data-compare],[data-oa],[data-root],[data-nav],[data-back],[data-sheet],[data-act]");
  if (!el || el.disabled) return;

  // Favoris
  if (el.hasAttribute("data-fav")) {
    const added = toggleFavorite(el.dataset.fav);
    toast(added ? "Ajouté aux favoris" : "Retiré des favoris", "info");
    rerender();
    return;
  }

  // Comparaison
  if (el.hasAttribute("data-compare")) {
    const before = state.compare.length;
    const ok = toggleCompare(el.dataset.compare);
    if (!ok) { toast("Comparaison limitée à 3 profils", "warn"); return; }
    toast(state.compare.length > before ? "Ajouté à la comparaison" : "Retiré de la comparaison", "info");
    rerender();
    return;
  }

  // Actions rapides d'une offre (liste)
  if (el.hasAttribute("data-oa")) {
    const { oa, id } = el.dataset;
    if (oa === "pay") return nav("pay", { id });
    if (oa === "open") return nav("offer", { id });
    if (oa === "deliver") return deliverySheet(id);
    if (oa === "review") return reviewSheet(id);
    if (oa === "validate") {
      const o = state.offers.find((x) => x.id === id);
      const ok = await confirmDialog({
        title: "Valider le livrable ?",
        body: "Le livrable sera approuvé et les fonds libérés au créateur. Action définitive.",
        confirmLabel: "Valider",
      });
      if (!ok) return;
      validateDelivery(id);
      toast(`Livrable validé · ${o ? "fonds libérés" : ""}`.trim());
      rerender();
      return;
    }
    return;
  }

  // Navigation racine
  if (el.hasAttribute("data-root")) {
    const name = el.dataset.root;
    if (!state.role && name !== "auth") return;
    go(name, {});
    return;
  }

  // Navigation empilée
  if (el.hasAttribute("data-nav")) {
    if (!state.role) return;
    nav(el.dataset.nav, el.dataset.id ? { id: el.dataset.id } : {});
    return;
  }

  if (el.hasAttribute("data-back")) {
    back();
    return;
  }

  // Feuilles
  if (el.hasAttribute("data-sheet")) {
    const key = el.dataset.sheet;
    const map = {
      lang: langSheet, role: roleSheet, notifs: notificationsSheet, compare: compareSheet,
      invoices: invoicesSheet, "edit-profile": editProfileSheet, "edit-brand": editBrandSheet,
      withdraw: withdrawSheet, commission: commissionSheet,
    };
    map[key]?.();
    return;
  }

  // Actions globales
  if (el.hasAttribute("data-act")) {
    const act = el.dataset.act;
    if (act === "theme") {
      const next = state.theme === "dark" ? "light" : "dark";
      setTheme(next);
      document.documentElement.dataset.theme = next;
      rerender();
      toast(next === "dark" ? "Mode sombre activé" : "Mode clair activé", "info");
    } else if (act === "logout") {
      const ok = await confirmDialog({ title: "Se déconnecter ?", body: "Vous pourrez vous reconnecter avec un autre rôle de démonstration.", confirmLabel: "Se déconnecter", danger: true });
      if (!ok) return;
      logout();
      go("auth");
      toast("Déconnecté", "info");
    } else if (act === "reset") {
      const ok = await confirmDialog({ title: "Réinitialiser la démo ?", body: "Toutes les modifications locales (offres, messages, avis, portefeuille) seront effacées et les données d'origine restaurées.", confirmLabel: "Réinitialiser", danger: true });
      if (!ok) return;
      resetDemo();
      go("auth");
      toast("Données de démonstration restaurées", "success");
    } else if (act === "share") {
      try { await navigator.clipboard.writeText(location.href); } catch { /* ignore */ }
      toast("Lien copié", "success");
    }
  }
});

// Fermer les overlays avec Échap
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const scrim = document.querySelector("#overlays .scrim");
    scrim?.click();
  }
});

// ---------------- Statut bar / horloge ----------------
function tickClock() {
  const el = document.getElementById("sb-time");
  if (!el) return;
  el.textContent = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

// ---------------- Boot ----------------
setRenderer(renderApp);

if (!state.role) router.current = { name: "auth", params: {} };
else router.current = { name: homeFor(state.role), params: {} };

applyLocale();
document.documentElement.dataset.theme = state.theme;
tickClock();
setInterval(tickClock, 30000);
renderApp();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => console.warn("Service worker", err));
  });
}
