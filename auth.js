// ------------------------------------------------------------
// Écrans d'authentification et d'inscription (simulés)
// ------------------------------------------------------------
import { state, chooseRole, save } from "../store.js";
import { t, tf, applyTranslations } from "../i18n.js";
import { icon, esc, avatarHTML, openSheet, toast } from "../ui.js";
import { rerender, go, homeFor } from "../nav.js";

let step = "landing";
let role = "brand";
let method = "email";
const signup = { name: "", email: "", city: "Tunis", company: "", sector: "", social: "" };

const roleLabel = () => (role === "brand" ? "Marque" : "Influenceur");
const demoEmail = () => state.accounts[role].email;

export function render() {
  if (step === "landing") return landing();
  if (step === "login") return login();
  if (step === "otp") return otp();
  if (step === "signup") return signupStep1();
  if (step === "signup2") return signupStep2();
  if (step === "verify") return verifyStep();
  return landing();
}

function brandmark() {
  return `<div class="brandmark">
    <span class="bm-logo"><svg viewBox="0 0 512 512" width="44" height="44" aria-hidden="true">
      <defs><linearGradient id="bm-g" gradientUnits="userSpaceOnUse" x1="56" y1="56" x2="456" y2="456">
        <stop offset="0" stop-color="#FF3D6E"/><stop offset="1" stop-color="#FF7A45"/>
      </linearGradient></defs>
      <rect x="56" y="56" width="400" height="400" rx="104" fill="url(#bm-g)"/>
      <g fill="#fff">
        <rect x="150" y="116" width="62" height="280" rx="31"/>
        <path d="M196 258 L342 122 M196 258 L346 398" fill="none" stroke="#fff" stroke-width="56" stroke-linecap="round"/>
      </g>
      <g fill="url(#bm-g)">
        <circle cx="342" cy="122" r="13"/><circle cx="346" cy="398" r="13"/><circle cx="181" cy="147" r="13"/>
      </g>
    </svg></span>
    <span class="bm-name">Kollab<span>Hub</span></span>
  </div>`;
}

function authTop(showLang = true) {
  return `<div class="row between">
    ${brandmark()}
    ${showLang ? `<button class="iconbtn sm plain" data-sheet="lang" aria-label="Langue">${icon("globe", 19)}</button>` : ""}
  </div>`;
}

function landing() {
  const roles = [
    ["brand", "Je suis une marque", "Trouver des créateurs, comparer les prix, lancer une campagne et payer en sécurité.", "briefcase", "brand"],
    ["influencer", "Je suis influenceur·se", "Présenter mes tarifs, choisir mes collaborations et être payé·e sans risque.", "sparkles", "influ"],
    ["admin", "Administration", "Accéder au back-office de démonstration : validation, litiges, commissions.", "shieldCheck", "admin"],
  ];
  return `<div class="screen flat"><div class="auth">
    <div class="auth-bg"></div>
    ${authTop()}
    <div class="mt-32">
      <div class="eyebrow" style="color:var(--accent)">Marketplace influence · Tunisie</div>
      <h1 class="auth-title">Les bonnes collaborations commencent ici.</h1>
      <p class="auth-sub">Des profils vérifiés, des prix affichés, des avis réels et un paiement bloqué jusqu'à la livraison.</p>
    </div>

    <div class="row gap-12 mt-20" style="align-items:center">
      <div style="display:flex">
        ${["p1", "p5", "p3", "p2"].map((p, i) => `<span class="avatar sm" style="border:2px solid var(--bg);margin-left:${i ? "-10px" : "0"};width:34px;height:34px"><img src="assets/${p}.png" alt=""></span>`).join("")}
      </div>
      <div class="small muted" style="line-height:1.35"><b style="color:var(--text)">386 créateurs</b><br>déjà vérifiés sur la plateforme</div>
    </div>

    <div class="stack gap-10 mt-24">
      ${roles.map(([r, title, sub, ic, cls]) => `
        <button class="role-card" data-authrole="${r}">
          <span class="rc-ic ${cls}">${icon(ic, 23)}</span>
          <span class="grow">
            <span class="rc-title" style="display:block">${title}</span>
            <span class="rc-sub" style="display:block">${sub}</span>
          </span>
          <span class="rc-arrow">${icon("arrowRight", 17, "rtl-flip")}</span>
        </button>`).join("")}
    </div>

    <div class="row gap-8 mt-20 wrap" style="justify-content:center">
      <span class="platform-chip">${icon("lock", 12)} Paiement sécurisé</span>
      <span class="platform-chip">${icon("starFill", 12)} Avis vérifiés</span>
      <span class="platform-chip">${icon("globe", 12)} Français · العربية · English</span>
    </div>

    <div class="auth-foot">Prototype interactif · données fictives · aucun paiement réel.<br>
      En continuant, vous acceptez les conditions d'utilisation et la politique de confidentialité (démo).</div>
  </div></div>`;
}

