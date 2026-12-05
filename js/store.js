// ------------------------------------------------------------
// État applicatif + règles métier simulées
// ------------------------------------------------------------
import * as seed from "./data.js";

const KEY = "kollabhub.state.v1";
const clone = (o) => JSON.parse(JSON.stringify(o));

function buildThreads() {
  const out = {};
  let i = 0;
  for (const [offerId, list] of Object.entries(seed.threads)) {
    out[offerId] = list.map(([sender, at, text]) => ({
      id: `m${++i}`,
      sender,
      at,
      text,
      type: "text",
      read: true,
    }));
  }
  // messages volontairement non lus pour la démo
  const markLast = (offerId, sender) => {
    const arr = out[offerId] || [];
    for (let k = arr.length - 1; k >= 0; k--) {
      if (arr[k].sender === sender) { arr[k].read = false; break; }
    }
  };
  markLast("o1", "influencer");
  markLast("o5", "brand");
  markLast("o5", "brand");
  markLast("o9", "brand");
  return out;
}

function initialState() {
  const st = {
    role: null,
    lang: "fr",
    theme: "dark",
    accounts: clone(seed.accounts),
    account: null,
    brands: clone(seed.brands),
    influencers: clone(seed.influencers),
    offers: clone(seed.offers),
    reviews: clone(seed.reviews),
    notifications: clone(seed.notifications),
    threads: buildThreads(),
    admin: clone(seed.admin),
    wallet: clone(seed.wallet),
    invoices: clone(seed.invoices),
    favorites: ["inf5"],
    compare: [],
    published: ["o10"],
    brandProfile: clone(seed.brandProfile),
    prefs: { push: true, email: true, autoRelease: 7, incognito: false, twofa: true, passwordChangedAt: "2026-09-02" },
    signup: null,
  };
  st.wallet.pending = 396;
  return st;
}

function migrate(st) {
  st.published ||= ["o10"];
  st.prefs ||= {};
  if (st.prefs.twofa === undefined) st.prefs.twofa = true;
  if (!st.prefs.passwordChangedAt) st.prefs.passwordChangedAt = "2026-09-02";
  for (const role of Object.keys(seed.accounts)) {
    const acc = st.accounts?.[role];
    if (acc && !acc.google) acc.google = seed.accounts[role].google;
  }
  for (const v of st.admin?.verifQueue || []) {
    const s = seed.admin.verifQueue.find((x) => x.id === v.id);
    if (s) {
      v.email ??= s.email;
      v.googleEmail ??= s.googleEmail;
      v.networks ??= s.networks;
    }
  }
  return st;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1) return migrate(parsed);
    }
  } catch (e) { /* ignore */ }
  const st = initialState();
  st.version = 1;
  return st;
}

export const state = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* quota */ }
}

export function resetDemo() {
  try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  location.reload();
}

// ---------------- Helpers ----------------
export const infById = (id) => state.influencers.find((i) => i.id === id);
export const brandById = (id) => state.brands.find((b) => b.id === id);
export const offerById = (id) => state.offers.find((o) => o.id === id);
export const reviewById = (id) => state.reviews.find((r) => r.id === id);
export const myInfId = () => "inf1";
export const myBrandId = () => "b1";
export const mySide = () => (state.role === "brand" ? "brand" : state.role === "influencer" ? "influencer" : "admin");
export const myAccount = () => (state.account ? state.account : state.accounts[state.role || "brand"]);
export const totalFollowers = (inf) => (inf.followers.instagram || 0) + (inf.followers.tiktok || 0) + (inf.followers.youtube || 0);
export const isMyInfluenceur = (infId) => state.role === "influencer" && infId === myInfId();
export const commissionRate = () => state.admin.commission;
export const netAmount = (price) => Math.round(price * (1 - commissionRate()) * 100) / 100;
export const feeAmount = (price) => Math.round(price * commissionRate() * 100) / 100;

export const threadFor = (offerId) => {
  if (!state.threads[offerId]) state.threads[offerId] = [];
  return state.threads[offerId];
};

export const unreadInThread = (offerId, side = mySide()) =>
  threadFor(offerId).filter((m) => m.sender !== "system" && m.sender !== side && !m.read).length;

export const totalUnreadThreads = () => {
  const side = mySide();
  if (side === "admin") return 0;
  return state.offers.reduce((n, o) => n + (unreadInThread(o.id, side) > 0 ? 1 : 0), 0);
};

