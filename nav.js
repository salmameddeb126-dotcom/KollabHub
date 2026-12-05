// Mini-routeur interne (pile d'écrans)
export const router = {
  current: { name: "feed", params: {} },
  stack: [],
  renderFn: null,
};

export function setRenderer(fn) { router.renderFn = fn; }
export function rerender() { router.renderFn?.(); }

export function go(name, params = {}) {
  router.stack = [];
  router.current = { name, params };
  rerender();
}

export function nav(name, params = {}) {
  router.stack.push({ ...router.current, params: { ...router.current.params } });
  if (router.stack.length > 24) router.stack.shift();
  router.current = { name, params };
  rerender();
}

export function back() {
  const prev = router.stack.pop();
  router.current = prev || { name: "feed", params: {} };
  rerender();
}

export const HOME_ROOTS = ["feed", "explore", "offers", "calendar", "messages", "profile", "dashboard", "verifications", "disputes"];

export function homeFor(role) {
  return role === "admin" ? "dashboard" : "feed";
}
