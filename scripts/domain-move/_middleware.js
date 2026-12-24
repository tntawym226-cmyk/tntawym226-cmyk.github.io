// One address for the site: send every other hostname of this project to it.
//
// This file is parked here on purpose. It is NOT active: it only does anything
// once it is copied to `functions/_middleware.js` at the repo root, which turns
// on Pages Functions for the whole project. Do that on migration day, not
// before.
//
//   cp scripts/domain-move/_middleware.js functions/_middleware.js
//
// Why not `_redirects`: a rule there matches a *path*, not a host, and Pages
// serves this project on both the pages.dev hostname and the custom domain.
// A path rule would therefore also redirect the new domain onto itself.
//
// The target comes from `data/domain.json`, which the build writes from
// scripts/site_config.py, so the redirect follows the same one variable as
// everything else. If that file is missing, or it names the host being
// requested, every request passes through untouched — a deploy can never
// redirect the site into a loop.

const PASS_THROUGH = (request, env, next) => next();

export async function onRequest(context) {
  const { request, env, next } = context;
  let target = "";
  try {
    const res = await env.ASSETS.fetch(new URL("/data/domain.json", request.url));
    if (res.ok) {
      const cfg = await res.json();
      target = (cfg && cfg.site) || "";
    }
  } catch (e) {
    return PASS_THROUGH(request, env, next);
  }

  let targetHost = "";
  try {
    targetHost = new URL(target).host;
  } catch (e) {
    return PASS_THROUGH(request, env, next);
  }

  const url = new URL(request.url);
  if (!targetHost || url.host === targetHost) {
    return PASS_THROUGH(request, env, next);
  }
  // preview deployments keep working: they are not the public hostname
  if (url.host.endsWith(".pages.dev") && !url.host.startsWith(env.PAGES_PROJECT_NAME || "")) {
    return PASS_THROUGH(request, env, next);
  }

  const to = new URL(url.pathname + url.search, target);
  return Response.redirect(to.toString(), 301);
}
