// ------------------------------------------------------------
// Feuilles et modales d'action
// ------------------------------------------------------------
import {
  state, offerById, infById, brandById, mySide, myInfId, myBrandId,
  counterOffer, refuseOffer, submitDelivery, requestChanges, openDispute,
  addReview, replyReview, updateInfluencer, updateBrandProfile, withdraw,
  markNotifsRead, save, totalFollowers, netAmount, feeAmount,
  setCommission, setLang, chooseRole,
} from "./store.js";
import { t, tf, applyLocale } from "./i18n.js";
import {
  icon, esc, openSheet, openModal, confirmDialog, toast, fmtMoney, fmtDate,
  fmtFollowers, avatarHTML, verifiedHTML, starsHTML, statusPill, dayDiff,
  fmtDayLabel, relTime, statusLabel,
} from "./ui.js";
import { rerender, go, nav, homeFor } from "./nav.js";

const dateInput = (iso) => {
  const d = iso ? new Date(iso) : new Date(Date.now() + 10 * 86400000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const isoNoon = (value) => {
  const d = new Date(value + "T12:00:00");
  return isNaN(d) ? new Date().toISOString() : d.toISOString();
};
export const partyOf = (offer, role = mySide()) => {
  if (!offer) return null;
  return role === "influencer" ? brandById(offer.brandId) : infById(offer.infId);
};

// ---------------- Langue / rôle ----------------
export function langSheet() {
  const langs = [["fr", "Français", "FR"], ["en", "English", "EN"], ["ar", "العربية", "AR"]];
  openSheet({
    title: t("common.language"),
    body: `<div class="stack gap-8">${langs.map(([code, label, short]) => `
      <button class="listrow" data-lang="${code}" style="border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--surface)">
        <span class="lr-icon" style="font-size:11px;font-weight:800;color:var(--muted)">${short}</span>
        <span class="grow h4">${label}</span>
        ${state.lang === code ? `<span style="color:var(--accent)">${icon("check", 18)}</span>` : ""}
      </button>`).join("")}</div>
      <p class="tiny faint mt-12">L'interface est entièrement traduite en français, anglais et arabe. Les contenus éditoriaux (noms, briefs, avis, notifications) restent en français.</p>`,
    onMount: (close, root) => {
      root.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => {
        setLang(b.dataset.lang);
        applyLocale();
        close(); rerender();
        toast(b.dataset.lang === "ar" ? "تم تغيير اللغة" : "Langue mise à jour", "info");
      }));
    },
  });
}

export function roleSheet() {
  const roles = [
    ["brand", "Marque", "Trouver des créateurs, lancer des campagnes", "briefcase"],
    ["influencer", "Influenceur", "Gérer mes offres, mon calendrier et mes revenus", "sparkles"],
    ["admin", "Administrateur", "Valider les comptes, arbitrer les litiges", "shieldCheck"],
  ];
  openSheet({
    title: "Changer de rôle (démo)",
    body: `<div class="notice mb-12"><span class="notice-ic">${icon("info", 16)}</span><span>Le prototype conserve les mêmes données pour les trois rôles : suivez un dossier de bout en bout.</span></div>
      <div class="stack gap-8">${roles.map(([r, label, desc, ic]) => `
      <button class="role-card" data-role="${r}">
        <span class="rc-ic ${r}">${icon(ic, 21)}</span>
        <span class="grow"><span class="rc-title" style="display:flex;align-items:center;gap:6px">${label} ${state.role === r ? '<span class="tag" style="color:var(--accent);background:rgba(255,61,110,.1)">actuel</span>' : ""}</span><span class="rc-sub" style="display:block">${desc}</span></span>
        <span class="rc-arrow">${icon("chevronRight", 16)}</span>
      </button>`).join("")}</div>`,
    onMount: (close, root) => {
      root.querySelectorAll("[data-role]").forEach((b) => b.addEventListener("click", () => {
        chooseRole(b.dataset.role);
        close();
        go(homeFor(b.dataset.role));
        const label = b.dataset.role === "brand" ? "marque" : b.dataset.role === "influencer" ? "influenceur" : "administrateur";
        toast("Connecté comme " + label, "info");
      }));
    },
  });
}

