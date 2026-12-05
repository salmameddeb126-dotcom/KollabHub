// ------------------------------------------------------------
// Favoris, réglages, aide & FAQ
// ------------------------------------------------------------
import { state, infById, save, setTheme } from "../store.js";
import {
  icon, esc, fmtMoney, fmtFollowers, fmtDate, avatarHTML, verifiedHTML,
  ratingInline, openSheet, toast,
} from "../ui.js";
import { rerender } from "../nav.js";

// ---------------- Favoris ----------------
export function renderFavorites() {
  const favs = state.favorites.map((id) => infById(id)).filter(Boolean);
  return `<div class="screen">
    <header class="topbar">
      <button class="iconbtn plain" data-root="profile">${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Mes favoris</div><div class="tiny faint">${favs.length} créateur${favs.length > 1 ? "s" : ""}</div></div>
      <button class="iconbtn plain" data-root="explore">${icon("search", 18)}</button>
    </header>
    <div class="page">
      ${favs.length ? `<div class="stack gap-10">${favs.map((i) => `
        <div class="fav-card" data-nav="inf" data-id="${i.id}" role="button" tabindex="0">
          <span class="avatar-wrap">${avatarHTML(i, "md", "ring")}</span>
          <span class="grow" style="min-width:0">
            <span class="h4 row gap-5" style="display:flex">${esc(i.name)} ${verifiedHTML(i, 13)}</span>
            <span class="tiny faint">${esc(i.catLabel)} · ${esc(i.city)} · ${fmtFollowers((i.followers.instagram || 0) + (i.followers.tiktok || 0) + (i.followers.youtube || 0))} followers</span>
            <span class="row gap-8 mt-6">${ratingInline(i, false)}<span class="pill gray">dès ${fmtMoney(i.priceFrom)}</span></span>
          </span>
          <span class="stack gap-6" style="flex:none">
            <button class="iconbtn xs soft" data-fav="${i.id}" style="color:var(--gold)" aria-label="Retirer">${icon("heart", 16)}</button>
            <button class="iconbtn xs ${state.compare.includes(i.id) ? "soft" : ""}" data-compare="${i.id}" aria-label="Comparer" style="${state.compare.includes(i.id) ? "color:var(--accent)" : ""}">${icon("columns", 16)}</button>
          </span>
        </div>`).join("")}</div>`
        : `<div class="empty"><div class="e-ic">${icon("heart", 26)}</div><div class="e-title">Aucun favori</div><div class="e-sub">Touchez le cœur sur un profil ou une vidéo pour le retrouver ici.</div><button class="btn mt-14" data-root="explore">${icon("compass", 15)} Explorer</button></div>`}

      <div class="notice mt-16"><span class="notice-ic">${icon("columns", 16)}</span><span>Ajoutez jusqu'à 3 profils en comparaison pour comparer prix, followers et notes côte à côte.</span></div>
    </div>
    ${state.compare.length ? compareBar() : ""}
  </div>`;
}

function compareBar() {
  return `<div class="compare-bar">
    <span class="cb-count">${state.compare.length}</span>
    <span class="grow"><b class="small">Comparaison</b><span class="tiny faint" style="display:block">${state.compare.length}/3 profils sélectionnés</span></span>
    <button class="btn ghost sm" data-compare-clear>Vider</button>
    <button class="btn sm" data-sheet="compare">Comparer</button>
  </div>`;
}

export function mountFavorites() {
  document.querySelector("[data-compare-clear]")?.addEventListener("click", () => {
    state.compare = [];
    save();
    rerender();
  });
}

