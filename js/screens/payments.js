// ------------------------------------------------------------
// Paiement séquestre + portefeuille influenceur
// ------------------------------------------------------------
import { state, offerById, infById, payOffer, netAmount, feeAmount, commissionRate } from "../store.js";
import { tf } from "../i18n.js";
import { icon, esc, fmtMoney, fmtDate, avatarHTML, verifiedHTML, statusPill, openSheet, toast } from "../ui.js";
import { nav, go, rerender } from "../nav.js";
import { withdrawSheet } from "../sheets.js";

let method = "card";
let provider = "Konnect";
let posteMode = "e-Dinar";

const CARD_PROVIDERS = [["Konnect", "Passerelle tunisienne"], ["Paymee", "Paiement local"], ["Flouci", "Paiement mobile"], ["Stripe", "International"]];
const POSTE_MODES = [["e-Dinar", "Carte e-Dinar La Poste"], ["Mandat", "Mandat postal"], ["Virement", "Virement CCP"]];

export function renderPay(params) {
  const o = offerById(params.id);
  if (!o) return `<div class="screen"><div class="empty"><div class="e-title">Offre introuvable</div></div></div>`;
  if (o.payment) return renderPaySuccess(params);
  if (state.role !== "brand") {
    return `<div class="screen">
      <header class="topbar"><button class="iconbtn plain" data-back>${icon("arrowLeft", 20, "rtl-flip")}</button><div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Paiement</div></div><span style="width:38px"></span></header>
      <div class="page"><div class="empty"><div class="e-ic">${icon("lock", 26)}</div><div class="e-title">Paiement réservé à la marque</div><div class="e-sub">Seule la marque paie la collaboration ; le créateur reçoit les fonds après validation.</div><button class="btn ghost mt-14" data-back>Retour</button></div></div>
    </div>`;
  }
  const inf = infById(o.infId);
  const fee = feeAmount(o.price);
  const net = netAmount(o.price);

  return `<div class="screen with-bar">
    <header class="topbar">
      <button class="iconbtn plain" data-back>${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Paiement sécurisé</div><div class="tiny faint">${icon("lock", 10)} séquestre KollabHub</div></div>
      <span style="width:38px"></span>
    </header>

    <div class="page">
      <div class="card tight">
        <div class="row gap-10">
          ${avatarHTML(inf, "md", "ring")}
          <div class="grow"><div class="h4 row gap-5">${esc(inf.name)} ${verifiedHTML(inf, 13)}</div><div class="tiny faint">${esc(inf.handle)} · ${esc(o.title)}</div><div class="row gap-6 mt-6">${statusPill(o.status)}<span class="tiny faint">${icon("calendar", 11)} ${fmtDate(o.deadline, { weekday: true })}</span></div></div>
        </div>
      </div>

      <div class="pay-tabs mt-14">
        <button class="pay-tab ${method === "card" ? "on" : ""}" data-pm="card"><span class="pt-ic">${icon("card", 20)}</span>Carte bancaire<small>Konnect · Paymee · Stripe</small></button>
        <button class="pay-tab ${method === "poste" ? "on" : ""}" data-pm="poste"><span class="pt-ic">${icon("bank", 20)}</span>La Poste<small>e-Dinar · mandat</small></button>
      </div>

      ${method === "card" ? cardForm() : posteForm(o)}

      <div class="escrow-box mt-16">
        <div class="row between"><span class="small muted">Montant bloqué</span><b>${fmtMoney(o.price)}</b></div>
        <div class="row between"><span class="small muted">Commission plateforme (${Math.round(commissionRate() * 100)} %)</span><b>${fmtMoney(fee)}</b></div>
        <div class="row between" style="padding-top:8px;border-top:1px dashed var(--line)"><span class="small" style="font-weight:700">Net créateur après validation</span><b style="color:var(--ok)">${fmtMoney(net)}</b></div>
      </div>

      <div class="escrow-flow mt-14">
        <div class="ef-step"><span class="ef-ic">${icon("lock", 14)}</span><span><b>Vous payez</b><small>Le montant quitte votre compte</small></span></div>
        <div class="ef-line"></div>
        <div class="ef-step"><span class="ef-ic done">${icon("video", 14)}</span><span><b>Le créateur livre</b><small>Vous validez ou demandez une reprise</small></span></div>
        <div class="ef-line"></div>
        <div class="ef-step"><span class="ef-ic">${icon("wallet", 14)}</span><span><b>Fonds libérés</b><small>Après validation, ou auto sous 7 j</small></span></div>
      </div>

      <div class="notice mt-14"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>Protection acheteur : aucun paiement n'est libéré sans validation du livrable ou écoulement du délai. Litige possible à tout moment.</span></div>
      <div style="height:70px"></div>
    </div>

    <div class="offer-actions"><div class="oa-row">
      <button class="btn grow" id="pay-now">${icon("lock", 16)} ${tf("pay.payEscrow", { amount: fmtMoney(o.price) })}</button>
    </div></div>
  </div>`;
}