// ---------------- Notifications ----------------
const NOTIF_ICON = { offer: "gift", message: "chat", deadline: "clock", payment: "wallet", deliverable: "video", review: "starFill", verification: "shieldCheck", dispute: "alert" };

export function notificationsSheet() {
  const list = state.notifications.filter((n) => n.role === state.role);
  const unread = list.filter((n) => !n.read).length;
  openSheet({
    title: t("common.notifications"),
    body: list.length ? `<div class="stack">${list.map((n) => `
      <button class="notif-item ${n.read ? "" : "new"}" data-notif="${n.id}">
        <span class="ni-ic">${icon(NOTIF_ICON[n.kind] || "bell", 18)}</span>
        <span class="grow">
          <span class="ni-title" style="display:block">${esc(n.title)}</span>
          <span class="ni-body" style="display:block">${esc(n.body)}</span>
          <span class="ni-time" style="display:block">${relTime(n.at)}</span>
        </span>
        ${n.read ? "" : '<span class="badge-dot" style="margin-top:6px"></span>'}
      </button>`).join("")}</div>`
      : `<div class="empty"><div class="e-ic">${icon("bell", 26)}</div><div class="e-title">Aucune notification</div><div class="e-sub">Vous êtes à jour.</div></div>`,
    foot: `<div class="row gap-8"><button class="btn ghost grow" data-close>Fermer</button><button class="btn soft grow" id="notif-all" ${unread ? "" : "disabled"}>Tout marquer lu</button></div>`,
    onMount: (close, root) => {
      root.querySelector("#notif-all")?.addEventListener("click", () => { markNotifsRead(); close(); rerender(); });
      root.querySelectorAll("[data-notif]").forEach((b) => b.addEventListener("click", () => {
        const n = state.notifications.find((x) => x.id === b.dataset.notif);
        if (n) { n.read = true; save(); }
        close();
        const kind = n?.kind;
        if (state.role === "admin") return go(kind === "dispute" ? "disputes" : kind === "verification" ? "verifications" : "dashboard");
        if (kind === "message") return go("messages");
        if (kind === "payment" && state.role === "influencer") return go("wallet");
        if (kind === "review" && state.role === "influencer") return nav("inf", { id: myInfId() });
        go("offers");
      }));
    },
  });
}

// ---------------- Comparaison ----------------
export function compareSheet() {
  const list = state.compare.map(infById).filter(Boolean);
  if (!list.length) { toast("Ajoutez des profils à comparer", "info"); return; }
  const row = (label, fn) => `<tr><td>${label}</td>${list.map(fn).join("")}</tr>`;
  openSheet({
    title: list.length > 1 ? tf("common.compareMany", { n: list.length }) : tf("common.compareOne", { n: list.length }),
    body: `<div style="overflow-x:auto"><table class="compare-table">
      <tr><th></th>${list.map((i) => `<th><div style="display:flex;flex-direction:column;align-items:center;gap:5px">${avatarHTML(i, "sm")}<span>${esc(i.name.split(" ")[0])}</span></div></th>`).join("")}</tr>
      ${row("Catégorie", (i) => `<td>${esc(i.catLabel)}</td>`)}
      ${row("Ville", (i) => `<td>${esc(i.city)}</td>`)}
      ${row("Followers", (i) => `<td><b>${fmtFollowers(totalFollowers(i))}</b></td>`)}
      ${row("Engagement", (i) => `<td>${i.engagement} %</td>`)}
      ${row("Note", (i) => `<td style="color:var(--gold)">${i.rating.toFixed(1)} ★</td>`)}
      ${row("Prix dès", (i) => `<td><b>${fmtMoney(i.priceFrom)}</b></td>`)}
      ${row("Vérifié", (i) => `<td>${i.verified ? '<span style="color:#60A5FA">' + icon("badge", 16) + "</span>" : "—"}</td>`)}
      ${row("Dispo", (i) => `<td>${i.busyDays.length ? '<span class="pill amber">' + i.busyDays.length + " jours occupés</span>" : '<span class="pill green">Libre</span>'}</td>`)}
      <tr><td></td>${list.map((i) => `<td><button class="btn xs soft" data-open-inf="${i.id}">Voir</button></td>`).join("")}</tr>
    </table></div>
    <p class="tiny faint mt-12">Les tarifs affichés sont les prix de départ. La négociation se fait dans l'offre.</p>`,
    onMount: (close, root) => {
      root.querySelectorAll("[data-open-inf]").forEach((b) => b.addEventListener("click", () => { close(); nav("inf", { id: b.dataset.openInf }); }));
    },
  });
}