// ---------------- Réglages ----------------
export function renderSettings() {
  const p = state.prefs;
  return `<div class="screen">
    <header class="topbar">
      <button class="iconbtn plain" data-back>${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Réglages</div><div class="tiny faint">${esc(state.account?.name || "KollabHub")}</div></div>
      <span style="width:38px"></span>
    </header>
    <div class="page">
      <div class="eyebrow mb-8">Apparence</div>
      <div class="card tight" style="padding:4px 16px">
        <div class="listrow">
          <span class="lr-icon">${icon("moon", 17)}</span>
          <span class="grow"><span class="h4" style="display:block">Mode sombre</span><span class="tiny faint">Interface sombre par défaut</span></span>
          <label class="switch"><input type="checkbox" id="pref-dark" ${state.theme === "dark" ? "checked" : ""}><span></span></label>
        </div>
        <button class="listrow" data-sheet="lang">
          <span class="lr-icon">${icon("globe", 17)}</span>
          <span class="grow"><span class="h4" style="display:block">Langue</span><span class="tiny faint">${state.lang === "fr" ? "Français" : state.lang === "en" ? "English" : "العربية (RTL)"}</span></span>
          <span class="lr-arrow">${icon("chevronRight", 16)}</span>
        </button>
      </div>

      <div class="eyebrow mb-8 mt-16">Notifications</div>
      <div class="card tight" style="padding:4px 16px">
        <div class="listrow">
          <span class="lr-icon">${icon("bell", 17)}</span>
          <span class="grow"><span class="h4" style="display:block">Notifications push</span><span class="tiny faint">Offres, messages, échéances, paiements</span></span>
          <label class="switch"><input type="checkbox" id="pref-push" ${p.push ? "checked" : ""}><span></span></label>
        </div>
        <div class="listrow">
          <span class="lr-icon">${icon("mail", 17)}</span>
          <span class="grow"><span class="h4" style="display:block">Emails récapitulatifs</span><span class="tiny faint">Résumé hebdomadaire des campagnes</span></span>
          <label class="switch"><input type="checkbox" id="pref-email" ${p.email ? "checked" : ""}><span></span></label>
        </div>
      </div>

      <div class="eyebrow mb-8 mt-16">Sécurité du compte</div>
      <div class="card tight" style="padding:4px 16px">
        <div class="listrow">
          <span class="lr-icon">${icon("mail", 17)}</span>
          <span class="grow"><span class="h4" style="display:block">Compte Google</span><span class="tiny faint">${esc(state.account?.google || state.accounts[state.role]?.google || "—")}</span></span>
          <span class="pill green"><i class="dot"></i>Vérifié</span>
        </div>
        <div class="listrow">
          <span class="lr-icon">${icon("shieldCheck", 17)}</span>
          <span class="grow"><span class="h4" style="display:block">Double authentification (2FA)</span><span class="tiny faint">Code à 6 chiffres envoyé par Gmail</span></span>
          <label class="switch"><input type="checkbox" id="pref-twofa" ${p.twofa ? "checked" : ""}><span></span></label>
        </div>
        <button class="listrow" id="sec-pass">
          <span class="lr-icon">${icon("lock", 17)}</span>
          <span class="grow"><span class="h4" style="display:block">Mot de passe</span><span class="tiny faint"><span>Modifié le</span> ${fmtDate(p.passwordChangedAt)} · <span>vérification par code Gmail</span></span></span>
          <span class="lr-arrow">${icon("chevronRight", 16)}</span>
        </button>
      </div>

      <div class="eyebrow mb-8 mt-16">Paiement & séquestre</div>
      <div class="card tight">
        <div class="h4 mb-6">Libération automatique des fonds</div>
        <p class="tiny faint mb-10">Si la marque ne valide ni ne refuse le livrable sous ce délai, les fonds sont libérés au créateur.</p>
        <div class="segmented">
          ${[3, 7, 14].map((d) => `<button class="seg ${p.autoRelease === d ? "active" : ""}" data-auto="${d}" style="flex:1">${d} jours</button>`).join("")}
        </div>
        <div class="kv mt-12"><span>Commission plateforme</span><b>${Math.round(state.admin.commission * 100)} %</b></div>
        <div class="kv"><span>Moyens de paiement</span><b class="tiny" style="text-align:end">Konnect · Paymee · Flouci · Stripe · La Poste</b></div>
      </div>

      <div class="eyebrow mb-8 mt-16">Confidentialité & compte</div>
      <div class="card tight" style="padding:4px 16px">
        <div class="listrow">
          <span class="lr-icon">${icon("lock", 17)}</span>
          <span class="grow"><span class="h4" style="display:block">Mode discret</span><span class="tiny faint">Masquer mes vues de profils</span></span>
          <label class="switch"><input type="checkbox" id="pref-incognito" ${p.incognito ? "checked" : ""}><span></span></label>
        </div>
        <button class="listrow" data-sheet="role"><span class="lr-icon">${icon("refresh", 17)}</span><span class="grow"><span class="h4" style="display:block">Changer de rôle</span><span class="tiny faint">Marque · influenceur · admin</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" data-root="help"><span class="lr-icon">${icon("info", 17)}</span><span class="grow"><span class="h4" style="display:block">Aide & FAQ</span></span><span class="lr-arrow">${icon("chevronRight", 16)}</span></button>
        <button class="listrow" data-act="logout"><span class="lr-icon" style="color:var(--danger)">${icon("logout", 17)}</span><span class="grow"><span class="h4" style="display:block">Se déconnecter</span></span></button>
      </div>

      <button class="btn plain block mt-16" data-act="reset" style="color:var(--danger)">${icon("refresh", 14)} Réinitialiser les données de démo</button>
      <div class="auth-foot">KollabHub v0.1 · prototype ${new Date().getFullYear()} · Tunisie</div>
    </div>
  </div>`;
}

