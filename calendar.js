// ------------------------------------------------------------
// Calendrier — événements créés automatiquement + « À faire »
// ------------------------------------------------------------
import { state, offerById, infById, brandById, validateDelivery } from "../store.js";
import { t } from "../i18n.js";
import {
  icon, esc, fmtMoney, fmtDate, avatarHTML, statusPill, confirmDialog, toast,
  dayDiff, relTime,
} from "../ui.js";
import { rerender, nav } from "../nav.js";
import { deliverySheet } from "../sheets.js";

const MONTHS = {
  fr: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ar: ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};
const DOW = {
  fr: ["L", "M", "M", "J", "V", "S", "D"],
  en: ["M", "T", "W", "T", "F", "S", "S"],
  ar: ["إث", "ثل", "أر", "خم", "جم", "سب", "أح"],
};
const DATE_LOCALE = { fr: "fr-FR", en: "en-GB", ar: "ar-TN" };
const langKey = () => (MONTHS[state.lang] ? state.lang : "fr");

let cursor = (() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; })();
let selected = ymd(new Date());

function ymd(dt) {
  const x = new Date(dt);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}
const sameDay = (a, b) => ymd(new Date(a)) === ymd(new Date(b));
const isToday = (dt) => sameDay(dt, new Date());

function myOffers() {
  if (state.role === "brand") return state.offers.filter((o) => o.brandId === "b1");
  if (state.role === "influencer") return state.offers.filter((o) => o.infId === "inf1");
  return state.offers;
}

function busySet() {
  const set = new Set();
  if (state.role !== "influencer") return set;
  const inf = infById("inf1");
  const DAY = 86400000;
  inf.busyDays.forEach((i) => set.add(ymd(new Date(Date.now() + i * DAY))));
  return set;
}

function eventsOn(iso) {
  return myOffers().filter((o) => ["accepted", "in_progress", "delivered", "completed", "validated", "dispute"].includes(o.status) && sameDay(o.deadline, iso));
}