// ---------------- Factures ----------------
export function invoicesSheet() {
  const mine = state.role === "influencer"
    ? state.invoices.filter((inv) => offerById(inv.offerId)?.infId === myInfId())
    : state.invoices.filter((inv) => offerById(inv.offerId)?.brandId === myBrandId());
  openSheet({
    title: "Factures",
    body: mine.length ? `<div class="stack">${mine.map((inv) => `
      <button class="listrow" data-inv="${inv.id}">
        <span class="lr-icon accent">${icon("receipt", 18)}</span>
        <span class="grow">
          <span class="h4" style="display:block">${inv.id}</span>
          <span class="tiny faint" style="display:block;margin-top:2px">${fmtDate(inv.at, { long: true })} · ${esc(offerById(inv.offerId)?.title || "Collaboration")}</span>
        </span>
        <span style="text-align:end">
          <b class="mono" style="font-size:13px;display:block">${fmtMoney(state.role === "influencer" ? inv.net : inv.amount)}</b>
          <span class="pill green" style="margin-top:4px">${inv.status}</span>
        </span>
      </button>`).join("")}</div>`
      : `<div class="empty"><div class="e-ic">${icon("receipt", 26)}</div><div class="e-title">Aucune facture</div><div class="e-sub">Les factures apparaissent après la validation d'une collaboration.</div></div>`,
    onMount: (close, root) => {
      root.querySelectorAll("[data-inv]").forEach((b) => b.addEventListener("click", () => { close(); invoiceModal(b.dataset.inv); }));
    },
  });
}

export function invoiceModal(invoiceId) {
  const inv = state.invoices.find((x) => x.id === invoiceId);
  if (!inv) return;
  const offer = offerById(inv.offerId) || { title: "Collaboration", brandId: myBrandId(), infId: myInfId() };
  const brand = brandById(offer.brandId);
  const inf = infById(offer.infId);
  const html = `<h3>KollabHub</h3><p style="margin-top:2px;color:#666;font-size:10px">Facture · marketplace marques & influenceurs</p>
    <div style="height:14px"></div>
    <div class="inv-row"><span>Facture</span><b>${inv.id}</b></div>
    <div class="inv-row"><span>Date</span><b>${fmtDate(inv.at, { long: true })}</b></div>
    <div class="inv-row"><span>Marque</span><b>${esc(brand.name)}</b></div>
    <div class="inv-row"><span>Influenceur</span><b>${esc(inf.name)}</b></div>
    <div class="inv-row"><span>Prestation</span><b>${esc(offer.title)}</b></div>
    <div class="inv-row"><span>Montant brut</span><b>${fmtMoney(inv.amount)}</b></div>
    <div class="inv-row"><span>Commission (${Math.round(state.admin.commission * 100)} %)</span><b>−${fmtMoney(inv.fee)}</b></div>
    <div class="inv-total"><span>Net influenceur</span><span>${fmtMoney(inv.net)}</span></div>
    <p style="margin-top:14px;font-size:9px;color:#777;line-height:1.5">Paiement sécurisé par séquestre KollabHub. Document de démonstration — sans valeur fiscale.</p>`;
  openModal({
    title: "Facture",
    body: `<div class="invoice">${html}</div>`,
    foot: `<button class="btn ghost grow" data-close>Fermer</button><button class="btn grow" id="print-inv">${icon("download", 16)} Télécharger PDF</button>`,
    onMount: (close, root) => {
      root.querySelector("#print-inv").addEventListener("click", () => {
        const w = window.open("", "_blank", "width=480,height=680");
        if (!w) return toast("Autorisez les pop-ups pour imprimer", "warn");
        w.document.write(`<html><head><title>${inv.id}</title><style>body{font-family:Inter,Arial,sans-serif;color:#14161D;padding:28px;max-width:420px;margin:0 auto} .inv-row{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #eee;font-size:12px} .inv-total{display:flex;justify-content:space-between;padding-top:12px;font-weight:800;font-size:15px} h3{font-size:20px;margin:0 0 2px}</style></head><body>${html}</body></html>`);
        w.document.close(); w.focus(); setTimeout(() => w.print(), 250);
      });
    },
  });
}

