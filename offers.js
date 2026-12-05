// ------------------------------------------------------------
// Offres : liste, détail, négociation, création
// ------------------------------------------------------------
import {
  state, infById, brandById, offerById, offersForSide,
  createOffer, acceptOffer, refuseOffer, validateDelivery,
  commissionRate, feeAmount, netAmount,
} from "../store.js";
import { t, tf } from "../i18n.js";
import {
  icon, esc, fmtMoney, fmtDate, relTime, avatarHTML, verifiedHTML, statusPill,
  stepperHTML, openSheet, confirmDialog, toast, deadlineMeta, emptyState, gradCss,
} from "../ui.js";
import { rerender, nav, go } from "../nav.js";
import { counterSheet, refuseSheet, deliverySheet, changesSheet, disputeSheet, reviewSheet } from "../sheets.js";

const TABS = [["all", "Toutes"], ["todo", "À traiter"], ["active", "En cours"], ["done", "Terminées"]];

const isMine = (o) => (state.role === "brand" ? o.brandId === "b1" : state.role === "influencer" ? o.infId === "inf1" : true);

function otherParty(o) {
  if (state.role === "brand") return { type: "inf", entity: infById(o.infId) };
  return { type: "brand", entity: brandById(o.brandId) };
}

function needsAction(o) {
  if (!isMine(o)) return false;
  if (state.role === "brand") {
    if (o.status === "negotiating" && o.negotiation?.by === "influencer") return true;
    if (o.status === "accepted" && !o.payment) return true;
    if (o.status === "delivered") return true;
    if (o.status === "completed" && !o.review) return true;
  } else {
    if (["pending", "negotiating"].includes(o.status) && (o.status === "pending" || o.negotiation?.by === "brand")) return true;
    if (o.status === "accepted" && o.payment) return true;
    if (o.deliverable?.status === "changes_requested") return true;
    if (o.status === "in_progress" && o.deliverable?.status === "pending") return true;
  }
  return false;
}

function actionBadge(o) {
  if (state.role === "brand") {
    if (o.status === "accepted" && !o.payment) return ["Payer", "pay"];
    if (o.status === "delivered") return ["Valider", "validate"];
    if (o.status === "completed" && !o.review) return ["Noter", "review"];
    if (o.status === "negotiating" && o.negotiation?.by === "influencer") return ["Répondre", "open"];
  } else {
    if (o.status === "pending") return ["Répondre", "open"];
    if (o.status === "negotiating" && o.negotiation?.by === "brand") return ["Répondre", "open"];
    if (o.status === "accepted" && o.payment) return ["Livrer", "deliver"];
    if (o.status === "in_progress" && o.deliverable?.status === "pending") return ["Livrer", "deliver"];
    if (o.deliverable?.status === "changes_requested") return ["Corriger", "deliver"];
  }
  return null;
}