function login() {
  return `<div class="screen flat"><div class="auth">
    <div class="auth-bg"></div>
    <div class="row between">
      <button class="iconbtn sm plain" data-authgo="landing">${icon("arrowLeft", 19, "rtl-flip")}</button>
      <button class="iconbtn sm plain" data-sheet="lang">${icon("globe", 19)}</button>
    </div>
    <div class="mt-24">
      <div class="row gap-8"><span class="role-pill">${icon(role === "brand" ? "briefcase" : "sparkles", 12)} ${roleLabel()}</span><button class="tiny" style="color:var(--accent);font-weight:700" data-authgo="landing">changer</button></div>
      <h1 class="auth-title" style="margin-top:16px">Bon retour.</h1>
      <p class="auth-sub">Connectez-vous pour retrouver vos offres, votre calendrier et vos messages.</p>
    </div>

    <div class="mt-24">
      <div class="segmented" style="position:static;padding:0 0 14px;background:none;border:0;backdrop-filter:none;gap:0">
        <button class="seg ${method === "email" ? "active" : ""}" data-method="email">${icon("mail", 15)} Email</button>
        <button class="seg ${method === "phone" ? "active" : ""}" data-method="phone">${icon("phone", 15)} Téléphone</button>
      </div>

      ${method === "email" ? `
        <div class="stack gap-12">
          <div class="field"><label>Adresse email</label><input id="lg-email" class="input" type="email" value="${esc(demoEmail())}" autocomplete="email"></div>
          <div class="field"><label>Mot de passe</label><input id="lg-pass" class="input" type="password" value="demo2026" autocomplete="current-password">
            <div class="tiny faint mt-4">${icon("lock", 10)} Protégé par la double authentification Google</div>
          </div>
          <div class="row between">
            <label class="row gap-6 tiny muted"><span class="switch on" style="width:36px;height:22px;transform:scale(.86);transform-origin:left"></span> Se souvenir de moi</label>
            <button class="tiny" style="color:var(--accent);font-weight:700" data-forgot>Mot de passe oublié ?</button>
          </div>
          <button class="btn block lg mt-4" data-login>${icon("arrowRight", 17, "rtl-flip")} Se connecter</button>
        </div>` : `
        <div class="stack gap-12">
          <div class="field"><label>Numéro de téléphone</label><input id="lg-phone" class="input" type="tel" value="${esc(state.accounts[role].phone)}"></div>
          <p class="tiny faint">Un code à 4 chiffres sera envoyé par SMS (simulation).</p>
          <button class="btn block lg" data-authgo="otp">${icon("send", 16)} Recevoir le code SMS</button>
        </div>`}

      <div class="row gap-12 mt-20" style="align-items:center">
        <span style="height:1px;flex:1;background:var(--line)"></span>
        <span class="tiny faint">ou</span>
        <span style="height:1px;flex:1;background:var(--line)"></span>
      </div>

      <button class="btn ghost block mt-16" data-google><span class="google-g">G</span> Continuer avec Google</button>
      <div class="row gap-8 mt-12 wrap" style="justify-content:center">
        <span class="platform-chip">${icon("lock", 11)} 2FA</span>
        <span class="platform-chip">${icon("mail", 11)} Gmail sécurisé</span>
        <span class="platform-chip">${icon("shieldCheck", 11)} Code de vérification</span>
      </div>

      <div class="center mt-24"><button class="small" style="color:var(--muted);font-weight:600">Pas encore de compte ? <b style="color:var(--accent)">Créer un compte</b></button></div>
      <div class="notice mt-20"><span class="notice-ic">${icon("info", 16)}</span><span>Compte de démonstration : <b>${esc(state.accounts[role].name)}</b>. Vous pouvez entrer directement, sans mot de passe réel.</span></div>
    </div>
  </div></div>`;
}