function cardForm() {
  return `<div class="card tight mt-14">
    <div class="field-label mb-8">Passerelle de paiement</div>
    <div class="prov-grid">
      ${CARD_PROVIDERS.map(([p, sub]) => `<button class="prov ${provider === p ? "on" : ""}" data-prov="${p}"><span class="prov-n">${p}</span><span class="prov-s">${sub}</span>${provider === p ? `<span class="prov-check">${icon("check", 11)}</span>` : ""}</button>`).join("")}
    </div>
    <label class="field mt-12"><span class="field-label">Numéro de carte</span>
      <div class="input-with-ic"><span>${icon("card", 16)}</span><input class="input" id="pc-number" inputmode="numeric" value="4242 4242 4242 4242" maxlength="19"></div>
    </label>
    <div class="grid-2">
      <label class="field"><span class="field-label">Expiration</span><input class="input" id="pc-exp" value="12/28" maxlength="5"></label>
      <label class="field"><span class="field-label">CVC</span><input class="input" id="pc-cvc" inputmode="numeric" value="123" maxlength="4"></label>
    </div>
    <label class="field" style="margin-bottom:0"><span class="field-label">Titulaire</span><input class="input" id="pc-name" value="${esc(state.account?.name || "Sofia Ben Ammar")}"></label>
    <div class="tiny faint mt-8">${icon("lock", 11)} Données chiffrées · simulation de démonstration, aucune carte n'est débitée.</div>
  </div>`;
}

function posteForm(o) {
  return `<div class="card tight mt-14">
    <div class="field-label mb-8">Mode de dépôt La Poste</div>
    <div class="stack gap-8">
      ${POSTE_MODES.map(([m, sub]) => `<button class="pay-option ${posteMode === m ? "on" : ""}" data-poste="${m}"><span class="po-ic">${icon(m === "e-Dinar" ? "card" : m === "Mandat" ? "mail" : "bank", 18)}</span><span class="grow" style="text-align:start"><span class="h4" style="display:block">${m}</span><span class="tiny faint">${sub}</span></span><span class="po-radio">${posteMode === m ? '<i></i>' : ""}</span></button>`).join("")}
    </div>
    <div class="poste-info mt-12">
      <div class="row between"><span class="small muted">Référence de paiement</span><b class="mono">IM-${esc(o.id.toUpperCase())}-26</b></div>
      <div class="row between"><span class="small muted">Bénéficiaire</span><b>KollabHub SARL</b></div>
      <div class="row between"><span class="small muted">Montant</span><b>${fmtMoney(o.price)}</b></div>
    </div>
    <p class="tiny faint mt-10">Déposez le reçu après le virement ou le mandat. L'équipe valide sous 24 h ouvrées, puis les fonds sont bloqués en séquestre. <b>Dépôt du reçu simulé pour la démo.</b></p>
    <div class="doc-chip mt-10" style="margin:0"><span class="dc-ic">${icon("file", 14)}</span><span class="grow">recu-la-poste.pdf</span>${icon("checkCircle", 14, "ok-ic")}</div>
  </div>`;
}

export function mountPay(params) {
  const root = document.querySelector(".screen");
  const o = offerById(params.id);
  if (!root || !o) return;
  if (o.payment) { mountPaySuccess(params); return; }
  root.querySelectorAll("[data-pm]").forEach((b) => b.addEventListener("click", () => {
    method = b.dataset.pm;
    rerender();
  }));
  root.querySelectorAll("[data-prov]").forEach((b) => b.addEventListener("click", () => {
    provider = b.dataset.prov;
    rerender();
  }));
  root.querySelectorAll("[data-poste]").forEach((b) => b.addEventListener("click", () => {
    posteMode = b.dataset.poste;
    rerender();
  }));

  root.querySelector("#pay-now")?.addEventListener("click", (e) => {
    e.preventDefault();
    if (method === "card") {
      const num = (root.querySelector("#pc-number")?.value || "").replace(/\s/g, "");
      const cvc = root.querySelector("#pc-cvc")?.value || "";
      if (num.length < 12 || cvc.length < 3) { toast("Vérifiez les informations de carte", "error"); return; }
    }
    paymentCodeSheet(o);
  });
}