// ---------------- Liste ----------------
export function renderOffers() {
  const mine = offersForSide().filter(isMine);
  const tabList = mine.filter((o) => {
    if (tabKey === "todo") return needsAction(o);
    if (tabKey === "active") return ["accepted", "in_progress", "delivered", "dispute", "validated"].includes(o.status);
    if (tabKey === "done") return ["completed", "cancelled"].includes(o.status);
    return true;
  }).sort((a, b) => (needsAction(b) ? 1 : 0) - (needsAction(a) ? 1 : 0) || new Date(b.updatedAt) - new Date(a.updatedAt));

  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">${state.role === "brand" ? "Campagnes" : "Vos collaborations"}</div><h1 class="h1">${t("nav.offers")}</h1></div>
      <div class="topbar-actions">
        <button class="iconbtn" data-root="calendar">${icon("calendarCheck", 18)}</button>
        <button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}${state.notifications.some((n) => n.role === state.role && !n.read) ? '<i class="dot-badge"></i>' : ""}</button>
      </div>
    </header>

    <div class="page">
      ${summaryStrip()}

      <div class="segmented mt-16" style="overflow-x:auto;flex-wrap:nowrap">
        ${TABS.map(([k, l]) => {
          const n = k === "all" ? mine.length : k === "todo" ? mine.filter(needsAction).length : k === "active" ? mine.filter((o) => ["accepted", "in_progress", "delivered", "dispute"].includes(o.status)).length : mine.filter((o) => ["completed", "cancelled"].includes(o.status)).length;
          return `<button class="seg ${tabKey === k ? "active" : ""}" data-otab="${k}" style="flex:1">${l}${n ? `<span class="seg-n">${n}</span>` : ""}</button>`;
        }).join("")}
      </div>

      <div class="stack gap-10 mt-14">
        ${tabList.length ? tabList.map(offerCard).join("") : emptyState("clipboard", "Aucune offre ici", "Envoyez une proposition depuis un profil ou l'onglet Explorer.", state.role === "brand" ? `<button class="btn mt-14" data-root="explore">${icon("search", 15)} Explorer</button>` : "")}
      </div>

      ${state.role === "brand" ? `<button class="btn block mt-16" data-root="explore">${icon("plus", 16)} Créer une offre</button>` : ""}
      <div style="height:8px"></div>
    </div>
  </div>`;
}

let tabKey = "all";

function summaryStrip() {
  if (state.role === "brand") {
    const toPay = state.offers.filter((o) => o.brandId === "b1" && o.status === "accepted" && !o.payment);
    const toValidate = state.offers.filter((o) => o.brandId === "b1" && o.status === "delivered");
    const held = state.offers.filter((o) => o.brandId === "b1" && o.payment?.status === "held").reduce((s, o) => s + o.payment.amount, 0);
    return `<div class="sum-strip">
      <div class="sum-cell"><span class="sum-n">${toPay.length}</span><span class="sum-l">À payer</span></div>
      <div class="sum-div"></div>
      <div class="sum-cell"><span class="sum-n" style="color:var(--accent)">${toValidate.length}</span><span class="sum-l">À valider</span></div>
      <div class="sum-div"></div>
      <div class="sum-cell"><span class="sum-n" style="color:var(--ok)">${fmtMoney(held, false)}</span><span class="sum-l">TND en séquestre</span></div>
    </div>`;
  }
  const toAnswer = state.offers.filter((o) => o.infId === "inf1" && ["pending", "negotiating"].includes(o.status) && (o.status === "pending" || o.negotiation?.by === "brand"));
  const toDeliver = state.offers.filter((o) => o.infId === "inf1" && ["accepted", "in_progress"].includes(o.status));
  return `<div class="sum-strip">
    <div class="sum-cell"><span class="sum-n" style="color:var(--accent)">${toAnswer.length}</span><span class="sum-l">À traiter</span></div>
    <div class="sum-div"></div>
    <div class="sum-cell"><span class="sum-n">${toDeliver.length}</span><span class="sum-l">À livrer</span></div>
    <div class="sum-div"></div>
    <div class="sum-cell"><span class="sum-n" style="color:var(--ok)">${fmtMoney(state.wallet.available, false)}</span><span class="sum-l">TND disponibles</span></div>
  </div>`;
}

function offerCard(o) {
  const p = otherParty(o);
  const e = p.entity;
  const unread = threadUnread(o.id);
  const act = actionBadge(o);
  const dm = deadlineMeta(o);
  const canDeadline = ["accepted", "in_progress", "delivered", "pending", "negotiating"].includes(o.status);
  return `<div class="offer-card ${needsAction(o) ? "todo" : ""}" data-nav="offer" data-id="${o.id}" role="button" tabindex="0">
    <div class="oc-top">
      ${avatarHTML(e, "sm", "")}
      <div class="grow" style="min-width:0">
        <div class="oc-title">${esc(o.title)} ${unread ? '<i class="dot-badge inline"></i>' : ""}</div>
        <div class="oc-sub">${p.type === "inf" ? verifiedHTML(e, 12) : ""} ${esc(e.name)} · ${esc(e.city || e.sector || "")}</div>
      </div>
      ${statusPill(o.status)}
    </div>
    <div class="oc-foot">
      <span class="oc-price">${fmtMoney(o.price)}</span>
      <span class="oc-sep"></span>
      <span class="oc-meta-item">${icon("video", 13)} ${o.deliverables.map(([ty, n]) => `${n} ${ty}`).join(" + ")}</span>
      <span class="grow"></span>
      ${canDeadline ? `<span class="oc-deadline ${dm.tone}">${icon("clock", 12)} ${dm.label}</span>` : ""}
    </div>
    ${act ? `<div class="oc-actions">
      <span class="oc-act-note">${icon("bolt", 12)} Action requise</span>
      <button class="btn xs ${act[1] === "pay" || act[1] === "validate" ? "" : "ghost"}" data-oa="${act[1]}" data-id="${o.id}">${act[0]}</button>
    </div>` : ""}
  </div>`;
}

function threadUnread(offerId) {
  const arr = state.threads[offerId] || [];
  return arr.some((m) => m.sender !== "system" && m.sender !== state.role && !m.read);
}

export function mountOffers() {
  document.querySelectorAll("[data-otab]").forEach((b) => b.addEventListener("click", () => {
    tabKey = b.dataset.otab;
    rerender();
  }));
}

// ---------------- Détail ----------------
export function renderOffer(params) {
  const o = offerById(params.id);
  if (!o) return `<div class="screen"><div class="empty"><div class="e-title">Offre introuvable</div></div></div>`;
  const p = otherParty(o);
  const e = p.entity;
  const isBrandSide = state.role === "brand";
  const neg = o.negotiation;
  const negFromMe = neg && ((neg.by === "influencer" && state.role === "influencer") || (neg.by === "brand" && state.role === "brand"));
  const canNegotiate = o.status === "pending"
    ? state.role === "influencer"
    : o.status === "negotiating"
      ? (!neg || (neg.by === "influencer" ? isBrandSide : !isBrandSide))
      : false;
  const dm = deadlineMeta(o);
  const pay = o.payment;

  return `<div class="screen with-bar">
    <header class="topbar">
      <button class="iconbtn plain" data-back>${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Détail de l'offre</div><div class="tiny faint">${esc(o.id.toUpperCase())}</div></div>
      <button class="iconbtn plain" data-more-offer="${o.id}">${icon("more", 19)}</button>
    </header>

    <div class="page">
      <div class="offer-hero">
        <div class="row between">
          ${statusPill(o.status)}
          ${["pending", "negotiating", "accepted", "in_progress", "delivered"].includes(o.status) ? `<span class="oc-deadline ${dm.tone}">${icon("clock", 12)} ${dm.label}</span>` : ""}
        </div>
        <h2 class="offer-title">${esc(o.title)}</h2>
        <button class="offer-party" data-nav="${p.type === "inf" ? "inf" : "brand-profile"}" data-id="${e.id}">
          ${avatarHTML(e, "sm")}
          <span class="grow" style="text-align:start"><span class="h4" style="display:flex;align-items:center;gap:5px">${esc(e.name)} ${verifiedHTML(e, 13)}</span><span class="tiny faint">${p.type === "inf" ? esc(e.handle) : esc(e.sector)}</span></span>
          ${icon("chevronRight", 16, "lr-arrow")}
        </button>
        <div class="offer-price-row">
          <div><div class="eyebrow">Montant de l'offre</div><div class="offer-price">${fmtMoney(o.price)}</div></div>
          <div style="text-align:end"><div class="eyebrow">Commission ${Math.round(commissionRate() * 100)} %</div><div class="small" style="color:var(--ok);font-weight:700"><span>Net créateur</span> ${fmtMoney(netAmount(o.price))}</div></div>
        </div>
      </div>

      ${["pending", "negotiating", "accepted", "in_progress", "delivered", "completed", "validated"].includes(o.status) ? `<div class="card tight mt-12" style="padding:16px 10px">${stepperHTML(o.status)}</div>` : ""}

      ${o.status === "dispute" ? disputeCard(o) : ""}

      ${neg && ["pending", "negotiating"].includes(o.status) ? negotiationCard(o, neg, negFromMe, canNegotiate) : ""}

      <div class="card tight mt-12">
        <div class="h4 mb-10">${icon("briefcase", 15)} Brief</div>
        <div class="brief-block"><span class="bb-lbl">Objectif</span><p>${esc(o.brief.objective) || "—"}</p></div>
        <div class="brief-block"><span class="bb-lbl">Ton & style</span><p>${esc(o.brief.tone) || "—"}</p></div>
        <div class="brief-block"><span class="bb-lbl">Éléments obligatoires</span><p>${esc(o.brief.mustInclude) || "—"}</p></div>
        ${o.brief.hashtags.length ? `<div class="tagrow mt-8">${o.brief.hashtags.map((h) => `<span class="tag">${esc(h.startsWith("#") ? h : "#" + h)}</span>`).join("")}</div>` : ""}
        ${o.brief.attachments.length ? `<div class="mt-10 stack gap-6">${o.brief.attachments.map((f) => `<div class="doc-chip"><span class="dc-ic">${icon("file", 14)}</span><span class="grow">${esc(f)}</span>${icon("download", 14, "faint")}</div>`).join("")}</div>` : ""}
      </div>

      <div class="card tight mt-12">
        <div class="h4 mb-10">${icon("video", 15)} Livrables demandés</div>
        <div class="tagrow">${o.deliverables.map(([ty, n]) => `<span class="pill gray">${n}× ${esc(ty)}</span>`).join("")}</div>
        <div class="kv mt-10"><span>Échéance</span><b>${fmtDate(o.deadline, { weekday: true })}</b></div>
        <div class="kv"><span>Créée le</span><b>${fmtDate(o.createdAt, { time: true })}</b></div>
      </div>

      ${paymentCard(o)}
      ${deliverableCard(o)}
      ${reviewCard(o)}
      ${timelineCard(o)}

      ${["completed", "cancelled"].includes(o.status) ? "" : `<button class="btn ghost block mt-16" data-chat="${o.id}">${icon("chat", 16)} Ouvrir la discussion</button>`}
      ${["in_progress", "delivered", "accepted"].includes(o.status) ? `<button class="btn plain block mt-8 tiny" data-dispute="${o.id}" style="color:var(--muted)">${icon("flag", 13)} Signaler un problème</button>` : ""}
      <div style="height:64px"></div>
    </div>

    ${actionBar(o, neg, canNegotiate)}
  </div>`;
}

function negotiationCard(o, neg, fromMe, canAct) {
  const proposer = neg.by === "influencer" ? infById(o.infId) : brandById(o.brandId);
  return `<div class="neg-card mt-12">
    <div class="row between"><span class="pill violet">${icon("refresh", 12)} Contre-proposition</span><span class="tiny faint">${relTime(neg.at)}</span></div>
    <div class="row gap-16 mt-10">
      <div><div class="eyebrow">Prix proposé</div><div class="h2">${fmtMoney(neg.price)}</div></div>
      <div><div class="eyebrow">Nouvelle date</div><div class="h3" style="font-size:15px">${fmtDate(neg.deadline, { weekday: true })}</div></div>
    </div>
    ${neg.note ? `<p class="small muted mt-8" style="font-style:italic">« ${esc(neg.note)} »</p>` : ""}
    <div class="tiny faint mt-8">${tf("offer.proposedBy", { name: esc(proposer.name) })}</div>
    ${fromMe ? `<div class="neg-wait mt-10">${icon("clock", 14)} En attente de la réponse de ${state.role === "brand" ? "l'influenceur" : "la marque"}</div>` : ""}
  </div>`;
}

function paymentCard(o) {
  const isBrandSide = state.role === "brand";
  if (!o.payment) {
    if (o.status !== "accepted") return "";
    return `<div class="card tight mt-12">
      <div class="h4 mb-8">${icon("lock", 15)} Paiement sécurisé</div>
      <p class="small muted">${isBrandSide ? "Payez pour démarrer la collaboration. Le montant est bloqué en séquestre et libéré après validation du livrable." : "En attente du paiement de la marque. La collaboration démarrera dès la mise sous séquestre."}</p>
      ${isBrandSide ? `<button class="btn block mt-12" data-pay="${o.id}">${icon("card", 16)} Payer ${fmtMoney(o.price)}</button>` : `<div class="notice mt-10"><span class="notice-ic">${icon("clock", 15)}</span><span>L'offre est acceptée. Vous serez notifié dès le paiement.</span></div>`}
    </div>`;
  }
  const statusMap = {
    held: ["Sous séquestre", "amber", "Les fonds sont bloqués sur un compte séquestre et seront libérés après validation."],
    released: ["Fonds libérés", "green", "La collaboration est validée, le créateur a été payé."],
    refunded: ["Remboursé", "red", "Le paiement a été remboursé à la marque."],
  };
  const [lbl, tone, desc] = statusMap[o.payment.status] || ["Paiement", "gray", ""];
  return `<div class="card tight mt-12">
    <div class="row between"><div class="h4">${icon("shieldCheck", 15)} Paiement</div><span class="pill ${tone}"><i class="dot"></i>${lbl}</span></div>
    <div class="escrow-box mt-10">
      <div class="row between"><span class="small muted">Montant</span><b>${fmtMoney(o.payment.amount)}</b></div>
      <div class="row between"><span class="small muted">Commission plateforme (${Math.round(o.payment.commission * 100)} %)</span><b>${fmtMoney(feeAmount(o.payment.amount))}</b></div>
      <div class="row between" style="padding-top:6px;border-top:1px dashed var(--line)"><span class="small" style="font-weight:700">Net créateur</span><b style="color:var(--ok)">${fmtMoney(netAmount(o.payment.amount))}</b></div>
      <div class="tiny faint mt-8">${icon("card", 11)} ${esc(o.payment.provider)} · ${fmtDate(o.payment.paidAt, { time: true })}</div>
    </div>
    <p class="tiny faint mt-8">${desc}</p>
    ${o.payment.status === "held" && isBrandSide ? `<button class="btn ghost xs mt-8" data-sheet="invoices">${icon("receipt", 13)} Voir la facture</button>` : ""}
  </div>`;
}

function deliverableCard(o) {
  const d = o.deliverable || {};
  const isInf = state.role === "influencer";
  const isBrandSide = state.role === "brand";
  if (!["accepted", "in_progress", "delivered", "completed", "dispute", "validated"].includes(o.status)) return "";
  return `<div class="card tight mt-12">
    <div class="row between"><div class="h4">${icon("upload", 15)} Livrable</div>
      ${d.status === "approved" ? `<span class="pill green"><i class="dot"></i>Validé</span>` : d.status === "submitted" ? `<span class="pill accent"><i class="dot"></i>À valider</span>` : d.status === "changes_requested" ? `<span class="pill amber"><i class="dot"></i>Reprise</span>` : `<span class="pill gray"><i class="dot"></i>En attente</span>`}
    </div>
    ${d.feedback ? `<div class="notice warn mt-10" style="align-items:flex-start"><span class="notice-ic">${icon("alert", 15)}</span><span><b>Modification demandée :</b> ${esc(d.feedback)}</span></div>` : ""}
    ${d.status === "submitted" || d.status === "approved" ? `
      <div class="deliv-file mt-10">
        <span class="df-ic">${icon("play", 14)}</span>
        <span class="grow" style="min-width:0"><span class="small" style="font-weight:700;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.link)}</span><span class="tiny faint">Remis ${relTime(d.at)}${d.note ? " · " + esc(d.note) : ""}</span></span>
        <button class="iconbtn xs plain" onclick="window.open('${esc(d.link)}','_blank')" aria-label="Ouvrir">${icon("arrowUpRight", 14)}</button>
      </div>` : `<p class="small muted mt-8">${isInf ? "Déposez votre travail (lien de la vidéo, fichier ou captures). La marque validera ou demandera une modification." : "En attente du travail de l'influenceur. Vous serez notifié dès la remise."}</p>`}
    ${isInf && ["pending", "changes_requested", "submitted"].includes(d.status) && o.status !== "completed" ? `<button class="btn ${d.status === "changes_requested" ? "" : "ghost"} block mt-10" data-deliver="${o.id}">${icon("upload", 14)} ${d.status === "changes_requested" ? "Corriger & redéposer" : d.status === "submitted" ? "Mettre à jour le livrable" : "Déposer le livrable"}</button>` : ""}
    ${isBrandSide && d.status === "submitted" ? `<div class="row gap-8 mt-10"><button class="btn grow" data-validate="${o.id}">${icon("check", 15)} Valider</button><button class="btn ghost grow" data-changes="${o.id}">${icon("refresh", 14)} Modifier</button></div>` : ""}
  </div>`;
}

function reviewCard(o) {
  const isBrandSide = state.role === "brand";
  if (o.status !== "completed") return "";
  if (!o.review) {
    return isBrandSide ? `<div class="card tight mt-12" style="border-color:rgba(252,211,77,.35);background:linear-gradient(135deg,rgba(252,211,77,.08),transparent)">
      <div class="row between"><div class="h4">${icon("starFill", 15)} Votre avis compte</div></div>
      <p class="small muted mt-6">La collaboration est terminée. Notez votre expérience pour aider les autres marques.</p>
      <button class="btn block mt-10" data-review="${o.id}">${icon("starFill", 15)} Laisser un avis</button>
    </div>` : `<div class="notice mt-12"><span class="notice-ic">${icon("checkCircle", 15)}</span><span>Collaboration terminée. La marque peut laisser un avis — vous pourrez y répondre.</span></div>`;
  }
  return `<div class="card tight mt-12">
    <div class="row between"><div class="h4">${icon("starFill", 15)} Avis de la marque</div><span style="color:var(--gold);display:inline-flex">${starsRow(o.review.stars)}</span></div>
    <p class="small muted mt-8">${esc(o.review.text)}</p>
    ${o.review.reply ? `<div class="rreply mt-10"><b>Votre réponse</b><br>${esc(o.review.reply)}</div>` : ""}
  </div>`;
}

const starsRow = (n) => Array.from({ length: 5 }, (_, i) => `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style="opacity:${i < n ? 1 : .22}"><path d="M12 2.6l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.7 6.1 20.8l1.2-6.6L2.4 9.6l6.7-.9z"/></svg>`).join("");

function timelineCard(o) {
  const names = { brand: "Marque", influencer: "Influenceur", admin: "Administration", system: "Système" };
  const icons = { Créée: "plus", Acceptée: "check", "Contre-proposition acceptée": "check", "Paiement en séquestre": "lock", "Livrable remis": "upload", Validée: "checkCircle", "Fonds libérés": "wallet", Refusée: "xCircle", "Litige ouvert": "alert", "Litige résolu — fonds libérés": "checkCircle", "Litige résolu — remboursement": "refresh", "Modification demandée": "refresh" };
  return `<div class="card tight mt-12">
    <div class="h4 mb-12">${icon("clockPlay", 15)} Historique</div>
    <div class="timeline">
      ${[...o.events].reverse().map(([label, at, by]) => `<div class="tl-item">
        <span class="tl-dot ${label.includes("Litige") ? "red" : label.includes("libérés") || label.includes("Valid") ? "green" : ""}">${icon(icons[label] || (Object.keys(icons).find((k) => label.startsWith(k)) && icons[Object.keys(icons).find((k) => label.startsWith(k))]) || "info", 11)}</span>
        <span class="grow"><span class="tl-l">${esc(label)}</span><span class="tl-m">${names[by] || by} · ${fmtDate(at, { time: true })}</span></span>
      </div>`).join("")}
    </div>
  </div>`;
}

function disputeCard(o) {
  const d = o.dispute || {};
  return `<div class="card mt-12" style="border-color:rgba(248,113,113,.4);background:linear-gradient(135deg,rgba(248,113,113,.1),transparent)">
    <div class="row between"><div class="h4" style="color:#fca5a5">${icon("alert", 15)} Litige en cours</div><span class="pill red"><i class="dot"></i>${d.status === "open" ? "Examen admin" : "Résolu"}</span></div>
    <p class="small muted mt-8">${esc(d.reason)}</p>
    <div class="tiny faint mt-8">Ouvert par ${d.by === "brand" ? brandById(o.brandId).name : infById(o.infId).name} · ${relTime(d.at)}</div>
    ${d.resolution ? `<div class="notice mt-10" style="align-items:flex-start"><span class="notice-ic">${icon("shieldCheck", 15)}</span><span>${esc(d.resolution)}</span></div>` : `<div class="tiny faint mt-8">Les fonds (${fmtMoney(o.payment?.amount || o.price)}) restent bloqués jusqu'à la décision de l'administration.</div>`}
  </div>`;
}

function actionBar(o, neg, canNegotiate) {
  const isBrandSide = state.role === "brand";
  const btns = [];
  if (["pending", "negotiating"].includes(o.status)) {
    if (canNegotiate) {
      btns.push(`<button class="btn ghost grow" data-refuse="${o.id}">Refuser</button>`);
      btns.push(`<button class="btn ghost grow" data-counter="${o.id}">Négocier</button>`);
      btns.push(`<button class="btn grow" data-accept="${o.id}">Accepter</button>`);
    } else {
      btns.push(`<button class="btn ghost grow" data-refuse="${o.id}">Annuler</button>`);
      btns.push(`<button class="btn ghost" data-chat="${o.id}">${icon("chat", 15)}</button>`);
      btns.push(`<button class="btn grow" disabled style="opacity:.55">En attente</button>`);
    }
  } else if (o.status === "accepted" && !o.payment && isBrandSide) {
    btns.push(`<button class="btn ghost grow" data-chat="${o.id}">${icon("chat", 15)} Discuter</button>`);
    btns.push(`<button class="btn grow" data-pay="${o.id}">${icon("lock", 15)} Payer ${fmtMoney(o.price)}</button>`);
  } else if (o.status === "delivered" && isBrandSide) {
    btns.push(`<button class="btn ghost grow" data-changes="${o.id}">Demander une modification</button>`);
    btns.push(`<button class="btn grow" data-validate="${o.id}">Valider & libérer</button>`);
  } else if (o.status === "completed" && isBrandSide && !o.review) {
    btns.push(`<button class="btn grow" data-review="${o.id}">${icon("starFill", 15)} Laisser un avis</button>`);
  } else if (["in_progress", "accepted"].includes(o.status)) {
    btns.push(`<button class="btn grow" data-chat="${o.id}">${icon("chat", 15)} Ouvrir la discussion</button>`);
  }

  if (!btns.length) return "";
  return `<div class="offer-actions"><div class="oa-row">${btns.join("")}</div></div>`;
}

export function mountOffer(params) {
  const root = document.querySelector(".screen");
  const o = offerById(params.id);
  if (!root || !o) return;
  const on = (sel, fn) => root.querySelectorAll(sel).forEach((b) => b.addEventListener("click", () => fn(b)));

  on("[data-accept]", async (b) => {
    const ok = await confirmDialog({
      title: "Accepter l'offre ?",
      body: `En acceptant, un événement sera automatiquement ajouté au calendrier de la collaboration avec la date limite du ${fmtDate(o.deadline, { weekday: true })}.`,
      confirmLabel: "Accepter",
    });
    if (!ok) return;
    acceptOffer(b.dataset.accept);
    toast("Offre acceptée · événement ajouté au calendrier");
    rerender();
  });
  on("[data-refuse]", (b) => refuseSheet(b.dataset.refuse));
  on("[data-counter]", (b) => counterSheet(b.dataset.counter));
  on("[data-chat]", (b) => nav("chat", { id: b.dataset.chat }));
  on("[data-deliver]", (b) => deliverySheet(b.dataset.deliver));
  on("[data-changes]", (b) => changesSheet(b.dataset.changes));
  on("[data-dispute]", (b) => disputeSheet(b.dataset.dispute));
  on("[data-review]", (b) => reviewSheet(b.dataset.review));
  on("[data-pay]", (b) => nav("pay", { id: b.dataset.pay }));
  on("[data-validate]", async (b) => {
    const ok = await confirmDialog({
      title: "Valider et libérer les fonds ?",
      body: `Le livrable sera approuvé et ${fmtMoney(netAmount(o.price))} seront libérés au portefeuille du créateur. Cette action est définitive.`,
      confirmLabel: "Valider",
    });
    if (!ok) return;
    validateDelivery(b.dataset.validate);
    toast("Livrable validé · fonds libérés");
    rerender();
  });
  root.querySelector("[data-more-offer]")?.addEventListener("click", () => {
    openSheet({
      title: "Options de l'offre",
      body: `<div class="stack gap-8">
        <button class="listrow" data-opt="chat"><span class="lr-icon">${icon("chat", 17)}</span><span class="grow h4">Ouvrir la discussion</span></button>
        <button class="listrow" data-opt="copy"><span class="lr-icon">${icon("share", 17)}</span><span class="grow h4">Copier le récapitulatif</span></button>
        <button class="listrow" data-opt="report"><span class="lr-icon" style="color:var(--warn)">${icon("flag", 17)}</span><span class="grow h4">Signaler</span></button>
      </div>`,
      onMount: (close, s) => {
        s.querySelectorAll("[data-opt]").forEach((b) => b.addEventListener("click", () => {
          close();
          if (b.dataset.opt === "chat") nav("chat", { id: o.id });
          else toast(b.dataset.opt === "copy" ? "Récapitulatif copié" : "Signalement envoyé à la modération", "info");
        }));
      },
    });
  });
}

// ---------------- Création ----------------
let draftAttachments = [], draftCounts = null;

const DELIV_TYPES = ["Reel", "Story", "Post", "YouTube intégration", "Live", "Photos"];

export function renderCreate(params) {
  const infs = [...state.influencers].sort((a, b) => b.rating - a.rating);
  const preselected = params.id && infById(params.id) ? params.id : infs[0].id;
  const inf = infById(preselected);
  if (!draftAttachments) draftAttachments = [];
  if (!draftCounts) draftCounts = { Reel: 1, Story: 2, Post: 0, "YouTube intégration": 0, Live: 0, Photos: 0 };
  const dflt = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const fee = feeAmount(inf.priceFrom);

  return `<div class="screen with-bar">
    <header class="topbar">
      <button class="iconbtn plain" data-back>${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Nouvelle offre</div><div class="tiny faint">Étape 1 / 1</div></div>
      <span style="width:38px"></span>
    </header>

    <div class="page">
      <div class="eyebrow mb-8">Créateur sélectionné</div>
      <div class="inf-picker">
        ${infs.map((i) => `<button class="pick ${i.id === preselected ? "on" : ""}" data-pick="${i.id}">
          ${avatarHTML(i, "sm")}
          <span class="pick-name">${esc(i.name.split(" ")[0])}</span>
        </button>`).join("")}
      </div>
      <div class="card tight mt-10">
        <div class="row gap-10">
          ${avatarHTML(inf, "md", "ring")}
          <div class="grow"><div class="h4 row gap-5">${esc(inf.name)} ${verifiedHTML(inf, 13)}</div><div class="tiny faint"><span>${esc(inf.catLabel)}</span> · ${esc(inf.city)} · <span>à partir de</span> ${fmtMoney(inf.priceFrom)}</div><div class="mt-4">${starsInline(inf.rating)} <span class="tiny faint">${tf("profile.reviewsCount", { n: inf.reviewsCount })}</span></div></div>
        </div>
      </div>

      <form id="co-form" class="mt-16">
        <input type="hidden" id="co-inf" value="${preselected}">
        <label class="field"><span class="field-label">Titre de la campagne</span>
          <input class="input" id="co-title" placeholder="Ex. Lancement de la collection d'été" maxlength="60" required>
        </label>

        <label class="field"><span class="field-label">Objectif du brief</span>
          <textarea class="textarea" id="co-objective" rows="3" placeholder="Ce que vous voulez obtenir : notoriété, ventes, réservations…"></textarea>
        </label>

        <div class="grid-2">
          <label class="field"><span class="field-label">Ton & style</span>
            <input class="input" id="co-tone" placeholder="Chaleureux, fun…">
          </label>
          <label class="field"><span class="field-label">Prix (TND)</span>
            <input class="input" id="co-price" type="number" min="20" step="10" value="${inf.priceFrom}" required>
          </label>
        </div>

        <label class="field"><span class="field-label">Éléments obligatoires</span>
          <textarea class="textarea" id="co-must" rows="2" placeholder="Mentions, hashtags, produits à montrer…"></textarea>
        </label>

        <div class="grid-2">
          <label class="field"><span class="field-label">Hashtags</span>
            <input class="input" id="co-tags" placeholder="#Marque, #Campagne">
          </label>
          <label class="field"><span class="field-label">Date limite</span>
            <input class="input" id="co-deadline" type="date" value="${dflt}" min="${new Date().toISOString().slice(0, 10)}" required>
          </label>
        </div>

        <div class="field-label mt-4">Livrables</div>
        <div class="card tight" style="padding:4px 14px">
          ${DELIV_TYPES.map((ty) => `<div class="deliv-row"><span class="small" style="font-weight:650">${ty}</span>
            <div class="counter"><button type="button" class="cbtn" data-dec="${ty}">−</button><span class="cval" id="cnt-${ty.replace(/\s/g, "")}">${draftCounts[ty]}</span><button type="button" class="cbtn" data-inc="${ty}">+</button></div>
          </div>`).join("")}
        </div>

        <label class="field mt-12"><span class="field-label">Message d'accompagnement</span>
          <textarea class="textarea" id="co-msg" rows="3" placeholder="Présentez votre marque et votre attente…"></textarea>
        </label>

        <div class="field-label">Pièces jointes</div>
        <div class="row gap-6 mt-4" id="co-attach"><button type="button" class="btn xs ghost" data-add-attach>${icon("paperclip", 13)} Ajouter un fichier</button></div>

        <div class="money-box rows mt-16">
          <div class="row between"><span class="small muted">Montant de l'offre</span><b id="co-total">${fmtMoney(inf.priceFrom)}</b></div>
          <div class="row between"><span class="small muted">Commission plateforme (${Math.round(commissionRate() * 100)} %)</span><b id="co-fee">${fmtMoney(fee)}</b></div>
          <div class="row between" style="padding-top:8px;border-top:1px dashed var(--line)"><span class="small" style="font-weight:700">Le créateur reçoit</span><b id="co-net" style="color:var(--ok)">${fmtMoney(inf.priceFrom - fee)}</b></div>
          <div class="tiny faint mt-8">${icon("lock", 11)} <span>Le montant est bloqué en séquestre au paiement et libéré après validation.</span></div>
        </div>

        <div class="row gap-8 mt-14">
          <button type="button" class="btn ghost grow" data-chat-preview>${icon("chat", 15)} Discuter d'abord</button>
          <button type="submit" class="btn grow">${icon("send", 15)} Envoyer l'offre</button>
        </div>
      </form>
      <div style="height:24px"></div>
    </div>
  </div>`;
}

const starsInline = (r) => `<span style="color:var(--gold);display:inline-flex;vertical-align:middle">${Array.from({ length: 5 }, (_, i) => `<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" style="opacity:${i < Math.round(r) ? 1 : 0.22}"><path d="M12 2.6l2.9 6.1 6.7.9-4.9 4.6 1.2 6.6L12 17.7 6.1 20.8l1.2-6.6L2.4 9.6l6.7-.9z"/></svg>`).join("")}</span>`;

export function mountCreate(params) {
  const root = document.querySelector(".screen");
  if (!root) return;
  const form = root.querySelector("#co-form");
  const priceEl = root.querySelector("#co-price");
  const infInput = root.querySelector("#co-inf");

  draftAttachments = [];
  draftCounts = { Reel: 1, Story: 2, Post: 0, "YouTube intégration": 0, Live: 0, Photos: 0 };

  const updateMoney = () => {
    const p = Number(priceEl.value) || 0;
    const fee = Math.round(p * commissionRate() * 100) / 100;
    root.querySelector("#co-total").textContent = fmtMoney(p);
    root.querySelector("#co-fee").textContent = fmtMoney(fee);
    root.querySelector("#co-net").textContent = fmtMoney(p - fee);
  };
  priceEl.addEventListener("input", updateMoney);

  root.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.pick;
    const inf = infById(id);
    root.querySelectorAll("[data-pick]").forEach((x) => x.classList.toggle("on", x === b));
    infInput.value = id;
    priceEl.value = inf.priceFrom;
    updateMoney();
    const card = root.querySelector(".card.tight.mt-10");
    card.querySelector(".avatar").outerHTML = avatarHTML(inf, "md", "ring");
    card.querySelector(".h4").innerHTML = `${esc(inf.name)} ${verifiedHTML(inf, 13)}`;
    card.querySelector(".tiny.faint").innerHTML = `<span>${esc(inf.catLabel)}</span> · ${esc(inf.city)} · <span>à partir de</span> ${fmtMoney(inf.priceFrom)}`;
  }));

  root.querySelectorAll("[data-inc]").forEach((b) => b.addEventListener("click", () => {
    const ty = b.dataset.inc;
    draftCounts[ty] = Math.min(10, draftCounts[ty] + 1);
    root.querySelector(`#cnt-${ty.replace(/\s/g, "")}`).textContent = draftCounts[ty];
  }));
  root.querySelectorAll("[data-dec]").forEach((b) => b.addEventListener("click", () => {
    const ty = b.dataset.dec;
    draftCounts[ty] = Math.max(0, draftCounts[ty] - 1);
    root.querySelector(`#cnt-${ty.replace(/\s/g, "")}`).textContent = draftCounts[ty];
  }));

  root.querySelector("[data-add-attach]")?.addEventListener("click", () => {
    const names = ["moodboard.pdf", "brief-campagne.pdf", "kit-produit.zip", "guide-marque.pdf"];
    const name = names[draftAttachments.length % names.length];
    draftAttachments.push(name);
    const row = root.querySelector("#co-attach");
    const chip = document.createElement("span");
    chip.className = "doc-chip";
    chip.style.margin = "0";
    chip.innerHTML = `<span class="dc-ic">${icon("file", 13)}</span><span>${name}</span><button type="button" class="xrm" aria-label="Retirer">${icon("x", 12)}</button>`;
    chip.querySelector(".xrm").addEventListener("click", () => {
      draftAttachments = draftAttachments.filter((n) => n !== name);
      chip.remove();
    });
    row.appendChild(chip);
  });

  root.querySelector("[data-chat-preview]")?.addEventListener("click", () => {
    toast("La messagerie s'ouvrira après l'envoi de l'offre", "info");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = root.querySelector("#co-title").value.trim();
    if (!title) { toast("Donnez un titre à la campagne", "error"); return; }
    const price = Number(priceEl.value);
    if (!price || price < 20) { toast("Le prix minimum est de 20 TND", "error"); return; }
    const dateVal = root.querySelector("#co-deadline").value;
    const deadline = new Date(dateVal + "T18:00:00").toISOString();
    const deliverables = DELIV_TYPES.filter((ty) => draftCounts[ty] > 0).map((ty) => [ty, draftCounts[ty]]);
    if (!deliverables.length) { toast("Ajoutez au moins un livrable", "error"); return; }

    const id = createOffer({
      infId: infInput.value,
      title,
      price,
      deadline,
      objective: root.querySelector("#co-objective").value.trim(),
      tone: root.querySelector("#co-tone").value.trim(),
      mustInclude: root.querySelector("#co-must").value.trim(),
      hashtags: root.querySelector("#co-tags").value,
      deliverables,
      message: root.querySelector("#co-msg").value.trim(),
      attachments: [...draftAttachments],
    });
    draftAttachments = [];
    draftCounts = null;
    toast("Offre envoyée au créateur");
    go("offer", { id });
  });
}