function otp() {
  return `<div class="screen flat"><div class="auth">
    <div class="auth-bg"></div>
    <div class="row between">
      <button class="iconbtn sm plain" data-authgo="login">${icon("arrowLeft", 19, "rtl-flip")}</button>
      <button class="iconbtn sm plain" data-sheet="lang">${icon("globe", 19)}</button>
    </div>
    <div class="mt-32">
      <div class="h1">Vérifiez votre numéro</div>
      <p class="auth-sub">Code envoyé au <b style="color:var(--text)">${esc(state.accounts[role].phone)}</b>. En démo, utilisez <b style="color:var(--accent)">2 4 8 1</b>.</p>
    </div>
    <div class="otp-row mt-32" id="otp-row">
      ${[0, 1, 2, 3].map((i) => `<input class="otp-box" inputmode="numeric" maxlength="1" data-otp="${i}" value="${["2", "4", "8", "1"][i]}">`).join("")}
    </div>
    <button class="btn block lg mt-24" data-verify>Vérifier et continuer</button>
    <div class="center mt-16"><button class="small muted" data-resend>Renvoyer le code dans <b id="otp-timer" style="color:var(--text)">00:30</b></button></div>
    <div class="auth-foot">La connexion par SMS est simulée dans ce prototype.</div>
  </div></div>`;
}

function progress(n) {
  return `<div class="auth-step">${[1, 2, 3].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</div>`;
}

function signupStep1() {
  return `<div class="screen flat"><div class="auth">
    <div class="auth-bg"></div>
    <div class="row between">
      <button class="iconbtn sm plain" data-authgo="login">${icon("arrowLeft", 19, "rtl-flip")}</button>
      <span class="role-pill">${icon(role === "brand" ? "briefcase" : "sparkles", 12)} ${roleLabel()}</span>
    </div>
    ${progress(1)}
    <div class="mt-24"><div class="h1">Créer un compte</div><p class="auth-sub">Quelques informations pour démarrer.</p></div>
    <div class="stack gap-12 mt-24">
      <div class="field"><label>Nom complet</label><input id="su-name" class="input" placeholder="Ex. Sofia Ben Ammar" value="${esc(signup.name)}"></div>
      <div class="field"><label>Adresse email</label><input id="su-email" class="input" type="email" placeholder="vous@exemple.tn" value="${esc(signup.email)}"></div>
      <div class="field"><label>Ville</label><input id="su-city" class="input" value="${esc(signup.city)}"></div>
      <div class="field"><label>Mot de passe</label><input id="su-pass" class="input" type="password" placeholder="8 caractères minimum">
        <div class="row gap-4 mt-6" id="su-bars">${[0, 1, 2, 3].map(() => `<i style="height:4px;flex:1;border-radius:3px;background:var(--line)"></i>`).join("")}</div>
        <div class="tiny faint mt-4" id="su-pwlabel">${t("auth.pwHint")}</div>
      </div>
      <button class="btn block lg mt-8" data-su-next>Continuer</button>
    </div>
    <div class="auth-foot">Vos données sont chiffrées et jamais revendues (démo).</div>
  </div></div>`;
}