export const unreadMessages = () => {
  const side = mySide();
  if (side === "admin") return 0;
  return state.offers.reduce((n, o) => n + unreadInThread(o.id, side), 0);
};

export const notifUnread = (role = state.role) =>
  state.notifications.filter((n) => n.role === role && !n.read).length;

// ---------------- Notifications ----------------
export function addNotification(role, kind, title, body) {
  state.notifications.unshift({
    id: "n" + Date.now() + Math.floor(Math.random() * 1000),
    role, kind, title, body, at: new Date().toISOString(), read: false,
  });
  save();
}

export function markNotifsRead(role = state.role) {
  state.notifications.forEach((n) => { if (n.role === role) n.read = true; });
  save();
}

// ---------------- Session ----------------
export function chooseRole(role) {
  state.role = role;
  state.account = clone(state.accounts[role]);
  save();
}

export function logout() {
  state.role = null;
  state.account = null;
  save();
}

export function setLang(lang) {
  state.lang = lang;
  save();
}

export function setTheme(theme) {
  state.theme = theme;
  save();
}

// ---------------- Messages ----------------
const HOUR = 3600000;

export function sendMessage(offerId, text, opts = {}) {
  const side = mySide();
  if (side === "admin") return;
  const arr = threadFor(offerId);
  arr.push({
    id: "m" + Date.now(),
    sender: side,
    at: new Date().toISOString(),
    text,
    type: opts.type || "text",
    meta: opts.meta || null,
    read: false,
  });
  const offer = offerById(offerId);
  if (offer) offer.updatedAt = new Date().toISOString();
  addNotification(side === "brand" ? "influencer" : "brand", "message",
    "Nouveau message", `${side === "brand" ? "Une marque" : "Un influenceur"} vous a envoyé un message.`);
  save();
}

export function markThreadRead(offerId, side = mySide()) {
  let changed = false;
  threadFor(offerId).forEach((m) => {
    if (m.sender !== side && m.sender !== "system" && !m.read) { m.read = true; changed = true; }
  });
  if (changed) save();
}

function systemMsg(offerId, text) {
  threadFor(offerId).push({
    id: "s" + Date.now() + Math.floor(Math.random() * 100),
    sender: "system",
    at: new Date().toISOString(),
    text,
    type: "system",
    read: true,
  });
}

// ---------------- Offres ----------------
export function createOffer(data) {
  const id = "o" + Date.now().toString().slice(-6);
  const inf = infById(data.infId);
  const offer = {
    id,
    brandId: myBrandId(),
    infId: data.infId,
    title: data.title || "Nouvelle collaboration",
    price: Number(data.price) || inf.priceFrom,
    deadline: data.deadline,
    status: "pending",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    brief: {
      objective: data.objective || "",
      tone: data.tone || "",
      mustInclude: data.mustInclude || "",
      hashtags: (data.hashtags || "").split(",").map((h) => h.trim()).filter(Boolean),
      attachments: data.attachments || [],
    },
    deliverables: data.deliverables || [["Reel", 1]],
    negotiation: null,
    payment: null,
    deliverable: { status: "pending", link: "", note: "", at: null },
    review: null,
    events: [["Créée", new Date().toISOString(), "brand"]],
    unreadForBrand: false,
  };
  state.offers.unshift(offer);
  const arr = threadFor(id);
  arr.push({
    id: "s" + Date.now(),
    sender: "system",
    at: offer.createdAt,
    text: "Nouvelle offre reçue · en attente de la réponse de l'influenceur",
    type: "system",
    read: true,
  });
  arr.push({
    id: "m" + Date.now(),
    sender: "brand",
    at: offer.createdAt,
    text: data.message || `Bonjour ${inf.name.split(" ")[0]} ! Voici notre proposition : ${offer.title}. Le brief complet est dans l'offre, dites-moi ce que vous en pensez.`,
    type: "text",
    read: false,
  });
  addNotification("influencer", "offer", "Nouvelle offre — " + brandById(myBrandId()).name,
    `${offer.title} · ${offer.price} TND · réponse souhaitée sous 48 h.`);
  offer.updatedAt = new Date().toISOString();
  save();
  return id;
}