export function mountSettings() {
  const root = document.querySelector(".screen");
  if (!root) return;
  const bind = (id, key, after) => {
    root.querySelector(id)?.addEventListener("change", (e) => {
      state.prefs[key] = e.target.checked;
      save();
      toast("Préférence enregistrée", "info");
      after?.();
    });
  };
  root.querySelector("#pref-dark")?.addEventListener("change", (e) => {
    const theme = e.target.checked ? "dark" : "light";
    setTheme(theme);
    document.documentElement.dataset.theme = theme;
    toast(theme === "dark" ? "Mode sombre activé" : "Mode clair activé", "info");
  });
  bind("#pref-push", "push");
  bind("#pref-email", "email");
  bind("#pref-incognito", "incognito");
  bind("#pref-twofa", "twofa");
  root.querySelector("#sec-pass")?.addEventListener("click", () => passwordSecuritySheet());
  root.querySelectorAll("[data-auto]").forEach((b) => b.addEventListener("click", () => {
    state.prefs.autoRelease = Number(b.dataset.auto);
    save();
    root.querySelectorAll("[data-auto]").forEach((x) => x.classList.toggle("active", x === b));
    toast(`Libération automatique après ${b.dataset.auto} jours`, "info");
  }));
}

function passwordSecuritySheet() {
  const gmail = state.account?.google || state.accounts[state.role]?.google || "votre Gmail";
  const CODE = "640281";
  openSheet({
    title: "Changer mon mot de passe",
    body: `<div class="notice mb-14"><span class="notice-ic">${icon("mail", 16)}</span><span>Code de sécurité envoyé à <b>${esc(gmail)}</b>. Démo : <b>640 281</b>.</span></div>
      <div class="field"><label>Code de vérification</label><input id="sec-code" class="input" inputmode="numeric" maxlength="6" placeholder="6 chiffres"></div>
      <div class="grid2 mt-12">
        <div class="field"><label>Nouveau mot de passe</label><input id="sec-pw" class="input" type="password" placeholder="8 caractères min."></div>
        <div class="field"><label>Confirmer</label><input id="sec-pw2" class="input" type="password" placeholder="Répétez"></div>
      </div>
      <div class="tiny faint mt-8" style="display:flex;align-items:center;gap:5px">${icon("shieldCheck", 12)} Évitez un mot de passe déjà utilisé sur un autre site.</div>`,
    foot: `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="sec-save">${icon("check", 15)} Enregistrer</button>`,
    onMount: (close, root) => {
      root.querySelector("#sec-save")?.addEventListener("click", () => {
        const code = (root.querySelector("#sec-code")?.value || "").trim();
        const pw = root.querySelector("#sec-pw")?.value || "";
        const pw2 = root.querySelector("#sec-pw2")?.value || "";
        if (code !== CODE) return toast("Code de vérification incorrect", "error");
        if (pw.length < 8) return toast("Mot de passe : 8 caractères minimum", "warn");
        if (pw !== pw2) return toast("Les mots de passe ne correspondent pas", "warn");
        state.prefs.passwordChangedAt = new Date().toISOString().slice(0, 10);
        save();
        close(); rerender();
        toast("Mot de passe mis à jour · compte sécurisé", "success");
      });
    },
  });
}