function signupStep2() {
  const isBrand = role === "brand";
  return `<div class="screen flat"><div class="auth">
    <div class="auth-bg"></div>
    <div class="row between">
      <button class="iconbtn sm plain" data-authgo="signup">${icon("arrowLeft", 19, "rtl-flip")}</button>
      <span class="role-pill">${icon(isBrand ? "briefcase" : "sparkles", 12)} ${roleLabel()}</span>
    </div>
    ${progress(2)}
    <div class="mt-24">
      <div class="h1">${isBrand ? "Votre entreprise" : "Vos comptes sociaux"}</div>
      <p class="auth-sub">${isBrand ? "Ces informations servent à obtenir le badge « Entreprise vérifiée »." : "Ils permettront de vérifier votre audience et d'obtenir le badge « Vérifié »."}</p>
    </div>
    <div class="stack gap-12 mt-24">
      ${isBrand ? `
        <div class="field"><label>Nom de la marque</label><input id="su-company" class="input" value="${esc(signup.company)}" placeholder="Maison Délice"></div>
        <div class="field"><label>Secteur</label><div class="select-wrap"><select class="select"><option>Restauration</option><option>Beauté</option><option>Mode</option><option>Sport</option><option>Tech</option><option>Voyage</option><option>Autre</option></select></div></div>
        <div class="grid2">
          <div class="field"><label>Matricule fiscal</label><input class="input" placeholder="Optionnel"></div>
          <div class="field"><label>Site web</label><input class="input" placeholder="marque.tn"></div>
        </div>
        <label class="upload"><input type="file" class="hidden"><span style="color:var(--accent)">${icon("upload", 20)}</span><span>Registre de commerce / logo (optionnel)</span></label>` : `
        <div class="field"><label>Instagram</label><input id="su-insta" class="input" placeholder="@votre.compte"></div>
        <div class="field"><label>TikTok</label><input class="input" placeholder="@votre.compte"></div>
        <div class="field"><label>YouTube</label><input class="input" placeholder="Chaîne YouTube (optionnel)"></div>
        <label class="upload"><input type="file" class="hidden"><span style="color:var(--accent)">${icon("camera", 20)}</span><span>Pièce d'identité — recto/verso (mock)</span></label>`}
      <label class="row gap-10 mt-4 small muted" style="align-items:flex-start">
        <span class="switch on" style="margin-top:1px"></span>
        <span>J'accepte les conditions d'utilisation, la politique de confidentialité et la mention des contenus sponsorisés.</span>
      </label>
      <button class="btn block lg" data-su-submit>Envoyer pour vérification</button>
    </div>
    <div class="auth-foot">Vérification sous 48 h ouvrées. Vous pouvez explorer la plateforme en attendant.</div>
  </div></div>`;
}

function verifyStep() {
  return `<div class="screen flat"><div class="auth">
    <div class="auth-bg"></div>
    <div class="row between">${brandmark()}</div>
    ${progress(3)}
    <div class="mt-32 center">
      <div style="width:86px;height:86px;border-radius:50%;margin:0 auto;display:flex;align-items:center;justify-content:center;background:rgba(52,211,153,.12);border:1px solid rgba(52,211,153,.3);color:var(--ok)">${icon("checkCircle", 42)}</div>
      <div class="h1 mt-20">Dossier envoyé</div>
      <p class="auth-sub" style="margin-left:auto;margin-right:auto">${tf("auth.thanks", { name: esc(signup.name || "—"), kind: t(role === "brand" ? "auth.brand" : "auth.profile") })}</p>
      <div class="card tight mt-24" style="text-align:start">
        <div class="row between"><span class="small muted">Statut de vérification</span><span class="pill amber"><i class="dot"></i>En attente</span></div>
        <div class="row between mt-8"><span class="small muted">Badge visé</span><b class="small">${role === "brand" ? "Entreprise vérifiée" : "Profil vérifié"}</b></div>
      </div>
      <button class="btn block lg mt-20" data-enter>Explorer la plateforme</button>
      <button class="btn plain block" data-authgo="landing">Revenir à l'accueil</button>
    </div>
    <div class="auth-foot">Admin démo : vous pouvez approuver ce dossier dans l'espace Administration.</div>
  </div></div>`;
}

// Connexion Google simulée : compte → mot de passe → code de sécurité Gmail
function googleSheet() {
  const acc = state.accounts[role];
  const gmail = acc.google || acc.email;
  const CODE = "508214";
  let step = "account";

  openSheet({
    title: "Connexion Google",
    body: `<div id="g-body"></div>`,
    foot: `<div class="row gap-8" style="flex:1" id="g-foot"></div>`,
    onMount: (close, root) => {
      const bind = () => {
        root.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", close));
        if (step === "account") {
          root.querySelector("#g-next")?.addEventListener("click", () => { step = "password"; paint(); });
          root.querySelector("#g-other")?.addEventListener("click", () => toast("Sélection d'un autre compte simulée", "info"));
          return;
        }
        if (step === "password") {
          root.querySelector("#g-back")?.addEventListener("click", () => { step = "account"; paint(); });
          root.querySelector("#g-forgot")?.addEventListener("click", () => toast("Lien de récupération envoyé à Gmail (démo)", "info"));
          root.querySelector("#g-next")?.addEventListener("click", () => {
            const pw = root.querySelector("#g-pass")?.value || "";
            if (pw !== "demo2026") return toast("Mot de passe incorrect (démo : demo2026)", "error");
            step = "code";
            paint();
          });
          return;
        }
        const inputs = [...root.querySelectorAll("[data-gotp]")];
        inputs.forEach((inp, i) => {
          inp.addEventListener("input", () => {
            inp.value = inp.value.replace(/\D/g, "").slice(0, 1);
            if (inp.value && inputs[i + 1]) inputs[i + 1].focus();
          });
          inp.addEventListener("keydown", (e) => {
            if (e.key === "Backspace" && !inp.value && inputs[i - 1]) inputs[i - 1].focus();
          });
        });
        root.querySelector("#g-back")?.addEventListener("click", () => { step = "password"; paint(); });
        root.querySelector("#g-resend")?.addEventListener("click", () => toast("Nouveau code Gmail envoyé : 508214", "info"));
        const timerEl = root.querySelector("#g-timer");
        if (timerEl) {
          let s = 30;
          const tick = setInterval(() => {
            if (!document.body.contains(timerEl)) return clearInterval(tick);
            s = Math.max(0, s - 1);
            timerEl.textContent = "00:" + String(s).padStart(2, "0");
            if (s === 0) clearInterval(tick);
          }, 1000);
        }
        root.querySelector("#g-verify")?.addEventListener("click", () => {
          const code = inputs.map((i) => i.value).join("");
          if (code !== CODE) return toast("Code de sécurité incorrect", "error");
          close();
          chooseRole(role);
          state.account.google = gmail;
          state.account.googleVerified = true;
          save();
          go(homeFor(role));
          toast("Compte Google vérifié · connexion réussie", "success");
        });
      };

      const paint = () => {
        const body = root.querySelector("#g-body");
        const foot = root.querySelector("#g-foot");
        if (step === "account") {
          body.innerHTML = `<div class="card tight">
              <div class="row gap-10">
                <span class="avatar sm" style="background:#fff;color:#111;font-weight:900;border-radius:50%">G</span>
                <div class="grow"><div class="h4">Choisir un compte</div><div class="tiny faint">pour continuer vers KollabHub</div></div>
                <span class="pill green"><i class="dot"></i>Gmail sécurisé</span>
              </div>
              <button class="listrow mt-10" style="border:1px solid var(--accent);border-radius:12px;background:var(--surface)" id="g-account">
                <span class="avatar sm g3">${esc(acc.initials)}</span>
                <span class="grow"><span class="h4" style="display:block">${esc(acc.name)}</span><span class="tiny faint">${esc(gmail)}</span></span>
                <span style="color:var(--accent);display:inline-flex">${icon("checkCircle", 18)}</span>
              </button>
              <button class="tiny mt-10" style="color:var(--muted);font-weight:600" id="g-other">Utiliser un autre compte</button>
            </div>
            <div class="notice mt-12"><span class="notice-ic">${icon("shieldCheck", 16)}</span><span>Vos identifiants Google ne sont jamais partagés. Seuls votre nom et votre adresse vérifiée sont utilisés.</span></div>`;
          foot.innerHTML = `<button class="btn ghost grow" data-close>Annuler</button><button class="btn grow" id="g-next">${icon("arrowRight", 15, "rtl-flip")} Continuer</button>`;
        } else if (step === "password") {
          body.innerHTML = `<div class="row gap-10 mb-12">
              <span class="avatar sm" style="background:#fff;color:#111;font-weight:900;border-radius:50%">G</span>
              <div><div class="h4">${esc(gmail)}</div><div class="tiny faint">Espace Google · mot de passe</div></div>
            </div>
            <div class="field"><label>Mot de passe Google</label><input id="g-pass" class="input" type="password" value="demo2026" autocomplete="current-password"></div>
            <div class="row between mt-8"><button class="tiny" id="g-forgot" style="color:var(--accent);font-weight:700">Mot de passe oublié ?</button><span class="tiny faint">${icon("lock", 10)} chiffré</span></div>
            <div class="notice mt-12"><span class="notice-ic">${icon("info", 16)}</span><span><span>Démonstration : utilisez le mot de passe</span> <b>demo2026</b> — <span>Aucune vérification réelle n'est effectuée.</span></span></div>`;
          foot.innerHTML = `<button class="btn ghost grow" id="g-back">${icon("arrowLeft", 15, "rtl-flip")} Retour</button><button class="btn grow" id="g-next">Se connecter</button>`;
        } else {
          body.innerHTML = `<div class="notice mb-14"><span class="notice-ic">${icon("mail", 16)}</span><span><span>Code de sécurité envoyé à</span> <b>${esc(gmail)}</b> — <span>Démo :</span> <b>508 214</b></span></div>
            <div class="otp-row" id="g-otp">${["5", "0", "8", "2", "1", "4"].map((v, i) => `<input class="otp-box" inputmode="numeric" maxlength="1" data-gotp="${i}" value="${v}" aria-label="Chiffre ${i + 1}">`).join("")}</div>
            <div class="row between mt-12"><button class="tiny" id="g-resend" style="color:var(--accent);font-weight:700">Renvoyer le code</button><span class="tiny faint" id="g-timer">00:30</span></div>
            <div class="tiny faint mt-10" style="display:flex;align-items:center;gap:5px">${icon("shieldCheck", 12)} Double authentification Gmail · vérification en 2 étapes</div>`;
          foot.innerHTML = `<button class="btn ghost grow" id="g-back">${icon("arrowLeft", 15, "rtl-flip")} Retour</button><button class="btn grow" id="g-verify">${icon("check", 15)} Vérifier</button>`;
        }
        applyTranslations(root);
        bind();
      };

      paint();
    },
  });
}