export function acceptOffer(id, by = mySide()) {
  const o = offerById(id);
  if (!o) return;
  if (o.status === "negotiating" && o.negotiation) {
    if (o.negotiation.price) o.price = o.negotiation.price;
    if (o.negotiation.deadline) o.deadline = o.negotiation.deadline;
  }
  o.status = "accepted";
  o.updatedAt = new Date().toISOString();
  o.events.push([by === "brand" ? "Contre-proposition acceptée" : "Acceptée", o.updatedAt, by]);
  systemMsg(id, "Offre acceptée · événement ajouté au calendrier de " + infById(o.infId).name + " · en attente du paiement de la marque");
  addNotification("brand", "offer", "Offre acceptée", `${infById(o.infId).name} a accepté « ${o.title} ». Le paiement est requis pour démarrer.`);
  save();
}

export function refuseOffer(id, by = mySide(), reason = "") {
  const o = offerById(id);
  if (!o) return;
  o.status = "cancelled";
  o.updatedAt = new Date().toISOString();
  o.events.push(["Refusée", o.updatedAt, by]);
  systemMsg(id, "Offre refusée" + (reason ? " · motif : " + reason : ""));
  addNotification(by === "brand" ? "influencer" : "brand", "offer", "Offre refusée",
    `« ${o.title} » a été refusée.`);
  save();
}

export function counterOffer(id, { price, deadline, note }, by = mySide()) {
  const o = offerById(id);
  if (!o) return;
  o.status = "negotiating";
  o.negotiation = { price: Number(price) || o.price, deadline, by, note, at: new Date().toISOString() };
  o.updatedAt = new Date().toISOString();
  o.events.push(["Contre-offre " + (by === "influencer" ? "de l'influenceur" : "de la marque"), o.updatedAt, by]);
  systemMsg(id, `Contre-offre envoyée : ${Number(price) || o.price} TND` + (note ? " · " + note : ""));
  addNotification(by === "influencer" ? "brand" : "influencer", "offer", "Nouvelle contre-offre",
    `${by === "influencer" ? infById(o.infId).name : brandById(o.brandId).name} propose ${Number(price) || o.price} TND.`);
  save();
}

export function payOffer(id, { method, provider, verified = false }) {
  const o = offerById(id);
  if (!o) return;
  const fee = feeAmount(o.price);
  o.payment = {
    id: "pay" + Date.now().toString().slice(-5),
    amount: o.price,
    commission: commissionRate(),
    method,
    provider,
    status: "held",
    verified: Boolean(verified),
    paidAt: new Date().toISOString(),
  };
  o.status = "in_progress";
  o.updatedAt = new Date().toISOString();
  o.events.push(["Paiement en séquestre", o.updatedAt, "brand"]);
  if (verified) o.events.push(["Paiement vérifié par code", o.updatedAt, "system"]);
  systemMsg(id, `Paiement de ${o.price} TND bloqué en séquestre · libération après validation (commission ${Math.round(commissionRate() * 100)} % : ${fee} TND)`);
  if (o.infId === myInfId()) {
    state.wallet.pending += Math.round((o.price - fee) * 100) / 100;
  }
  addNotification("influencer", "payment", "Paiement sécurisé",
    `${o.price} TND bloqués en séquestre pour « ${o.title} ».`);
  save();
}

export function submitDelivery(id, { link, note }) {
  const o = offerById(id);
  if (!o) return;
  o.deliverable = { status: "submitted", link, note, at: new Date().toISOString() };
  o.status = "delivered";
  o.updatedAt = new Date().toISOString();
  o.events.push(["Livrable remis", o.updatedAt, "influencer"]);
  systemMsg(id, "Livrable remis · en attente de validation de la marque");
  addNotification("brand", "deliverable", "Livrable à valider",
    `${infById(o.infId).name} a remis son travail pour « ${o.title} ».`);
  save();
}

export function requestChanges(id, comment) {
  const o = offerById(id);
  if (!o) return;
  o.deliverable.status = "changes_requested";
  o.deliverable.feedback = comment;
  o.status = "in_progress";
  o.updatedAt = new Date().toISOString();
  o.events.push(["Modification demandée", o.updatedAt, "brand"]);
  systemMsg(id, "Modification demandée par la marque" + (comment ? " : " + comment : ""));
  addNotification("influencer", "deliverable", "Modification demandée",
    `La marque a demandé une reprise sur « ${o.title} ».`);
  save();
}