// Code de vérification (3-D Secure simulé) avant blocage des fonds
function paymentCodeSheet(o) {
  const prov = method === "card" ? provider : `La Poste — ${posteMode}`;
  const CODE = "482913";
  openSheet({
    title: "Vérification de paiement",
    body: `<div class="row gap-10 mb-12">
        <span class="lr-icon" style="color:var(--ok)">${icon("shieldCheck", 18)}</span>
        <div class="grow"><div class="h4">Paiement sécurisé · 3-D Secure</div><div class="tiny faint">${esc(prov)} · ${fmtMoney(o.price)}</div></div>
      </div>
      <div class="notice mb-14"><span class="notice-ic">${icon("mail", 16)}</span><span><span>Un code à 6 chiffres a été envoyé à votre téléphone et à votre Gmail. Code de démonstration :</span> <b>482 913</b></span></div>
      <div class="otp-row" id="pay-otp">${[0, 1, 2, 3, 4, 5].map((i) => `<input class="otp-box" inputmode="numeric" maxlength="1" data-payotp="${i}" aria-label="Chiffre ${i + 1}">`).join("")}</div>
      <div class="row between mt-12"><button class="tiny" style="color:var(--accent);font-weight:700" id="pay-resend">Renvoyer le code</button><span class="tiny faint" id="pay-timer">00:30</span></div>
      <div class="escrow-box mt-14">
        <div class="row between"><span class="small muted">Montant à bloquer</span><b>${fmtMoney(o.price)}</b></div>
        <div class="row between"><span class="small muted">Méthode</span><b class="tiny" style="text-align:end">${esc(prov)}</b></div>
        <div class="row between"><span class="small muted">Séquestre</span><b class="tiny" style="color:var(--ok)">Protégé jusqu'à validation</b></div>
      </div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="pay-confirm">${icon("lock", 15)} Confirmer le paiement</button>`,
    onMount: (close, root) => {
      const inputs = [...root.querySelectorAll("[data-payotp]")];
      inputs[0]?.focus();
      inputs.forEach((inp, i) => {
        inp.addEventListener("input", () => {
          inp.value = inp.value.replace(/\D/g, "").slice(0, 1);
          if (inp.value && inputs[i + 1]) inputs[i + 1].focus();
        });
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Backspace" && !inp.value && inputs[i - 1]) inputs[i - 1].focus();
        });
      });
      const timerEl = root.querySelector("#pay-timer");
      let s = 30;
      const tick = setInterval(() => {
        if (!document.body.contains(timerEl)) return clearInterval(tick);
        s = Math.max(0, s - 1);
        timerEl.textContent = "00:" + String(s).padStart(2, "0");
        if (s === 0) clearInterval(tick);
      }, 1000);
      root.querySelector("#pay-resend")?.addEventListener("click", () => toast("Nouveau code envoyé : 482913", "info"));
      root.querySelector("#pay-confirm")?.addEventListener("click", (e) => {
        const code = inputs.map((i) => i.value).join("");
        if (code.length < 6) return toast("Saisissez les 6 chiffres du code", "warn");
        if (code !== CODE) return toast("Code incorrect. Vérifiez le code reçu.", "error");
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span> Paiement en cours…`;
        setTimeout(() => {
          payOffer(o.id, { method, provider: prov, verified: true });
          close();
          toast("Paiement vérifié · fonds bloqués en séquestre", "success");
          go("pay-success", { id: o.id });
        }, 900);
      });
    },
  });
}

// ---------------- Succès ----------------
export function renderPaySuccess(params) {
  const o = offerById(params.id);
  if (!o || !o.payment) return renderPay(params);
  const inf = infById(o.infId);
  return `<div class="screen">
    <header class="topbar">
      <button class="iconbtn plain" data-nav="offer" data-id="${o.id}">${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Paiement confirmé</div></div>
      <span style="width:38px"></span>
    </header>
    <div class="page">
      <div class="success-hero">
        <div class="succ-ring">${icon("check", 34)}</div>
        <div class="h1 mt-14">Paiement sous séquestre</div>
        <p class="body muted mt-6">${fmtMoney(o.payment.amount)} sont bloqués en sécurité. ${esc(inf.name.split(" ")[0])} est notifié${o.infId === "inf1" ? "e" : ""} et peut commencer la collaboration.</p>
      </div>

      <div class="card tight mt-16">
        <div class="kv"><span>Offre</span><b style="text-align:end">${esc(o.title)}</b></div>
        <div class="kv"><span>Créateur</span><b>${esc(inf.name)}</b></div>
        <div class="kv"><span>Moyen de paiement</span><b>${esc(o.payment.provider)}</b></div>
        <div class="kv"><span>Vérification</span><b class="tiny" style="color:${o.payment.verified ? "var(--ok)" : "var(--muted)"}">${o.payment.verified ? "Code à 6 chiffres validé" : "Non vérifié"}</b></div>
        <div class="kv"><span>Commission plateforme</span><b>${fmtMoney(feeAmount(o.payment.amount))}</b></div>
        <div class="kv"><span>Net après validation</span><b style="color:var(--ok)">${fmtMoney(netAmount(o.payment.amount))}</b></div>
        <div class="kv"><span>Référence</span><b class="mono">${esc(o.payment.id.toUpperCase())}</b></div>
      </div>

      <div class="escrow-locked mt-14">
        <span class="el-ic">${icon("lock", 18)}</span>
        <div class="grow"><b>Séquestre actif</b><div class="tiny faint">Les fonds seront libérés automatiquement après votre validation du livrable, ou sous 7 jours sans réponse de votre part.</div></div>
      </div>

      <button class="btn ghost block mt-16" data-receipt="${o.id}">${icon("receipt", 15)} Voir le reçu de séquestre</button>
      <button class="btn block mt-8" data-nav="offer" data-id="${o.id}">${icon("clipboard", 15)} Suivre la collaboration</button>
      <button class="btn ghost block mt-8" data-chat="${o.id}">${icon("chat", 15)} Ouvrir la discussion</button>
    </div>
  </div>`;
}

export function mountPaySuccess(params) {
  const root = document.querySelector(".screen");
  const o = offerById(params.id);
  if (!root || !o) return;
  root.querySelector("[data-chat]")?.addEventListener("click", () => nav("chat", { id: o.id }));
  root.querySelector("[data-receipt]")?.addEventListener("click", () => {
    openSheet({
      title: "Reçu de séquestre",
      body: `<div class="receipt">
        <div class="row between"><span class="brandmark">KollabHub</span><span class="tiny faint">${fmtDate(o.payment.paidAt, { time: true })}</span></div>
        <div class="rc-row"><span>Référence</span><b class="mono">${esc(o.payment.id.toUpperCase())}</b></div>
        <div class="rc-row"><span>Offre</span><b>${esc(o.title)}</b></div>
        <div class="rc-row"><span>Montant bloqué</span><b>${fmtMoney(o.payment.amount)}</b></div>
        <div class="rc-row"><span>Commission (${Math.round(o.payment.commission * 100)} %)</span><b>${fmtMoney(feeAmount(o.payment.amount))}</b></div>
        <div class="rc-row total"><span>Net créateur</span><b>${fmtMoney(netAmount(o.payment.amount))}</b></div>
        <div class="rc-row"><span>Statut</span><b style="color:var(--amber)">Sous séquestre</b></div>
      </div>
      <p class="tiny faint mt-12">Le reçu PDF sera disponible dans « Factures » après validation de la collaboration.</p>`,
      foot: `<button class="btn block" data-close>Fermer</button>`,
    });
  });
}

// ---------------- Portefeuille ----------------
export function renderWallet() {
  if (state.role !== "influencer") {
    return `<div class="screen">
      <header class="topbar"><button class="iconbtn plain" data-root="profile">${icon("arrowLeft", 20, "rtl-flip")}</button><div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Portefeuille</div></div><span style="width:38px"></span></header>
      <div class="page"><div class="empty"><div class="e-ic">${icon("wallet", 26)}</div><div class="e-title">Réservé aux créateurs</div><div class="e-sub">Le portefeuille affiche les gains libérés et les demandes de retrait.</div><button class="btn mt-14" data-sheet="role">Passer en influenceur</button></div></div>
    </div>`;
  }
  const w = state.wallet;
  const tx = w.transactions;
  return `<div class="screen">
    <header class="topbar">
      <button class="iconbtn plain" data-root="profile">${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Portefeuille</div><div class="tiny faint">Gains & retraits</div></div>
      <button class="iconbtn plain" data-sheet="invoices">${icon("receipt", 18)}</button>
    </header>
    <div class="page">
      <div class="wallet-hero">
        <div class="wh-glow"></div>
        <div class="eyebrow">Solde disponible</div>
        <div class="wh-amount">${fmtMoney(w.available)}</div>
        <div class="row gap-16 mt-6">
          <span class="wh-sub">${icon("lock", 11)} ${fmtMoney(w.pending)} <span>en attente</span></span>
          <span class="wh-sub">${icon("trend", 11)} ${fmtMoney(w.lifetime)} <span>gagnés</span></span>
        </div>
        <div class="row gap-8 mt-14">
          <button class="btn sm grow" data-withdraw>${icon("download", 14)} Retirer</button>
          <button class="btn sm ghost grow" data-sheet="invoices">${icon("receipt", 14)} Factures</button>
        </div>
      </div>

      <div class="metric-tiles mt-12">
        <div class="metric-tile"><div class="mt-ic green">${icon("wallet", 16)}</div><div class="mt-val">${fmtMoney(w.available, false)}</div><div class="mt-lbl">TND disponibles</div></div>
        <div class="metric-tile"><div class="mt-ic amber">${icon("lock", 16)}</div><div class="mt-val">${fmtMoney(w.pending, false)}</div><div class="mt-lbl">TND sous séquestre</div></div>
      </div>

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Mouvements</span><span class="sh-sub"><span>min. retrait</span> ${fmtMoney(w.minWithdraw)}</span></div>
      <div class="card tight" style="padding:4px 16px">
        ${tx.map((x) => {
          const pos = x.amount > 0;
          const ic = x.type === "hold" ? "lock" : pos ? "arrowUpRight" : "bank";
          return `<div class="listrow">
            <span class="lr-icon" style="color:${pos ? "var(--ok)" : x.type === "hold" ? "var(--amber)" : "var(--muted)"};background:${pos ? "rgba(16,185,129,.12)" : x.type === "hold" ? "rgba(245,158,11,.12)" : "var(--surface-2)"}">${icon(ic, 15)}</span>
            <span class="grow"><span class="h4" style="display:block;font-size:12.5px">${esc(x.label)}</span><span class="tiny faint">${fmtDate(x.at)} · <span>${x.type === "hold" ? "Séquestre" : pos ? "Gain libéré" : "Retrait"}</span></span></span>
            <span class="mono" style="font-weight:750;font-size:12.5px;color:${pos ? "var(--ok)" : "var(--muted)"}">${pos ? "+" : ""}${fmtMoney(x.amount, false)}</span>
          </div>`;
        }).join("")}
      </div>

      <div class="sectionhead" style="padding-left:0;padding-right:0"><span class="sh-title">Demandes de retrait</span></div>
      <div class="card tight" style="padding:4px 16px">
        ${w.withdrawals.length ? w.withdrawals.map((x) => `<div class="listrow">
          <span class="lr-icon">${icon("download", 15)}</span>
          <span class="grow"><span class="h4" style="display:block;font-size:12.5px"><span>Retrait vers</span> ${esc(x.method)}</span><span class="tiny faint">${fmtDate(x.at)}</span></span>
          <span class="row gap-6"><b class="mono" style="font-size:12.5px">${fmtMoney(x.amount, false)}</b><span class="pill green"><i class="dot"></i>${esc(x.status)}</span></span>
        </div>`).join("") : `<div class="tiny faint" style="padding:14px 0">Aucun retrait pour l'instant.</div>`}
      </div>

      <div class="notice mt-14"><span class="notice-ic">${icon("info", 16)}</span><span><span>Retrait minimum</span> ${fmtMoney(w.minWithdraw)} · <span>traitement sous 48 h ouvrées vers e-Dinar, compte bancaire ou virement CCP. Commission plateforme :</span> ${Math.round(commissionRate() * 100)} %.</span></div>
    </div>
  </div>`;
}

export function mountWallet() {
  const root = document.querySelector(".screen");
  if (!root) return;
  root.querySelector("[data-withdraw]")?.addEventListener("click", withdrawSheet);
}