export function mount() {
  const root = document.querySelector(".screen");
  if (!root) return;

  root.querySelectorAll("[data-sheet='lang']").forEach((b) => b.addEventListener("click", () => {
    import("../sheets.js").then(({ langSheet }) => langSheet());
  }));

  root.querySelectorAll("[data-authrole]").forEach((b) => b.addEventListener("click", () => {
    role = b.dataset.authrole;
    if (role === "admin") {
      chooseRole("admin");
      go("dashboard");
      toast("Back-office — session administratrice", "info");
      return;
    }
    step = "login";
    rerender();
  }));

  root.querySelectorAll("[data-authgo]").forEach((b) => b.addEventListener("click", () => {
    step = b.dataset.authgo;
    rerender();
  }));

  root.querySelectorAll("[data-method]").forEach((b) => b.addEventListener("click", () => {
    method = b.dataset.method;
    rerender();
  }));

  root.querySelector("[data-forgot]")?.addEventListener("click", () => toast("Un lien de réinitialisation a été envoyé (simulation)", "info"));
  root.querySelector("[data-resend]")?.addEventListener("click", () => toast("Code renvoyé : 2481", "info"));

  root.querySelector("[data-login]")?.addEventListener("click", () => {
    const email = root.querySelector("#lg-email")?.value.trim();
    const pass = root.querySelector("#lg-pass")?.value || "";
    if (!email) return toast("Entrez votre email", "warn");
    if (!pass) return toast("Entrez votre mot de passe", "warn");
    chooseRole(role);
    state.account.email = email;
    go(homeFor(role));
    toast("Bienvenue " + state.account.name.split(" ")[0] + " !", "success");
  });

  root.querySelector("[data-google]")?.addEventListener("click", () => googleSheet());

  root.querySelector("[data-verify]")?.addEventListener("click", () => {
    chooseRole(role);
    go(homeFor(role));
    toast("Numéro vérifié · connexion réussie", "success");
  });

  const otpInputs = [...root.querySelectorAll("[data-otp]")];
  otpInputs.forEach((inp, i) => {
    inp.addEventListener("input", () => {
      inp.value = inp.value.replace(/\D/g, "").slice(0, 1);
      if (inp.value && otpInputs[i + 1]) otpInputs[i + 1].focus();
    });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !inp.value && otpInputs[i - 1]) otpInputs[i - 1].focus();
    });
  });

  root.querySelector("#su-pass")?.addEventListener("input", (e) => {
    const pw = e.target.value;
    const score = [pw.length >= 8, /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
    const color = score <= 1 ? "var(--danger)" : score === 2 ? "var(--warn)" : "var(--ok)";
    const labelKey = score <= 1 ? "auth.pwWeak" : score === 2 ? "auth.pwMedium" : "auth.pwStrong";
    root.querySelectorAll("#su-bars i").forEach((bar, i) => {
      bar.style.background = i < Math.max(1, score) ? color : "var(--line)";
    });
    const lbl = root.querySelector("#su-pwlabel");
    if (lbl) lbl.textContent = pw ? t(labelKey) : t("auth.pwHint");
  });

  root.querySelector("[data-su-next]")?.addEventListener("click", () => {
    const name = root.querySelector("#su-name")?.value.trim();
    const email = root.querySelector("#su-email")?.value.trim();
    const pass = root.querySelector("#su-pass")?.value || "";
    if (!name) return toast("Indiquez votre nom", "warn");
    if (!email || !email.includes("@")) return toast("Email invalide", "warn");
    if (pass.length < 8) return toast("Mot de passe : 8 caractères minimum", "warn");
    signup.name = name; signup.email = email;
    signup.city = root.querySelector("#su-city")?.value.trim() || "Tunis";
    step = "signup2";
    rerender();
  });

  root.querySelector("[data-su-submit]")?.addEventListener("click", () => {
    if (role === "brand") signup.company = root.querySelector("#su-company")?.value.trim() || "Ma marque";
    step = "verify";
    rerender();
  });

  root.querySelector("[data-enter]")?.addEventListener("click", () => {
    chooseRole(role);
    go(homeFor(role));
    toast("Compte créé · badge en attente de validation", "success");
  });

  // compte à rebours OTP
  const timer = root.querySelector("#otp-timer");
  if (timer) {
    let s = 30;
    const id = setInterval(() => {
      if (!document.body.contains(timer)) return clearInterval(id);
      s = Math.max(0, s - 1);
      timer.textContent = "00:" + String(s).padStart(2, "0");
      if (s === 0) clearInterval(id);
    }, 1000);
  }
}