// ---------------- Profil marque (public) ----------------
export function renderBrandProfile(params) {
  const b = params.id === "brand" || !params.id ? { ...state.brands.find((x) => x.id === "b1"), ...state.brandProfile, id: "b1" } : brandById(params.id);
  const list = state.offers.filter((o) => o.brandId === b.id);
  const done = list.filter((o) => o.status === "completed");
  const reviews = state.reviews.filter((r) => r.brandId === b.id);
  const avg = reviews.length ? (reviews.reduce((s, r) => s + r.stars, 0) / reviews.length).toFixed(1) : "—";
  return `<div class="screen">
    <div class="profile-hero short">
      <div class="hero-grad" style="background:${gradCss(b.logoGrad)}"></div>
      <div class="hero-actions"><button class="iconbtn on-dark sm" data-back>${icon("arrowLeft", 19, "rtl-flip")}</button></div>
    </div>
    <div class="profile-head">
      <div class="avatar-wrap">
        <span class="avatar-ring"><span class="avatar xl ${b.logoGrad || "g4"}" style="border-radius:26px;font-size:26px">${esc(b.initials)}</span></span>
      </div>
      <div class="profile-name row gap-6">${esc(b.name)} ${b.verified ? `<span class="verified gold"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.8 14.8 4l3.5-.2 1.1 3.3 3 1.9-1 3.3 1 3.3-3 1.9-1.1 3.3-3.5-.2L12 22.2 9.2 20l-3.5.2-1.1-3.3-3-1.9 1-3.3-1-3.3 3-1.9 1.1-3.3 3.5.2z"/></svg></span>` : ""}</div>
      <div class="profile-handle">${esc(b.site || "")}</div>
      <div class="profile-flags"><span class="row gap-4">${icon("location", 13)} ${esc(b.city)}</span><span style="width:3px;height:3px;border-radius:50%;background:var(--faint)"></span><span class="row gap-4">${icon("briefcase", 13)} ${esc(b.sector)}</span></div>
      <div class="stats-row mt-16" style="grid-template-columns:repeat(3,1fr)">
        <div class="stat"><span class="stat-val">${done.length}</span><span class="stat-lbl">Collaborations</span></div>
        <div class="stat"><span class="stat-val" style="color:var(--gold)">${avg} ★</span><span class="stat-lbl">${reviews.length} avis</span></div>
        <div class="stat"><span class="stat-val">${b.member ? "2024" : "—"}</span><span class="stat-lbl">Membre depuis</span></div>
      </div>
    </div>
    <div class="page">
      <div class="card tight"><div class="h4 mb-8">À propos</div><p class="small muted">${esc(b.name)} · ${esc(b.sector)}. Une entreprise vérifiée qui collabore avec des créateurs de contenu sur KollabHub.</p></div>
      <div class="notice mt-12"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>Entreprise vérifiée — registre de commerce contrôlé par KollabHub.</span></div>
      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Avis</span></div>
      <div class="stack gap-8">
        ${reviews.length ? reviews.map((r) => `<div class="review">
          <div class="rhead"><div class="grow"><b class="small">Collaboration</b><div class="tiny faint">${fmtDate(r.at, { long: true })}</div></div><span style="color:var(--gold);display:inline-flex">${starsRow(r.stars)}</span></div>
          <p class="rtext">${esc(r.text)}</p>
        </div>`).join("") : `<div class="empty"><div class="e-title">Pas encore d'avis</div><div class="e-sub">Les avis apparaissent après collaboration terminée.</div></div>`}
      </div>
    </div>
  </div>`;
}

export function mountBrandProfile() {}
