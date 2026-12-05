// ------------------------------------------------------------
// Back-office administrateur
// ------------------------------------------------------------
import {
  state, infById, brandById, offerById,
  processVerification, processModeration, resolveDispute,
} from "../store.js";
import { t, tf } from "../i18n.js";
import { icon, esc, fmtMoney, fmtDate, relTime, avatarHTML, verifiedHTML, openSheet, confirmDialog, toast } from "../ui.js";
import { rerender } from "../nav.js";

let vtab = "pending";

const MONTH_LABELS = {
  fr: ["Juil", "Août", "Sept", "Oct", "Nov", "Déc"],
  en: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  ar: ["جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
};
const monthKey = () => (MONTH_LABELS[state.lang] ? state.lang : "fr");

function chart(rows) {
  const max = Math.max(...rows.map((r) => r[1]), 1);
  return `<div class="bar-chart">
    ${rows.map(([label, val]) => `<div class="bc-col">
      <div class="bc-track"><i class="bc-bar accent" style="height:${Math.max(6, Math.round((val / max) * 100))}%" title="${val}"></i></div>
      <span class="bc-label">${label}</span>
    </div>`).join("")}
  </div>`;
}

// ---------------- Pilotage ----------------
export function renderAdminDashboard() {
  const st = state.admin.stats;
  const pendVerif = state.admin.verifQueue.filter((v) => v.status === "pending");
  const openDisputes = state.offers.filter((o) => o.status === "dispute" && o.dispute?.status === "open");
  const openMod = state.admin.moderation.filter((m) => m.status === "open");
  const gmvVals = [128, 142, 151, 168, 176, 184];
  const gmv = MONTH_LABELS[monthKey()].map((l, i) => [l, gmvVals[i]]);

  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">Back-office KollabHub</div><h1 class="h1">Pilotage</h1></div>
      <div class="topbar-actions">
        <button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}</button>
        <button class="iconbtn" data-root="profile">${icon("user", 18)}</button>
      </div>
    </header>
    <div class="page">
      <div class="dash-hero admin">
        <div class="eyebrow">GMV décembre</div>
        <div class="dh-num">${(st.gmv / 1000).toFixed(1)}k <span class="dh-of">TND</span></div>
        <div class="row gap-16 mt-6"><span class="wh-sub">${icon("percent", 11)} ${fmtMoney(st.commissionRevenue)} <span>de commissions</span></span></div>
        <div class="dh-stats">
          <div><b>${st.activeOffers}</b><span>Offres actives</span></div>
          <div><b>${openDisputes.length}</b><span>Litiges</span></div>
          <div><b>${pendVerif.length}</b><span>Vérifs</span></div>
        </div>
      </div>

      <div class="metric-tiles mt-12">
        <div class="metric-tile"><div class="mt-ic pink">${icon("users", 16)}</div><div class="mt-val">${st.users.toLocaleString("fr-FR")}</div><div class="mt-lbl">Utilisateurs</div></div>
        <div class="metric-tile"><div class="mt-ic violet">${icon("sparkles", 16)}</div><div class="mt-val">${st.influencers}</div><div class="mt-lbl">Influenceurs</div></div>
        <div class="metric-tile"><div class="mt-ic blue">${icon("briefcase", 16)}</div><div class="mt-val">${st.brands}</div><div class="mt-lbl">Marques</div></div>
        <div class="metric-tile"><div class="mt-ic green">${icon("percent", 16)}</div><div class="mt-val">${Math.round(state.admin.commission * 100)}%</div><div class="mt-lbl">Commission</div></div>
      </div>

      <div class="card tight mt-12">
        <div class="row between mb-10"><div class="h4">${icon("trend", 15)} GMV par mois</div><span class="pill gray">k TND</span></div>
        ${chart(gmv)}
      </div>

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">À traiter</span></div>
      <div class="stack gap-8">
        <button class="admin-tile" data-root="verifications">
          <span class="at-ic pink">${icon("shieldCheck", 19)}</span>
          <span class="grow" style="text-align:start"><b>Vérifications de profils</b><small>${pendVerif.length > 1 ? tf("admin.filesBadgeMany", { n: pendVerif.length }) : tf("admin.filesBadgeOne", { n: pendVerif.length })}</small></span>
          <span class="at-badge">${pendVerif.length}</span>
        </button>
        <button class="admin-tile" data-root="disputes">
          <span class="at-ic red">${icon("alert", 19)}</span>
          <span class="grow" style="text-align:start"><b>Litiges & séquestre</b><small>${openDisputes.length > 1 ? tf("admin.disputeMany", { n: openDisputes.length }) : tf("admin.disputeOne", { n: openDisputes.length })}</small></span>
          <span class="at-badge red">${openDisputes.length}</span>
        </button>
        <div class="admin-tile static">
          <span class="at-ic amber">${icon("flag", 19)}</span>
          <span class="grow" style="text-align:start"><b>Modération</b><small>${openMod.length > 1 ? tf("admin.reportMany", { n: openMod.length }) : tf("admin.reportOne", { n: openMod.length })}</small></span>
          <span class="at-badge amber">${openMod.length}</span>
        </div>
      </div>

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Modération en attente</span></div>
      <div class="card tight" style="padding:4px 16px">
        ${openMod.length ? openMod.map((m) => `<div class="listrow">
          <span class="lr-icon" style="color:var(--warn)">${icon("flag", 15)}</span>
          <span class="grow"><span class="h4" style="display:block;font-size:12.5px">${esc(m.type)} — ${esc(m.name)}</span><span class="tiny faint">${esc(m.reason)}</span></span>
          <span class="row gap-6">
            <button class="iconbtn xs plain" data-mod="ignored" data-id="${m.id}" title="Ignorer" style="color:var(--muted)">${icon("check", 14)}</button>
            <button class="iconbtn xs plain" data-mod="removed" data-id="${m.id}" title="Retirer" style="color:var(--danger)">${icon("trash", 14)}</button>
          </span>
        </div>`).join("") : `<div class="tiny faint" style="padding:14px 0">Aucun signalement en attente.</div>`}
      </div>

      <div class="card tight mt-12">
        <div class="h4 mb-8">${icon("bolt", 15)} Santé de la plateforme</div>
        <div class="kv"><span>Disponibilité (30 j)</span><b style="color:var(--ok)">99,95 %</b></div>
        <div class="kv"><span>Temps de réponse moyen</span><b>1,4 s</b></div>
        <div class="kv"><span>Paiements en séquestre</span><b>${fmtMoney(state.offers.filter((o) => o.payment?.status === "held").reduce((n, o) => n + o.payment.amount, 0))}</b></div>
        <div class="kv"><span>Dernière sauvegarde</span><b><span>Aujourd'hui</span> · 04:00</b></div>
      </div>

      <button class="btn ghost block mt-12" data-sheet="commission">${icon("percent", 15)} ${tf("admin.adjustCommission", { n: Math.round(state.admin.commission * 100) })}</button>
    </div>
  </div>`;
}

// ---------------- Vérifications ----------------
export function renderVerifications() {
  const all = state.admin.verifQueue;
  const list = vtab === "pending" ? all.filter((v) => v.status === "pending") : all.filter((v) => v.status !== "pending");

  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">Back-office</div><h1 class="h1">Vérifications</h1></div>
      <div class="topbar-actions"><button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}</button></div>
    </header>
    <div class="page">
      <div class="segmented">
        <button class="seg ${vtab === "pending" ? "active" : ""}" data-vtab="pending" style="flex:1">En attente<span class="seg-n">${all.filter((v) => v.status === "pending").length}</span></button>
        <button class="seg ${vtab === "done" ? "active" : ""}" data-vtab="done" style="flex:1">Traités<span class="seg-n">${all.filter((v) => v.status !== "pending").length}</span></button>
      </div>

      <div class="stack gap-10 mt-14">
        ${list.length ? list.map(verifCard).join("") : `<div class="empty"><div class="e-ic">${icon("shieldCheck", 26)}</div><div class="e-title">File vide</div><div class="e-sub">Les nouvelles demandes de badge apparaissent ici.</div></div>`}
      </div>

      <div class="card tight mt-12">
        <div class="h4 mb-8" style="display:flex;align-items:center;gap:6px">${icon("folder", 15)} Base de données de vérification</div>
        <div class="kv"><span>Dossiers enregistrés</span><b>${all.length}</b></div>
        <div class="kv"><span>Approuvés / refusés</span><b>${all.filter((v) => v.status === "approved").length} / ${all.filter((v) => v.status === "rejected").length}</b></div>
        <div class="kv"><span>Champs contrôlés</span><b class="tiny" style="text-align:end">Email · Google · Réseaux · Pièces</b></div>
        <div class="tiny faint mt-8">Registre local (démo) persisté dans le navigateur. Chaque décision est horodatée et conservée avec le dossier.</div>
      </div>

      <div class="notice mt-16"><span class="notice-ic">${icon("info", 16)}</span><span>Vérification : pièce d'identité, email, compte Google et comptes sociaux pour les créateurs ; registre de commerce pour les marques. Le badge « Vérifié » est attribué après validation.</span></div>
    </div>
  </div>`;
}