// ---------------- Négociation ----------------
export function counterSheet(offerId) {
  const o = offerById(offerId);
  if (!o) return;
  const side = mySide();
  const fromOther = o.negotiation && o.negotiation.by !== side;
  openSheet({
    title: fromOther ? "Répondre à la contre-offre" : "Contre-proposer",
    body: `
      <div class="card tight mb-16" style="background:var(--surface-2)">
        <div class="row between"><span class="small muted">Offre initiale</span><b class="mono">${fmtMoney(o.price)}</b></div>
        <div class="row between mt-6"><span class="small muted">Échéance actuelle</span><b style="font-size:12px">${fmtDate(o.deadline, { time: true })}</b></div>
      </div>
      <div class="stack gap-14">
        <div class="field"><label>Nouveau prix (TND)</label><input id="ct-price" class="input" type="number" min="1" step="10" value="${o.negotiation?.price || o.price}"></div>
        <div class="field"><label>Nouvelle échéance</label><input id="ct-deadline" class="input" type="date" value="${dateInput(o.negotiation?.deadline || o.deadline)}" min="${dateInput(new Date())}"></div>
        <div class="field"><label>Message pour la ${side === "influencer" ? "marque" : "créateur"}</label><textarea id="ct-note" class="textarea" placeholder="Expliquez votre proposition (livrables inclus, disponibilité…)">${esc(o.negotiation?.note || "")}</textarea></div>
        <div class="notice"><span class="notice-ic">${icon("info", 16)}</span><span>Le montant net estimé pour l'influenceur sera de <b>${fmtMoney(netAmount(o.negotiation?.price || o.price))}</b> après commission.</span></div>
      </div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="ct-send">${icon("send", 16)} Envoyer la proposition</button>`,
    onMount: (close, root) => {
      root.querySelector("#ct-send").addEventListener("click", () => {
        const price = Number(root.querySelector("#ct-price").value);
        const dl = root.querySelector("#ct-deadline").value;
        if (!price || price < 10) return toast("Indiquez un prix valide", "warn");
        counterOffer(offerId, { price, deadline: isoNoon(dl), note: root.querySelector("#ct-note").value.trim() }, side);
        close(); rerender(); toast("Contre-proposition envoyée", "success");
      });
    },
  });
}

export function refuseSheet(offerId) {
  openSheet({
    title: "Refuser l'offre",
    body: `<div class="stack gap-14">
      <p class="body">Expliquez brièvement votre refus — cela aide la marque à améliorer sa prochaine proposition.</p>
      <div class="field"><label>Motif (optionnel)</label><textarea id="rf-reason" class="textarea" placeholder="Budget trop bas, échéance incompatible, hors de mon domaine…"></textarea></div>
      <div class="notice warn"><span class="notice-ic">${icon("alert", 16)}</span><span>Le refus est définitif. Si vous souhaitez ouvrir la discussion, utilisez plutôt « Contre-proposer ».</span></div>
    </div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn danger grow" id="rf-ok">Refuser l'offre</button>`,
    onMount: (close, root) => {
      root.querySelector("#rf-ok").addEventListener("click", () => {
        refuseOffer(offerId, mySide(), root.querySelector("#rf-reason").value.trim());
        close(); rerender(); toast("Offre refusée", "info");
      });
    },
  });
}

