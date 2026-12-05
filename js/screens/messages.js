// ------------------------------------------------------------
// Messagerie : fils par offre, chat temps réel simulé
// ------------------------------------------------------------
import {
  state, offerById, infById, brandById, threadFor, unreadInThread, mySide,
  sendMessage, markThreadRead,
} from "../store.js";
import { t, tf } from "../i18n.js";
import {
  icon, esc, fmtMoney, relTime, fmtDate, avatarHTML, verifiedHTML,
  statusPill, openSheet, toast,
} from "../ui.js";
import { rerender, nav } from "../nav.js";

let mtab = "all";

function myThreads() {
  const side = mySide();
  if (side === "admin") return [];
  return state.offers
    .filter((o) => (side === "brand" ? o.brandId === "b1" : o.infId === "inf1"))
    .map((o) => {
      const msgs = threadFor(o.id);
      const last = msgs[msgs.length - 1];
      return { o, last, unread: unreadInThread(o.id, side) };
    })
    .sort((a, b) => new Date(b.last?.at || b.o.updatedAt) - new Date(a.last?.at || a.o.updatedAt));
}

function partyOf(o) {
  return state.role === "brand" ? infById(o.infId) : brandById(o.brandId);
}

export function renderMessages() {
  const list = myThreads();
  const shown = mtab === "unread" ? list.filter((x) => x.unread > 0) : list;
  const totalUnread = list.reduce((s, x) => s + x.unread, 0);

  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">${totalUnread ? (totalUnread > 1 ? tf("messages.unreadMany", { n: totalUnread }) : tf("messages.unreadOne", { n: totalUnread })) : "À jour"}</div><h1 class="h1">${t("nav.messages")}</h1></div>
      <div class="topbar-actions">
        <button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}</button>
        <button class="iconbtn" data-root="settings">${icon("settings", 18)}</button>
      </div>
    </header>
    <div class="page">
      <div class="segmented">
        <button class="seg ${mtab === "all" ? "active" : ""}" data-mtab="all" style="flex:1">Tous<span class="seg-n">${list.length}</span></button>
        <button class="seg ${mtab === "unread" ? "active" : ""}" data-mtab="unread" style="flex:1">Non lus${totalUnread ? `<span class="seg-n">${totalUnread}</span>` : ""}</button>
      </div>

      <div class="stack gap-2 mt-12">
        ${shown.length ? shown.map(threadRow).join("") : `<div class="empty"><div class="e-ic">${icon("chat", 26)}</div><div class="e-title">Aucun message</div><div class="e-sub">Un fil de discussion est créé pour chaque offre envoyée ou reçue.</div></div>`}
      </div>

      <div class="notice mt-16"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>Avant le paiement sécurisé, les numéros de téléphone et liens de paiement externes sont automatiquement filtrés.</span></div>
    </div>
  </div>`;
}

function threadRow({ o, last, unread }) {
  const p = partyOf(o);
  const unreadCls = unread ? "unread" : "";
  const preview = last ? (last.sender === "system" ? `${last.text}` : `${last.sender === state.role ? "Vous : " : ""}${last.text}`) : "Nouveau fil";
  return `<button class="thread-row ${unreadCls}" data-nav="chat" data-id="${o.id}">
    <span class="th-av">${avatarHTML(p, "md")}${unread ? '<i class="dot-badge"></i>' : ""}</span>
    <span class="grow" style="min-width:0;text-align:start">
      <span class="th-top"><span class="th-name">${esc(p.name)} ${verifiedHTML(p, 12)}</span><span class="th-time ${unread ? "hot" : ""}">${last ? relTime(last.at) : ""}</span></span>
      <span class="th-offer">${icon("briefcase", 10)} ${esc(o.title)}</span>
      <span class="th-preview">${unread ? `<b>${esc(preview)}</b>` : esc(preview)}</span>
    </span>
    ${unread ? `<span class="unread-count">${unread}</span>` : ""}
  </button>`;
}

export function mountMessages() {
  document.querySelectorAll("[data-mtab]").forEach((b) => b.addEventListener("click", () => {
    mtab = b.dataset.mtab;
    rerender();
  }));
}

// ---------------- Chat ----------------
export function renderChat(params) {
  const o = offerById(params.id);
  if (!o) return `<div class="screen"><div class="empty"><div class="e-title">Conversation introuvable</div></div></div>`;
  const p = partyOf(o);
  const msgs = threadFor(o.id);
  const side = mySide();
  const filtered = !o.payment || !["held", "released"].includes(o.payment.status);
  let lastDay = "";

  return `<div class="screen chat-screen">
    <header class="chat-head">
      <button class="iconbtn plain" data-back>${icon("arrowLeft", 20, "rtl-flip")}</button>
      <button class="chat-who" data-nav="${state.role === "brand" ? "inf" : "brand-profile"}" data-id="${p.id}">
        ${avatarHTML(p, "sm")}
        <span class="grow" style="text-align:start;min-width:0"><span class="chat-name">${esc(p.name)} ${verifiedHTML(p, 12)}</span><span class="chat-sub">${esc(p.handle || p.sector || "")} · en ligne</span></span>
      </button>
      <button class="iconbtn plain" data-chat-more>${icon("more", 19)}</button>
    </header>

    <button class="chat-context" data-nav="offer" data-id="${o.id}">
      <span class="cc-ic">${icon("briefcase", 14)}</span>
      <span class="grow" style="text-align:start;min-width:0"><span class="cc-title">${esc(o.title)}</span><span class="cc-meta">${fmtMoney(o.price)} · ${o.deliverables.map(([ty, n]) => `${n} ${ty}`).join(" + ")}</span></span>
      ${statusPill(o.status)}
      ${icon("chevronRight", 15, "faint")}
    </button>

    ${filtered ? `<div class="filter-note">${icon("lock", 12)} Échange filtré avant paiement sécurisé : numéros et liens externes bloqués.</div>` : o.payment ? `<div class="filter-note ok">${icon("checkCircle", 12)} Paiement sécurisé · coordonnées et pièces jointes débloquées</div>` : ""}

    <div class="chat-scroll" id="chat-scroll">
      ${msgs.map((m, idx) => {
        const day = new Date(m.at).toDateString();
        let sep = "";
        if (day !== lastDay) {
          lastDay = day;
          const diff = Math.round((new Date(new Date(m.at).toDateString()) - new Date(new Date().toDateString())) / 86400000);
          const label = diff === 0 ? "Aujourd'hui" : diff === -1 ? "Hier" : fmtDate(m.at, { weekday: true });
          sep = `<div class="day-sep"><span>${label}</span></div>`;
        }
        if (m.sender === "system") {
          const warn = /Litige|refus|Refus/i.test(m.text);
          const good = /libérés|acceptée|Paiement/i.test(m.text);
          return sep + `<div class="sys-msg ${warn ? "warn" : good ? "good" : ""}">${icon(warn ? "alert" : good ? "checkCircle" : "info", 12)}<span>${esc(m.text)}</span></div>`;
        }
        const mine = m.sender === side;
        const seen = mine && msgs.slice(idx + 1).some((x) => x.sender !== side && x.sender !== "system");
        return sep + `<div class="msg-row ${mine ? "mine" : "theirs"}">
          ${!mine ? avatarHTML(p, "xs") : ""}
          <div class="bubble ${mine ? "b-mine" : "b-theirs"}">
            <p>${esc(m.text)}</p>
            <span class="b-meta">${new Date(m.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}${mine ? ` · ${seen ? "Lu" : "Envoyé"}${seen ? '<span class="tick-read">✓✓</span>' : '<span class="tick">✓</span>'}` : ""}</span>
          </div>
        </div>`;
      }).join("")}
      <div style="height:4px"></div>
    </div>

    <div class="quick-replies">
      ${quickReplies().map((q) => `<button class="qr-chip" data-quick="${esc(q)}">${esc(q)}</button>`).join("")}
    </div>

    <div class="chat-input">
      <button class="ci-btn" data-composer="attach" aria-label="Joindre">${icon("paperclip", 19)}</button>
      <div class="ci-field">
        <input id="chat-input" placeholder="Votre message…" autocomplete="off" maxlength="500">
        <button class="ci-btn" data-composer="emoji" aria-label="Emoji">${icon("smile", 19)}</button>
      </div>
      <button class="send-btn" id="chat-send" aria-label="Envoyer">${icon("send", 17)}</button>
    </div>
  </div>`;
}

function quickReplies() {
  if (state.role === "brand") {
    return ["Parfait, merci !", "Le brief complet est dans l'offre.", "Pouvez-vous livrer avant l'échéance ?"];
  }
  return ["Merci, je regarde le brief 👀", "Je peux livrer avant l'échéance.", "Pouvez-vous préciser un point ?"];
}

function contactViolation(text) {
  const phone = /(?:\+?216[\s.\-]?)?\b\d(?:[\s.\-]?\d){7,}\b/;
  const link = /(wa\.me|whatsapp|paypal|western\s*union|d17|mandat\s*postal|bit\.ly|https?:\/\/)/i;
  return phone.test(text) || link.test(text);
}

export function mountChat(params) {
  const root = document.querySelector(".screen");
  const o = offerById(params.id);
  if (!root || !o) return;
  markThreadRead(o.id);

  const scroller = root.querySelector("#chat-scroll");
  const input = root.querySelector("#chat-input");
  const send = () => {
    const text = input.value.trim();
    if (!text) return;
    const locked = !o.payment || !["held", "released"].includes(o.payment.status);
    if (locked && contactViolation(text)) {
      toast("Numéros et liens externes bloqués avant le paiement sécurisé", "warn");
      return;
    }
    sendMessage(o.id, text);
    input.value = "";
    rerender();
  };
  root.querySelector("#chat-send")?.addEventListener("click", send);
  input?.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); send(); } });

  root.querySelectorAll("[data-quick]").forEach((b) => b.addEventListener("click", () => {
    sendMessage(o.id, b.dataset.quick);
    rerender();
  }));

  root.querySelectorAll("[data-composer]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.composer === "attach") toast("Pièce jointe simulée — disponible après paiement", "info");
    else toast("Sélecteur d'emoji (démo)", "info");
  }));

  root.querySelector("[data-chat-more]")?.addEventListener("click", () => {
    openSheet({
      title: "Conversation",
      body: `<div class="stack gap-8">
        <button class="listrow" data-cm="offer"><span class="lr-icon">${icon("briefcase", 17)}</span><span class="grow h4">Voir l'offre liée</span></button>
        <button class="listrow" data-cm="mute"><span class="lr-icon">${icon("bell", 17)}</span><span class="grow h4">Mettre en sourdine</span></button>
        <button class="listrow" data-cm="report"><span class="lr-icon" style="color:var(--warn)">${icon("flag", 17)}</span><span class="grow h4">Signaler la conversation</span></button>
        <button class="listrow" data-cm="block"><span class="lr-icon" style="color:var(--danger)">${icon("ban", 17)}</span><span class="grow h4">Bloquer</span></button>
      </div>`,
      onMount: (close, s) => {
        s.querySelectorAll("[data-cm]").forEach((b) => b.addEventListener("click", () => {
          close();
          if (b.dataset.cm === "offer") nav("offer", { id: o.id });
          else toast(b.dataset.cm === "mute" ? "Conversation en sourdine" : b.dataset.cm === "report" ? "Conversation signalée" : "Utilisateur bloqué (démo)", "info");
        }));
      },
    });
  });

  requestAnimationFrame(() => {
    if (scroller) scroller.scrollTop = scroller.scrollHeight;
  });
}
