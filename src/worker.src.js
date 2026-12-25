// DoubleDays: public page at /, editor at /admin.
// Needs a KV binding named GOODS and a secret named ADMIN_PASSWORD.
// This file is built. Edit the files in src, then run: python3 src/build.py
const PAGE = __PAGE__;
const ADMIN = __ADMIN__;
const LOGIN = __LOGIN__;
const EDITOR = __EDITOR__;
const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1c4753"/><g fill="none" stroke-width="8"><path d="M15 15h9a17 17 0 0 1 0 34h-9z" stroke="#eab04a"/><path d="M29 15h6a17 17 0 0 1 0 34h-6z" stroke="#fdf3da"/></g></svg>`;
const FILES = {
  "/kitchen.webp": ["image/webp", __KITCHEN__],
  "/og.jpg": ["image/jpeg", __OG__],
  "/bitter.woff": ["font/woff", __FONT__],
  "/cardo.woff": ["font/woff", __CARDO__],
  "/cardo-italic.woff": ["font/woff", __CITAL__],
};
const EMPTY = { tagline: "Good days start with butter.", headline: "A craft bakery. Everything is made by hand.", message: "", how: "", phone: "", email: "", instagram: "", items: [] };

const LIMITS = { tagline: 40, headline: 140, message: 1200, how: 1200, phone: 40, email: 120, instagram: 60 };
const DAYS = 30;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fill = (t, v) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => v[k] ?? "");
const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const HEAD = {
  "content-type": "text/html; charset=utf-8",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
};
const html = (body, status = 200, extra = {}) =>
  new Response(body, { status, headers: { ...HEAD, "cache-control": "no-store", ...extra } });
const go = (to, extra = {}) => new Response(null, { status: 303, headers: { location: to, ...extra } });

const enc = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function sign(secret, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function signedIn(req, env) {
  const m = (req.headers.get("cookie") || "").match(/(?:^|;\s*)dd=(\d+)\.([0-9a-f]+)/);
  return !!m && Number(m[1]) > Date.now() && same(m[2], await sign(env.ADMIN_PASSWORD, "session:" + m[1]));
}

async function load(env) {
  return { ...EMPTY, ...((await env.GOODS.get("page", "json")) || {}) };
}
function clean(d) {
  const out = {};
  for (const k in LIMITS) out[k] = text(d[k], LIMITS[k]);
  out.items = (Array.isArray(d.items) ? d.items : []).slice(0, 100).map((i) => ({
    name: text(i?.name, 80), price: text(i?.price, 20), note: text(i?.note, 300),
    status: ["on", "out", "hidden"].includes(i?.status) ? i.status : "on",
  })).filter((i) => i.name);
  return out;
}

function render(d, origin) {
  const items = d.items.filter((i) => i.status !== "hidden");
  const goods = items.length
    ? "<ul>" + items.map((i) => {
        const out = i.status === "out";
        return `<li${out ? ' class="out"' : ""}><span class="name">${esc(i.name)}</span><span class="price">${out ? "Sold out" : esc(i.price)}</span>${i.note ? `<p class="note">${esc(i.note)}</p>` : ""}</li>`;
      }).join("") + "</ul>"
    : `<p class="empty">The list goes up soon. Check back to see what's in the oven.</p>`;
  const ways = [];
  const tel = d.phone.replace(/[^\d+]/g, "");
  if (tel) ways.push(`<a href="tel:${esc(tel)}">${esc(d.phone)}</a>`);
  if (d.email) ways.push(`<a href="mailto:${esc(d.email)}">${esc(d.email)}</a>`);
  const ig = d.instagram.replace(/^.*instagram\.com\//i, "").replace(/[^\w.]/g, "");
  if (ig) ways.push(`<a href="https://www.instagram.com/${ig}">@${ig} on Instagram</a>`);
  const order = d.how || ways.length
    ? `<section class="order"><h2>How to order</h2>${d.how ? `<p>${esc(d.how)}</p>` : ""}${ways.length ? `<ul class="ways">${ways.map((w) => `<li>${w}</li>`).join("")}</ul>` : ""}</section>`
    : "";
  return fill(PAGE, {
    tagline: d.tagline ? `<p class="tag">${esc(d.tagline)}</p>` : "",
    headline: esc(d.headline || EMPTY.headline), origin: esc(origin), goods, order,
    message: d.message ? `<p class="message">${esc(d.message)}</p>` : "",
  });
}
const loginPage = (error, status) =>
  html(fill(ADMIN, { body: fill(LOGIN, { error: error ? `<p class="bad" role="alert">${error}</p>` : "" }) }), status);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/(.)\/$/, "$1");
    const get = req.method === "GET" || req.method === "HEAD";

    if (get && FILES[path]) {
      const [type, b64] = FILES[path];
      return new Response(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), {
        headers: { "content-type": type, "cache-control": "public, max-age=86400" } });
    }
    if (get && path === "/icon.svg")
      return new Response(ICON, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });

    if (get && path === "/") return html(render(env.GOODS ? await load(env) : EMPTY, url.origin));

    if (path === "/admin" || path.startsWith("/admin/")) {
      if (!env.GOODS || !env.ADMIN_PASSWORD)
        return html(fill(ADMIN, { body: `<div class="login"><h1>Finish the setup</h1><p>In Cloudflare, this Worker still needs: ${[!env.GOODS && "a KV binding named GOODS", !env.ADMIN_PASSWORD && "a secret named ADMIN_PASSWORD"].filter(Boolean).join(" and ")}.</p></div>` }), 503);

      if (get && path === "/admin") {
        if (!(await signedIn(req, env))) return loginPage("", 200);
        const data = JSON.stringify(await load(env)).replace(/</g, "\\u003c");
        return html(fill(ADMIN, { body: fill(EDITOR, { data }) }));
      }
      if (req.method === "POST") {
        const from = req.headers.get("origin");
        if (from && from !== url.origin) return new Response("Wrong origin", { status: 403 });

        if (path === "/admin/login") {
          const key = "tries:" + (req.headers.get("cf-connecting-ip") || "local");
          const tries = Number(await env.GOODS.get(key)) || 0;
          if (tries >= 8) return loginPage("Too many tries. Wait 15 minutes, then sign in.", 429);
          const typed = String((await req.formData()).get("password") || "");
          if (!same(await sign(env.ADMIN_PASSWORD, typed), await sign(env.ADMIN_PASSWORD, env.ADMIN_PASSWORD))) {
            await env.GOODS.put(key, String(tries + 1), { expirationTtl: 900 });
            return loginPage("That password didn't match. Try again.", 401);
          }
          const until = Date.now() + DAYS * 864e5;
          return go("/admin", { "set-cookie": `dd=${until}.${await sign(env.ADMIN_PASSWORD, "session:" + until)}; Path=/admin; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Strict` });
        }
        if (path === "/admin/logout")
          return go("/admin", { "set-cookie": "dd=; Path=/admin; Max-Age=0; HttpOnly; Secure; SameSite=Strict" });
        if (path === "/admin/save") {
          if (!(await signedIn(req, env))) return new Response("Signed out", { status: 401 });
          let d;
          try { d = await req.json(); } catch { return new Response("Bad data", { status: 400 }); }
          await env.GOODS.put("page", JSON.stringify(clean(d || {})));
          return Response.json({ ok: true });
        }
      }
    }
    return html(`<!doctype html><meta name="viewport" content="width=device-width"><title>Not found</title><p style="font:1.25rem Georgia;padding:2rem">That page isn't here. <a href="/">Go to DoubleDays</a>`, 404);
  },
};