export function validateDelivery(id) {
  const o = offerById(id);
  if (!o) return;
  const wasHeld = o.payment && o.payment.status === "held";
  o.deliverable.status = "approved";
  o.status = "completed";
  o.updatedAt = new Date().toISOString();
  o.events.push(["Validée", o.updatedAt, "brand"]);
  if (o.payment) {
    o.payment.status = "released";
    o.payment.releasedAt = o.updatedAt;
    o.events.push(["Fonds libérés", o.updatedAt, "system"]);
  }
  const net = netAmount(o.price);
  if (o.infId === myInfId()) {
    if (wasHeld) state.wallet.pending = Math.max(0, state.wallet.pending - net);
    state.wallet.available += net;
    state.wallet.lifetime += net;
    state.wallet.transactions.unshift({ id: "t" + Date.now(), label: o.title + " — " + brandById(o.brandId).name, amount: net, at: o.updatedAt, type: "in" });
  }
  state.invoices.unshift({
    id: "INV-2026-" + String(Math.floor(1000 + Math.random() * 8999)),
    offerId: o.id, amount: o.price, fee: feeAmount(o.price), net, at: o.updatedAt, status: "payée",
  });
  systemMsg(id, `Validée · ${net} TND libérés au portefeuille de ${infById(o.infId).name}`);
  addNotification("influencer", "payment", "Paiement reçu",
    `${net} TND libérés pour « ${o.title} ». Disponibles dans votre portefeuille.`);
  addNotification("brand", "review", "Laissez votre avis",
    `La collaboration « ${o.title} » est terminée. Notez votre expérience.`);
  save();
}

export function openDispute(id, reason, by = mySide()) {
  const o = offerById(id);
  if (!o) return;
  o.status = "dispute";
  o.dispute = { by, reason, at: new Date().toISOString(), status: "open" };
  o.updatedAt = new Date().toISOString();
  o.events.push(["Litige ouvert", o.updatedAt, by]);
  systemMsg(id, "Litige ouvert · l'administrateur KollabHub examine le dossier");
  addNotification(by === "brand" ? "influencer" : "brand", "dispute", "Litige ouvert",
    `Un litige a été ouvert sur « ${o.title} ». Les fonds restent bloqués.`);
  addNotification("admin", "dispute", "Nouveau litige",
    `${brandById(o.brandId).name} vs ${infById(o.infId).name} · ${o.payment ? o.payment.amount : o.price} TND.`);
  save();
}

export function resolveDispute(id, decision, note) {
  const o = offerById(id);
  if (!o) return;
  o.dispute.status = "resolved";
  o.dispute.decision = decision;
  o.dispute.resolution = note;
  o.updatedAt = new Date().toISOString();
  if (decision === "release") {
    if (o.payment) { o.payment.status = "released"; o.payment.releasedAt = o.updatedAt; }
    o.status = "completed";
    o.deliverable.status = "approved";
    o.events.push(["Litige résolu — fonds libérés", o.updatedAt, "admin"]);
    systemMsg(id, "Litige résolu par l'administration · fonds libérés à l'influenceur");
  } else {
    if (o.payment) { o.payment.status = "refunded"; }
    o.status = "cancelled";
    o.events.push(["Litige résolu — remboursement", o.updatedAt, "admin"]);
    systemMsg(id, "Litige résolu par l'administration · paiement remboursé à la marque");
  }
  addNotification("brand", "dispute", "Litige résolu", `Décision : ${decision === "release" ? "fonds libérés" : "remboursement"}.`);
  addNotification("influencer", "dispute", "Litige résolu", `Décision : ${decision === "release" ? "fonds libérés" : "remboursement"}.`);
  save();
}

// ---------------- Avis ----------------
export function addReview(offerId, stars, text) {
  const o = offerById(offerId);
  if (!o) return;
  const inf = infById(o.infId);
  const review = {
    id: "r" + Date.now(),
    infId: o.infId,
    offerId,
    brandId: o.brandId,
    brandName: brandById(o.brandId).name,
    stars: Number(stars),
    at: new Date().toISOString(),
    text,
    reply: null,
  };
  state.reviews.unshift(review);
  o.review = review;
  o.updatedAt = new Date().toISOString();
  inf.reviewsCount += 1;
  inf.rating = Math.round(((inf.rating * (inf.reviewsCount - 1) + review.stars) / inf.reviewsCount) * 10) / 10;
  addNotification("influencer", "review", "Nouvel avis",
    `${review.brandName} a laissé ${review.stars}★ sur « ${o.title} ».`);
  save();
}