// ---------------- Livrables ----------------
export function deliverySheet(offerId) {
  const o = offerById(offerId);
  if (!o) return;
  openSheet({
    title: "Déposer le livrable",
    body: `<div class="card tight mb-16">
        <div class="row gap-8"><span class="lr-icon accent" style="width:34px;height:34px">${icon("calendarCheck", 17)}</span><div><div class="h4">${esc(o.title)}</div><div class="tiny faint"><span>Échéance</span> ${fmtDate(o.deadline, { time: true })}</div></div></div>
      </div>
      <div class="stack gap-14">
        <div class="field"><label>Lien du livrable</label><input id="dv-link" class="input" placeholder="https://drive.google.com/…" value="${esc(o.deliverable?.link || "")}"></div>
        <div class="field"><label>Note pour la marque</label><textarea id="dv-note" class="textarea" placeholder="Version finale, formats inclus, précisions…">${esc(o.deliverable?.note || "")}</textarea></div>
        <label class="upload"><input type="file" id="dv-file" class="hidden"><span style="color:var(--accent)">${icon("upload", 20)}</span><span id="dv-file-label">Ajouter un fichier (mock) — MP4, ZIP, PDF</span></label>
        <button class="btn ghost sm" id="dv-demo">Utiliser un lien de démonstration</button>
        <div class="notice"><span class="notice-ic">${icon("lock", 16)}</span><span><span>La marque reçoit le livrable et valide sous</span> ${state.prefs.autoRelease} <span>jours. Sans réponse, les fonds sont libérés automatiquement.</span></span></div>
      </div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="dv-ok">${icon("send", 16)} Remettre le travail</button>`,
    onMount: (close, root) => {
      root.querySelector("#dv-demo").addEventListener("click", () => {
        root.querySelector("#dv-link").value = "https://drive.google.com/influencematch/livrable-demo";
        toast("Lien de démonstration inséré", "info");
      });
      root.querySelector("#dv-file").addEventListener("change", (e) => {
        const f = e.target.files?.[0];
        root.querySelector("#dv-file-label").textContent = f ? f.name : "Ajouter un fichier (mock) — MP4, ZIP, PDF";
      });
      root.querySelector("#dv-ok").addEventListener("click", () => {
        const link = root.querySelector("#dv-link").value.trim();
        if (!/^https?:\/\//i.test(link)) return toast("Ajoutez un lien valide", "warn");
        submitDelivery(offerId, { link, note: root.querySelector("#dv-note").value.trim() });
        close(); rerender(); toast("Livrable remis — la marque doit le valider", "success");
      });
    },
  });
}

export function changesSheet(offerId) {
  openSheet({
    title: "Demander une modification",
    body: `<p class="body mb-16">Précisez clairement ce qui doit être repris. L'influenceur repasse en « En cours ».</p>
      <div class="field"><label>Commentaire pour l'influenceur</label><textarea id="ch-note" class="textarea" placeholder="Ex. : le logo n'apparaît pas avant 0:05, merci de raccourcir l'intro…"></textarea></div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="ch-ok">Envoyer la demande</button>`,
    onMount: (close, root) => {
      root.querySelector("#ch-ok").addEventListener("click", () => {
        const v = root.querySelector("#ch-note").value.trim();
        if (!v) return toast("Écrivez un commentaire", "warn");
        requestChanges(offerId, v);
        close(); rerender(); toast("Demande de modification envoyée", "info");
      });
    },
  });
}

// ---------------- Litige ----------------
export function disputeSheet(offerId) {
  openSheet({
    title: "Ouvrir un litige",
    body: `<div class="notice danger mb-16"><span class="notice-ic">${icon("alert", 16)}</span><span>Les fonds restent bloqués en séquestre. Un administrateur KollabHub examine le dossier et tranche sous 48 h.</span></div>
      <div class="field"><label>Motif du litige</label><textarea id="ds-reason" class="textarea" placeholder="Décrivez le problème (livrable non conforme, retard, contenu manquant…)"></textarea></div>
      <div class="mt-16"><label class="upload"><input type="file" class="hidden"><span style="color:var(--accent)">${icon("paperclip", 18)}</span><span>Joindre une preuve (mock)</span></label></div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn danger grow" id="ds-ok">Ouvrir le litige</button>`,
    onMount: (close, root) => {
      root.querySelector("#ds-ok").addEventListener("click", async () => {
        const reason = root.querySelector("#ds-reason").value.trim();
        if (!reason) return toast("Décrivez le motif", "warn");
        const ok = await confirmDialog({ title: "Confirmer le litige", body: "Les fonds resteront bloqués jusqu'à la décision de l'administrateur.", confirmLabel: "Ouvrir le litige", danger: true });
        if (!ok) return;
        openDispute(offerId, reason, mySide());
        close(); rerender(); toast("Litige ouvert — l'administration est notifiée", "warn");
      });
    },
  });
}

// ---------------- Avis ----------------
export function reviewSheet(offerId) {
  const o = offerById(offerId);
  if (!o) return;
  const inf = infById(o.infId);
  openSheet({
    title: "Laisser un avis",
    body: `<div class="row gap-12 mb-16">${avatarHTML(inf, "md")}<div><div class="h3">${esc(inf.name)}</div><div class="tiny faint">${esc(o.title)}</div></div></div>
      <p class="small muted mb-16">Seuls les clients ayant terminé une collaboration peuvent noter. Votre avis sera public et l'influenceur pourra y répondre.</p>
      <div class="star-pick mb-16" id="rev-stars">${[1, 2, 3, 4, 5].map((i) => `<button data-star="${i}" class="on">${icon("starFill", 32)}</button>`).join("")}</div>
      <div class="field"><label>Votre expérience</label><textarea id="rev-text" class="textarea" placeholder="Qualité du contenu, respect du brief, délais, communication…"></textarea></div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="rev-ok">Publier l'avis</button>`,
    onMount: (close, root) => {
      let stars = 5;
      const btns = [...root.querySelectorAll("[data-star]")];
      const paint = () => btns.forEach((b, i) => b.classList.toggle("on", i < stars));
      btns.forEach((b) => b.addEventListener("click", () => { stars = Number(b.dataset.star); paint(); }));
      root.querySelector("#rev-ok").addEventListener("click", () => {
        const text = root.querySelector("#rev-text").value.trim();
        if (text.length < 5) return toast("Écrivez quelques mots", "warn");
        addReview(offerId, stars, text);
        close(); rerender(); toast("Merci, votre avis est publié", "success");
      });
    },
  });
}

export function replyReviewSheet(reviewId) {
  openSheet({
    title: "Répondre à l'avis",
    body: `<div class="field"><label>Votre réponse publique</label><textarea id="rp-text" class="textarea" placeholder="Merci pour ce retour…"></textarea></div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="rp-ok">Publier la réponse</button>`,
    onMount: (close, root) => {
      root.querySelector("#rp-ok").addEventListener("click", () => {
        const v = root.querySelector("#rp-text").value.trim();
        if (!v) return toast("Écrivez une réponse", "warn");
        replyReview(reviewId, v);
        close(); rerender(); toast("Réponse publiée", "success");
      });
    },
  });
}

// ---------------- Profil ----------------
export function editProfileSheet() {
  const inf = infById(myInfId());
  openSheet({
    title: "Modifier mon profil",
    body: `<div class="stack gap-14">
      <div class="field"><label>Bio</label><textarea id="ep-bio" class="textarea">${esc(inf.bio)}</textarea></div>
      <div class="grid2">
        <div class="field"><label>Ville</label><input id="ep-city" class="input" value="${esc(inf.city)}"></div>
        <div class="field"><label>Prix de départ (TND)</label><input id="ep-from" class="input" type="number" value="${inf.priceFrom}"></div>
      </div>
      <div class="field"><label>Langues (séparées par une virgule)</label><input id="ep-langs" class="input" value="${esc(inf.langs.join(", "))}"></div>
      <div class="divider"></div>
      <div class="h4">Mes tarifs</div>
      ${inf.rates.map(([type, price], i) => `<div class="row between gap-10"><span class="small muted grow">${esc(type)}</span><input class="input sm mono" style="width:110px;text-align:end" type="number" data-rate="${i}" value="${price}"></div>`).join("")}
    </div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="ep-ok">Enregistrer</button>`,
    onMount: (close, root) => {
      root.querySelector("#ep-ok").addEventListener("click", () => {
        const rates = inf.rates.map(([type], i) => [type, Number(root.querySelector(`[data-rate="${i}"]`).value) || inf.rates[i][1]]);
        updateInfluencer(myInfId(), {
          bio: root.querySelector("#ep-bio").value.trim(),
          city: root.querySelector("#ep-city").value.trim(),
          priceFrom: Number(root.querySelector("#ep-from").value) || inf.priceFrom,
          langs: root.querySelector("#ep-langs").value.split(",").map((s) => s.trim()).filter(Boolean),
          rates,
        });
        close(); rerender(); toast("Profil mis à jour", "success");
      });
    },
  });
}

export function editBrandSheet() {
  const b = state.brandProfile;
  openSheet({
    title: "Profil de l'entreprise",
    body: `<div class="stack gap-14">
      <div class="field"><label>Nom de la marque</label><input id="eb-name" class="input" value="${esc(b.name)}"></div>
      <div class="field"><label>Secteur</label><input id="eb-sector" class="input" value="${esc(b.sector)}"></div>
      <div class="grid2">
        <div class="field"><label>Ville</label><input id="eb-city" class="input" value="${esc(b.city)}"></div>
        <div class="field"><label>Site web</label><input id="eb-site" class="input" value="${esc(b.site)}"></div>
      </div>
      <label class="upload"><input type="file" class="hidden"><span style="color:var(--accent)">${icon("image", 18)}</span><span>Remplacer le logo (mock)</span></label>
    </div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="eb-ok">Enregistrer</button>`,
    onMount: (close, root) => {
      root.querySelector("#eb-ok").addEventListener("click", () => {
        updateBrandProfile({
          name: root.querySelector("#eb-name").value.trim() || b.name,
          sector: root.querySelector("#eb-sector").value.trim(),
          city: root.querySelector("#eb-city").value.trim(),
          site: root.querySelector("#eb-site").value.trim(),
        });
        close(); rerender(); toast("Profil entreprise mis à jour", "success");
      });
    },
  });
}

// ---------------- Retrait ----------------
export function withdrawSheet() {
  const w = state.wallet;
  openSheet({
    title: "Retirer mes gains",
    body: `<div class="money-box mb-16">
        <div class="mb-cell"><span>Disponible</span><b>${fmtMoney(w.available)}</b></div>
        <div class="mb-cell"><span>Minimum</span><b>${fmtMoney(w.minWithdraw)}</b></div>
      </div>
      <div class="stack gap-14">
        <div class="field"><label>Montant à retirer (TND)</label><input id="wd-amount" class="input" type="number" min="${w.minWithdraw}" max="${w.available}" step="10" value="${Math.floor(w.available)}"></div>
        <div class="field"><label>Méthode</label><div class="select-wrap"><select id="wd-method" class="select"><option>e-Dinar (La Poste)</option><option>Virement bancaire</option><option>Mandat La Poste</option></select></div></div>
        <div class="notice"><span class="notice-ic">${icon("clock", 16)}</span><span>Traitement sous 48 h ouvrées. Aucun frais de retrait sur les trois premières demandes du mois.</span></div>
      </div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="wd-ok">Confirmer le retrait</button>`,
    onMount: (close, root) => {
      root.querySelector("#wd-ok").addEventListener("click", () => {
        const amount = Number(root.querySelector("#wd-amount").value);
        const method = root.querySelector("#wd-method").value;
        if (!withdraw(amount, method)) return toast(`Montant entre ${fmtMoney(w.minWithdraw)} et ${fmtMoney(w.available)}`, "warn");
        close(); rerender(); toast("Demande de retrait enregistrée", "success");
      });
    },
  });
}

// ---------------- Commission admin ----------------
export function commissionSheet() {
  openSheet({
    title: "Commission de la plateforme",
    body: `<p class="body mb-16">La commission est prélevée sur chaque paiement validé. Elle s'applique aux nouvelles offres payées.</p>
      <div class="center mb-16"><div class="amount-big" id="cm-val">${Math.round(state.admin.commission * 100)}<small>%</small></div></div>
      <input id="cm-range" type="range" class="range" min="5" max="25" step="1" value="${Math.round(state.admin.commission * 100)}">
      <div class="row between mt-8 tiny faint"><span>5 %</span><span>25 %</span></div>
      <div class="notice mt-16"><span class="notice-ic">${icon("info", 16)}</span><span>Recommandation : 10 à 15 % pour rester compétitif face aux agences.</span></div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="cm-ok">Enregistrer</button>`,
    onMount: (close, root) => {
      const range = root.querySelector("#cm-range");
      range.addEventListener("input", () => { root.querySelector("#cm-val").innerHTML = `${range.value}<small>%</small>`; });
      root.querySelector("#cm-ok").addEventListener("click", () => {
        setCommission(Number(range.value) / 100);
        close(); rerender(); toast("Commission mise à jour", "success");
      });
    },
  });
}