function verifCard(v) {
  const ent = v.type === "influencer" ? infById(v.refId) : brandById(v.refId);
  const done = v.status !== "pending";
  return `<div class="card tight">
    <div class="row between">
      <span class="pill ${v.type === "influencer" ? "violet" : "blue"}">${icon(v.type === "influencer" ? "user" : "briefcase", 11)} ${v.type === "influencer" ? "Créateur" : "Entreprise"}</span>
      ${done ? `<span class="pill ${v.status === "approved" ? "green" : "red"}"><i class="dot"></i>${v.status === "approved" ? "Approuvé" : "Refusé"}</span>` : `<span class="tiny faint">${relTime(v.submittedAt)}</span>`}
    </div>
    <div class="row gap-10 mt-10">
      ${avatarHTML(ent, "md")}
      <div class="grow"><div class="h4 row gap-5">${esc(v.name)} ${done && v.status === "approved" ? verifiedHTML({ verified: true }, 13) : ""}</div><div class="tiny faint">${esc(v.handle)}${v.followers ? ` · ${v.followers.toLocaleString("fr-FR")} <span>followers</span>` : ""}${v.engagement ? ` · ${String(v.engagement).replace(".", ",")} % <span>engagement</span>` : ""}</div></div>
    </div>
    <div class="mt-10" style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface)">
      <div class="row between"><span class="tiny faint">Email</span><b class="tiny">${esc(v.email || "—")}</b></div>
      <div class="row between mt-4"><span class="tiny faint">Compte Google</span><span class="tiny row gap-4" style="font-weight:700"><span class="google-g" style="font-size:11px">G</span>${esc(v.googleEmail || "—")}<span style="color:var(--ok);display:inline-flex">${icon("checkCircle", 12)}</span></span></div>
      <div class="row between mt-4" style="align-items:flex-start"><span class="tiny faint">Réseaux</span><span class="row gap-4 wrap" style="justify-content:flex-end">${(v.networks || []).length ? v.networks.map(([n, h, ok]) => `<span class="doc-chip" style="margin:0"><span class="dc-ic" style="color:${ok ? "var(--ok)" : "var(--danger)"}">${icon(ok ? "checkCircle" : "x", 11)}</span>${esc(n)}</span>`).join("") : `<span class="tiny faint">Aucun réseau soumis</span>`}</span></div>
      <div class="row between mt-4"><span class="tiny faint">Dossier</span><b class="tiny mono">DB-${esc(v.id.toUpperCase())}</b></div>
      ${done && v.decidedAt ? `<div class="row between mt-4"><span class="tiny faint">Décision</span><b class="tiny">${fmtDate(v.decidedAt)} · ${esc(v.decidedBy || "Admin")}</b></div>` : ""}
    </div>
    <div class="tagrow mt-10">${v.docs.map((dc) => `<span class="doc-chip" style="margin:0"><span class="dc-ic">${icon("file", 12)}</span>${esc(dc)}</span>`).join("")}</div>
    ${done ? "" : `<div class="row gap-8 mt-12">
      <button class="btn ghost grow" data-vreject="${v.id}" style="color:var(--danger)">${icon("x", 14)} Refuser</button>
      <button class="btn grow" data-vapprove="${v.id}">${icon("check", 14)} Approuver & badger</button>
    </div>`}
  </div>`;
}