export function replyReview(reviewId, text) {
  const r = reviewById(reviewId);
  if (!r) return;
  r.reply = text;
  addNotification("brand", "review", "Réponse à votre avis",
    `${infById(r.infId).name} a répondu à votre avis.`);
  save();
}

// ---------------- Favoris / comparaison ----------------
export function toggleFavorite(infId) {
  const i = state.favorites.indexOf(infId);
  if (i >= 0) state.favorites.splice(i, 1);
  else state.favorites.push(infId);
  save();
  return i < 0;
}

export function setPublished(offerId, on) {
  state.published ||= [];
  const i = state.published.indexOf(offerId);
  if (on && i < 0) state.published.push(offerId);
  if (!on && i >= 0) state.published.splice(i, 1);
  save();
}

export const isPublished = (offerId) => (state.published || []).includes(offerId);

export function toggleCompare(infId) {
  const i = state.compare.indexOf(infId);
  if (i >= 0) { state.compare.splice(i, 1); save(); return true; }
  if (state.compare.length >= 3) return false;
  state.compare.push(infId);
  save();
  return true;
}

// ---------------- Portefeuille ----------------
export function withdraw(amount, method = "e-Dinar") {
  const a = Math.round(Number(amount) * 100) / 100;
  if (!a || a < state.wallet.minWithdraw || a > state.wallet.available) return false;
  state.wallet.available = Math.round((state.wallet.available - a) * 100) / 100;
  state.wallet.withdrawals.unshift({ id: "w" + Date.now(), amount: a, at: new Date().toISOString(), method, status: "En cours" });
  state.wallet.transactions.unshift({ id: "t" + Date.now(), label: "Retrait vers " + method, amount: -a, at: new Date().toISOString(), type: "out" });
  save();
  return true;
}

// ---------------- Administration ----------------
export function processVerification(id, decision) {
  const v = state.admin.verifQueue.find((x) => x.id === id);
  if (!v) return;
  v.status = decision === "approve" ? "approved" : "rejected";
  v.decidedAt = new Date().toISOString();
  v.decidedBy = "Yasmine Cherif";
  if (decision === "approve") {
    if (v.type === "influencer") {
      const inf = infById(v.refId);
      if (inf) { inf.verified = true; inf.verifiedAt = new Date().toISOString().slice(0, 10); }
    } else {
      const b = brandById(v.refId);
      if (b) b.verified = true;
    }
  }
  addNotification("admin", "verification", decision === "approve" ? "Profil validé" : "Profil refusé",
    `${v.name} · ${decision === "approve" ? "badge attribué" : "notification envoyée"}.`);
  save();
}

export function processModeration(id, decision) {
  const m = state.admin.moderation.find((x) => x.id === id);
  if (!m) return;
  m.status = decision;
  save();
}

export function setCommission(value) {
  state.admin.commission = Math.min(0.25, Math.max(0.05, Number(value)));
  save();
}

export function updateInfluencer(infId, patch) {
  const inf = infById(infId);
  if (!inf) return;
  Object.assign(inf, patch);
  save();
}

export function updateBrandProfile(patch) {
  Object.assign(state.brandProfile, patch);
  save();
}

// ---------------- Statistiques dérivées ----------------
export function offersForSide() {
  if (state.role === "brand") return state.offers.filter((o) => o.brandId === myBrandId());
  if (state.role === "influencer") return state.offers.filter((o) => o.infId === myInfId());
  return state.offers;
}

export function brandStats() {
  const list = state.offers.filter((o) => o.brandId === myBrandId());
  const spent = list.filter((o) => o.payment && o.payment.status !== "refunded").reduce((s, o) => s + o.payment.amount, 0);
  return {
    active: list.filter((o) => ["accepted", "in_progress", "delivered", "negotiating"].includes(o.status)).length,
    completed: list.filter((o) => o.status === "completed").length,
    spent,
    pending: list.filter((o) => o.payment && o.payment.status === "held").reduce((s, o) => s + o.payment.amount, 0),
    total: list.length,
  };
}

export function influencerStats() {
  const list = state.offers.filter((o) => o.infId === myInfId());
  return {
    active: list.filter((o) => ["accepted", "in_progress", "delivered"].includes(o.status)).length,
    incoming: list.filter((o) => o.status === "pending").length,
    completed: list.filter((o) => o.status === "completed").length,
    available: state.wallet.available,
    pending: state.wallet.pending,
  };
}