// ---------------- Aide & FAQ ----------------
const FAQ = [
  ["Comment fonctionne le paiement sécurisé ?", "La marque paie avant le début de la collaboration. Le montant est bloqué en séquestre par KollabHub. Il est libéré au créateur après validation du livrable, ou automatiquement après le délai choisi sans réponse de la marque. Un litige peut être ouvert à tout moment.", "Paiement"],
  ["Quand les coordonnées sont-elles visibles ?", "Le téléphone et l'email du créateur restent masqués tant que l'offre n'est pas acceptée et payée. Avant paiement, la messagerie filtre aussi les numéros et liens de paiement externes pour éviter le contournement de la plateforme.", "Sécurité"],
  ["Comment sont calculés les avis ?", "Un avis ne peut être déposé qu'après une collaboration terminée et validée sur la plateforme. Le créateur peut répondre publiquement à chaque avis. Les faux avis sont donc impossibles.", "Avis"],
  ["Quelle commission prend KollabHub ?", "La commission est de 12 % par défaut (entre 10 et 15 % recommandés). Elle est prélevée sur le paiement validé et affichée avant chaque transaction.", "Paiement"],
  ["Comment recevoir mon argent ?", "Les gains validés arrivent dans votre portefeuille. Vous demandez ensuite un retrait vers e-Dinar, compte bancaire ou virement CCP. Le retrait minimum est de 50 TND, traité sous 48 h ouvrées.", "Créateur"],
  ["Que se passe-t-il en cas de litige ?", "Les fonds restent bloqués pendant l'examen. L'administration analyse le brief, le livrable et les messages, puis libère les fonds au créateur ou rembourse la marque. Les deux parties sont notifiées.", "Litige"],
  ["L'application est-elle disponible en arabe ?", "Oui. L'interface prend en charge l'arabe avec écriture de droite à gauche, le français et l'anglais. Les contenus rédigés par les utilisateurs ne sont pas traduits automatiquement.", "Général"],
  ["Comment vérifier un profil ?", "Les créateurs envoient une pièce d'identité et leurs liens sociaux ; les marques joignent leur registre de commerce. L'équipe vérifie puis attribue le badge « Vérifié ».", "Sécurité"],
];

export function renderHelp() {
  return `<div class="screen">
    <header class="topbar">
      <button class="iconbtn plain" data-back>${icon("arrowLeft", 20, "rtl-flip")}</button>
      <div class="grow" style="text-align:center"><div class="h3" style="font-size:15px">Aide & FAQ</div><div class="tiny faint">Support KollabHub</div></div>
      <span style="width:38px"></span>
    </header>
    <div class="page">
      <div class="help-hero">
        <div class="hh-ic">${icon("chat", 22)}</div>
        <div class="grow"><b>Besoin d'aide ?</b><p class="tiny muted mt-4">L'équipe répond en français, arabe et anglais, 7 j / 7.</p></div>
        <button class="btn sm" data-support>Écrire</button>
      </div>

      <div class="input-with-ic mt-14">
        <span>${icon("search", 16)}</span>
        <input class="input" id="faq-q" placeholder="Rechercher une question…">
      </div>

      <div class="eyebrow mb-8 mt-16">Questions fréquentes</div>
      <div class="stack gap-8" id="faq-list">
        ${FAQ.map(([q, a, cat], i) => `<details class="faq" ${i === 0 ? "open" : ""}>
          <summary><span class="grow">${esc(q)}</span><span class="faq-cat">${cat}</span>${icon("chevronDown", 15, "faq-ch")}</summary>
          <p>${esc(a)}</p>
        </details>`).join("")}
      </div>

      <div class="eyebrow mb-8 mt-16">Informations légales</div>
      <div class="card tight" style="padding:4px 16px">
        <button class="listrow" data-legal="cgu"><span class="lr-icon">${icon("file", 16)}</span><span class="grow h4">Conditions d'utilisation</span>${icon("chevronRight", 15, "faint")}</button>
        <button class="listrow" data-legal="privacy"><span class="lr-icon">${icon("lock", 16)}</span><span class="grow h4">Politique de confidentialité (INPDP)</span>${icon("chevronRight", 15, "faint")}</button>
        <button class="listrow" data-legal="refund"><span class="lr-icon">${icon("refresh", 16)}</span><span class="grow h4">Politique de remboursement</span>${icon("chevronRight", 15, "faint")}</button>
      </div>

      <div class="notice mt-16"><span class="notice-ic">${icon("info", 16)}</span><span>Contenus sponsorisés signalés dans l'app. Le blocage de fonds tiers (séquestre) doit être validé avec un juriste et la passerelle de paiement avant lancement.</span></div>
      <div class="auth-foot">KollabHub · support@kollabhub.tn</div>
    </div>
  </div>`;
}