// ---------------- Litiges ----------------
export function renderDisputes() {
  const open = state.offers.filter((o) => o.status === "dispute" && o.dispute?.status === "open");
  const resolved = state.offers.filter((o) => o.dispute && o.dispute.status === "resolved");

  return `<div class="screen">
    <header class="topbar">
      <div><div class="eyebrow">Back-office</div><h1 class="h1">Litiges</h1></div>
      <div class="topbar-actions"><button class="iconbtn" data-sheet="notifs">${icon("bell", 18)}</button></div>
    </header>
    <div class="page">
      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Ouverts</span><span class="sh-sub">${open.length}</span></div>
      <div class="stack gap-10">
        ${open.length ? open.map(disputeCard).join("") : `<div class="empty"><div class="e-ic">${icon("checkCircle", 26)}</div><div class="e-title">Aucun litige ouvert</div><div class="e-sub">Les fonds en séquestre sont protégés jusqu'à décision.</div></div>`}
      </div>

      ${resolved.length ? `<div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Résolus récemment</span></div>
      <div class="card tight" style="padding:4px 16px">
        ${resolved.map((o) => `<div class="listrow">
          <span class="lr-icon" style="color:var(--ok)">${icon("checkCircle", 15)}</span>
          <span class="grow"><span class="h4" style="display:block;font-size:12.5px">${esc(o.title)}</span><span class="tiny faint">${brandById(o.brandId).name} vs ${infById(o.infId).name}</span></span>
          <span class="pill green"><i class="dot"></i>${o.dispute.decision === "release" ? "Fonds libérés" : "Remboursé"}</span>
        </div>`).join("")}
      </div>` : ""}

      <div class="notice mt-16"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>Procédure : examen des preuves (brief, livrable, messages), puis libération des fonds au créateur ou remboursement de la marque. L'argent reste bloqué pendant l'arbitrage.</span></div>
    </div>
  </div>`;
}

function disputeCard(o) {
  const b = brandById(o.brandId), inf = infById(o.infId);
  return `<div class="card tight">
    <div class="row between"><span class="pill red"><i class="dot"></i>Litige ouvert</span><span class="tiny faint">${relTime(o.dispute.at)}</span></div>
    <div class="row between mt-10">
      <div class="row gap-8">${avatarHTML(b, "sm")}<span class="small" style="font-weight:700">${esc(b.name.split(" ")[0])}</span></div>
      <span class="tiny faint">vs</span>
      <div class="row gap-8"><span class="small" style="font-weight:700">${esc(inf.name.split(" ")[0])}</span>${avatarHTML(inf, "sm")}</div>
    </div>
    <div class="h4 mt-10">${esc(o.title)}</div>
    <p class="small muted mt-4">${esc(o.dispute.reason)}</p>
    <div class="escrow-box mt-10">
      <div class="row between"><span class="small muted">Montant bloqué</span><b>${fmtMoney(o.payment?.amount || o.price)}</b></div>
      <div class="row between"><span class="small muted">Mode</span><b>${esc(o.payment?.provider || "—")}</b></div>
    </div>
    ${o.deliverable?.link ? `<div class="doc-chip mt-10" style="margin:0"><span class="dc-ic">${icon("play", 13)}</span><span class="grow" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(o.deliverable.link)}</span></div>` : ""}
    <div class="row gap-8 mt-12">
      <button class="btn ghost grow" data-nav="offer" data-id="${o.id}">${icon("eye", 14)} Dossier</button>
      <button class="btn grow" data-resolve="${o.id}">${icon("shieldCheck", 14)} Arbitrer</button>
    </div>
  </div>`;
}

export function mountAdmin() {
  document.querySelectorAll("[data-vtab]").forEach((b) => b.addEventListener("click", () => {
    vtab = b.dataset.vtab;
    rerender();
  }));

  document.querySelectorAll("[data-vapprove]").forEach((b) => b.addEventListener("click", async () => {
    const ok = await confirmDialog({ title: "Approuver ce profil ?", body: "Le badge « Vérifié » sera attribué et visible sur le profil public.", confirmLabel: "Approuver" });
    if (!ok) return;
    processVerification(b.dataset.vapprove, "approve");
    toast("Profil approuvé · badge attribué");
    rerender();
  }));
  document.querySelectorAll("[data-vreject]").forEach((b) => b.addEventListener("click", async () => {
    const ok = await confirmDialog({ title: "Refuser ce dossier ?", body: "L'utilisateur sera notifié et pourra soumettre de nouveaux documents.", confirmLabel: "Refuser", danger: true });
    if (!ok) return;
    processVerification(b.dataset.vreject, "reject");
    toast("Dossier refusé", "info");
    rerender();
  }));
  document.querySelectorAll("[data-mod]").forEach((b) => b.addEventListener("click", () => {
    processModeration(b.dataset.id, b.dataset.mod);
    toast(b.dataset.mod === "removed" ? "Contenu retiré · avertissement envoyé" : "Signalement ignoré", "info");
    rerender();
  }));
  document.querySelectorAll("[data-resolve]").forEach((b) => b.addEventListener("click", () => resolutionSheet(b.dataset.resolve)));
}

function resolutionSheet(offerId) {
  const o = offerById(offerId);
  if (!o) return;
  const net = o.price * (1 - state.admin.commission);
  openSheet({
    title: "Arbitrer le litige",
    body: `<div class="small muted">${esc(o.title)} · ${fmtMoney(o.payment?.amount || o.price)} <span>bloqués</span></div>
      <p class="small mt-10" style="padding:10px 12px;background:var(--surface-2);border-radius:12px;border:1px solid var(--line)">« ${esc(o.dispute.reason)} »</p>
      <label class="field mt-12"><span class="field-label">Note de décision (visible par les deux parties)</span>
        <textarea class="textarea" id="res-note" rows="3" placeholder="Ex. preuves insuffisantes, livrable conforme au brief…"></textarea>
      </label>
      <div class="stack gap-8 mt-12">
        <button class="btn block" data-dec="release">${icon("wallet", 15)} <span>Libérer</span> ${fmtMoney(net)} <span>au créateur</span></button>
        <button class="btn ghost block" data-dec="refund" style="color:var(--danger)">${icon("refresh", 15)} <span>Rembourser</span> ${fmtMoney(o.payment?.amount || o.price)} <span>à la marque</span></button>
      </div>
      <p class="tiny faint mt-10">La décision est définitive et notifie automatiquement les deux parties. Les fonds sortent du séquestre immédiatement.</p>`,
    onMount: (close, s) => {
      s.querySelectorAll("[data-dec]").forEach((btn) => btn.addEventListener("click", async () => {
        const note = s.querySelector("#res-note").value.trim();
        const ok = await confirmDialog({
          title: btn.dataset.dec === "release" ? "Libérer les fonds ?" : "Rembourser la marque ?",
          body: btn.dataset.dec === "release" ? "Le séquestre sera libéré au profit du créateur et la collaboration clôturée." : "La marque sera remboursée et la collaboration annulée.",
          confirmLabel: btn.dataset.dec === "release" ? "Libérer" : "Rembourser",
          danger: btn.dataset.dec !== "release",
        });
        if (!ok) return;
        close();
        resolveDispute(offerId, btn.dataset.dec, note || (btn.dataset.dec === "release" ? "Livrable jugé conforme après examen." : "Remboursement accordé après examen."));
        toast(btn.dataset.dec === "release" ? "Fonds libérés au créateur" : "Marque remboursée");
        rerender();
      }));
    },
  });
}