export function renderCalendar() {
  const events = myOffers().filter((o) => ["accepted", "in_progress", "delivered", "dispute"].includes(o.status));
  const busy = busySet();
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const selEvents = eventsOn(selected);
  const selBusy = busy.has(selected);
  const selDate = new Date(selected + "T12:00:00");
  const isCurrentMonth = year === new Date().getFullYear() && month === new Date().getMonth();

  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">${state.role === "influencer" ? "Vos échéances" : "Suivi des campagnes"}</div><h1 class="h1">${t("nav.calendar")}</h1></div>
      <div class="topbar-actions">
        <button class="iconbtn" data-root="offers">${icon("clipboard", 18)}</button>
        <button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}</button>
      </div>
    </header>

    <div class="page">
      <div class="card tight" style="padding:16px">
        <div class="month-head">
          <button class="iconbtn sm plain" data-cal-prev aria-label="Mois précédent">${icon("arrowLeft", 17, "rtl-flip")}</button>
          <div class="mh-label">${MONTHS[langKey()][month]} <span class="muted">${year}</span></div>
          <button class="iconbtn sm plain" data-cal-next aria-label="Mois suivant">${icon("arrowRight", 17, "rtl-flip")}</button>
        </div>
        <div class="cal-dow">${DOW[langKey()].map((d) => `<span>${d}</span>`).join("")}</div>
        <div class="cal-grid">
          ${Array.from({ length: offset }, () => `<span class="cal-blank"></span>`).join("")}
          ${Array.from({ length: days }, (_, i) => {
            const dt = new Date(year, month, i + 1);
            const iso = ymd(dt);
            const evs = eventsOn(iso);
            const bz = busy.has(iso);
            return `<button class="cal-day ${isToday(dt) ? "today" : ""} ${selected === iso ? "on" : ""} ${bz ? "busy" : ""} ${evs.length ? "has-ev" : ""}" data-cal-day="${iso}">
              <span class="cd-num">${i + 1}</span>
              <span class="cd-dots">${evs.slice(0, 3).map((o) => `<i class="ev-dot ${o.status === "delivered" ? "accent" : o.status === "dispute" ? "red" : "blue"}"></i>`).join("")}${bz && !evs.length ? '<i class="ev-dot amber"></i>' : ""}</span>
            </button>`;
          }).join("")}
        </div>
        <div class="cal-legend">
          <span><i class="lg-dot blue"></i>Échéance</span>
          <span><i class="lg-dot accent"></i>Livré</span>
          <span><i class="lg-dot amber"></i>Jour occupé</span>
          ${isCurrentMonth ? "" : `<button class="sh-link" data-cal-today style="margin-left:auto">Aujourd'hui</button>`}
        </div>
      </div>

      <div class="cal-daylist mt-12">
        <div class="cld-head">
          <div><div class="eyebrow">${selBusy ? "Jour occupé" : "Agenda"}</div><div class="h3">${selDate.toLocaleDateString(DATE_LOCALE[state.lang] || "fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div></div>
          <span class="pill ${selBusy ? "amber" : "gray"}"><i class="dot"></i>${selBusy ? "Indisponible" : "Libre"}</span>
        </div>
        ${selEvents.length ? selEvents.map((o) => {
          const isBrandSide = state.role === "brand";
          const p = isBrandSide ? infById(o.infId) : brandById(o.brandId);
          return `<div class="agenda-item" data-nav="offer" data-id="${o.id}" role="button" tabindex="0">
            <span class="ag-time">18:00</span>
            <span class="ag-line"></span>
            <span class="grow" style="min-width:0"><span class="ag-title">${esc(o.title)}</span><span class="ag-sub">${esc(p.name)} · <span>échéance de livraison</span></span><span class="mt-4" style="display:inline-flex">${statusPill(o.status)}</span></span>
            ${icon("chevronRight", 16, "lr-arrow")}
          </div>`;
        }).join("") : `<div class="cal-empty">${icon(selBusy ? "lock" : "sun", 20)}<span>${selBusy ? "Jour réservé — déplacement ou tournage." : "Aucune échéance ce jour-là."}</span></div>`}
      </div>

      ${selBusy && selEvents.length === 0 ? `<div class="notice mt-12"><span class="notice-ic">${icon("calendar", 15)}</span><span>Les jours occupés bloquent automatiquement les nouvelles offres : la marque voit vos disponibilités avant d'envoyer une proposition.</span></div>` : ""}

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">À faire</span><span class="sh-sub">${events.length} ${t("common.campaigns")}</span></div>
      <div class="stack gap-8">
        ${events.length ? [...events].sort((a, b) => new Date(a.deadline) - new Date(b.deadline)).map(todoRow).join("") : `<div class="empty"><div class="e-ic">${icon("calendarCheck", 24)}</div><div class="e-title">Tout est à jour</div><div class="e-sub">Une offre acceptée crée automatiquement un événement ici.</div></div>`}
      </div>

      <div class="notice mt-16"><span class="notice-ic">${icon("bell", 16)}</span><span>Rappels automatiques par notification : J−3 puis J−1 avant chaque échéance, et alerte en cas de retard.</span></div>
    </div>
  </div>`;
}

function todoRow(o) {
  const isBrandSide = state.role === "brand";
  const overdue = dayDiff(o.deadline) < 0 && !["completed", "validated"].includes(o.status);
  const d = o.deliverable || {};
  let stateLabel, tone, btn = "";
  if (o.status === "delivered") {
    stateLabel = isBrandSide ? "Remis · à valider" : "Remis · en validation";
    tone = "accent";
    if (isBrandSide) btn = `<button class="btn xs" data-cal-validate="${o.id}">Valider</button>`;
  } else if (d.status === "changes_requested") {
    stateLabel = "Reprise demandée"; tone = "amber";
    if (!isBrandSide) btn = `<button class="btn xs" data-cal-deliver="${o.id}">Corriger</button>`;
  } else if (o.status === "accepted" && !o.payment) {
    stateLabel = isBrandSide ? "À payer" : "Attribué · attente paiement"; tone = "amber";
    if (isBrandSide) btn = `<button class="btn xs" data-cal-pay="${o.id}">Payer</button>`;
  } else if (o.status === "in_progress") {
    stateLabel = overdue ? "En retard" : "Attribué · en cours";
    tone = overdue ? "red" : "blue";
    if (!isBrandSide) btn = `<button class="btn xs ghost" data-cal-deliver="${o.id}">Déposer</button>`;
  } else {
    stateLabel = "Litige"; tone = "red";
  }
  const p = isBrandSide ? infById(o.infId) : brandById(o.brandId);
  return `<div class="todo ${overdue ? "late" : ""}" data-nav="offer" data-id="${o.id}" role="button" tabindex="0">
    ${avatarHTML(p, "sm")}
    <span class="grow" style="min-width:0">
      <span class="todo-title" style="display:block">${esc(o.title)}</span>
      <span class="todo-meta"><span class="pill ${tone}"><i class="dot"></i>${stateLabel}</span><span class="tiny faint">${icon("clock", 11)} ${fmtDate(o.deadline, { weekday: true })}</span></span>
    </span>
    ${btn || icon("chevronRight", 16, "lr-arrow")}
  </div>`;
}

export function mountCalendar() {
  const root = document.querySelector(".screen");
  if (!root) return;
  root.querySelector("[data-cal-prev]")?.addEventListener("click", () => {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1);
    rerender();
  });
  root.querySelector("[data-cal-next]")?.addEventListener("click", () => {
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
    rerender();
  });
  root.querySelector("[data-cal-today]")?.addEventListener("click", () => {
    const now = new Date();
    cursor = new Date(now.getFullYear(), now.getMonth(), 1);
    selected = ymd(now);
    rerender();
  });
  root.querySelectorAll("[data-cal-day]").forEach((b) => b.addEventListener("click", () => {
    selected = b.dataset.calDay;
    rerender();
  }));
  root.querySelectorAll("[data-cal-deliver]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    deliverySheet(b.dataset.calDeliver);
  }));
  root.querySelectorAll("[data-cal-pay]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    nav("pay", { id: b.dataset.calPay });
  }));
  root.querySelectorAll("[data-cal-validate]").forEach((b) => b.addEventListener("click", async (e) => {
    e.stopPropagation();
    const o = offerById(b.dataset.calValidate);
    const ok = await confirmDialog({ title: "Valider le livrable ?", body: `Le montant de ${fmtMoney(o.price)} sera libéré au créateur.`, confirmLabel: "Valider" });
    if (!ok) return;
    validateDelivery(o.id);
    toast("Livrable validé · fonds libérés");
    rerender();
  }));
}