const LEGAL = {
  cgu: ["Conditions d'utilisation", ["KollabHub met en relation les marques et les créateurs de contenu. Chaque utilisateur s'engage à fournir des informations exactes et à respecter les contenus sponsorisés.", "Les offres acceptées et payées créent un contrat entre la marque et le créateur. La plateforme agit comme intermédiaire et séquestre le paiement.", "Tout contournement du paiement (échange de coordonnées ou paiement externe avant séquestre) peut entraîner la suspension du compte."]],
  privacy: ["Politique de confidentialité", ["Les données sont utilisées pour l'authentification, la mise en relation, les paiements et la prévention de la fraude. Aucune revente à des tiers.", "Conformément à la loi tunisienne sur la protection des données, vous disposez d'un droit d'accès, de rectification et de suppression. Une déclaration INPDP peut être requise avant lancement.", "Suppression de compte sur demande ; les données de facturation sont conservées selon les obligations légales."]],
  refund: ["Politique de remboursement", ["Avant livraison : remboursement intégral si la collaboration est annulée d'un commun accord.", "Après litige : l'administration arbitre entre libération des fonds au créateur et remboursement à la marque, au vu des preuves.", "Les commissions ne sont prises que sur les paiements validés."]],
};

export function mountHelp() {
  const root = document.querySelector(".screen");
  if (!root) return;
  const input = root.querySelector("#faq-q");
  input?.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    root.querySelectorAll(".faq").forEach((el) => {
      const txt = el.textContent.toLowerCase();
      el.style.display = !q || txt.includes(q) ? "" : "none";
    });
  });
  root.querySelector("[data-support]")?.addEventListener("click", () => {
    openSheet({
      title: "Contacter le support",
      body: `<div class="stack gap-8">
        <button class="listrow" data-sup="chat"><span class="lr-icon">${icon("chat", 17)}</span><span class="grow"><span class="h4" style="display:block">Chat en direct</span><span class="tiny faint">Réponse moyenne 8 min</span></span></button>
        <button class="listrow" data-sup="mail"><span class="lr-icon">${icon("mail", 17)}</span><span class="grow"><span class="h4" style="display:block">support@kollabhub.tn</span><span class="tiny faint">Réponse sous 24 h</span></span></button>
        <button class="listrow" data-sup="phone"><span class="lr-icon">${icon("phone", 17)}</span><span class="grow"><span class="h4" style="display:block">+216 71 000 000</span><span class="tiny faint">Lun–sam · 9 h à 18 h</span></span></button>
      </div>`,
      onMount: (close, s) => {
        s.querySelectorAll("[data-sup]").forEach((b) => b.addEventListener("click", () => {
          close();
          toast(b.dataset.sup === "chat" ? "Un agent arrive dans la conversation (démo)" : "Coordonnées copiées — contact simulé", "info");
        }));
      },
    });
  });
  root.querySelectorAll("[data-legal]").forEach((b) => b.addEventListener("click", () => {
    const [title, paras] = LEGAL[b.dataset.legal];
    openSheet({
      title,
      body: `${paras.map((p) => `<p class="small muted" style="margin-bottom:10px;line-height:1.6">${esc(p)}</p>`).join("")}
        <div class="notice mt-8"><span class="notice-ic">${icon("info", 15)}</span><span>Document de démonstration — à faire rédiger et valider par un juriste avant publication sur Google Play.</span></div>
        ${b.dataset.legal === "privacy" ? `<a class="btn ghost block mt-10" href="confidentialite.html" target="_blank" rel="noopener">${icon("globe", 15)} Ouvrir la politique en ligne</a>` : ""}`,
      foot: `<button class="btn block" data-close>J'ai compris</button>`,
    });
  }));
}
