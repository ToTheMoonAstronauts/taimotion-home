/**
 * Cloudflare Pages Function — Email marketing landing redirector.
 * GET/HEAD /from/email[?c=<campaign>][&to=/relative/path]
 *
 * Sets a 30-day apex-domain `em_attr` cookie (`email` or `email:<campaign>`)
 * so purchases from email campaigns are stamped into Stripe metadata and
 * flagged in Slack sale alerts, then 302-redirects into the quiz funnel.
 */

const APEX_HOST = "taimotion.com";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function sanitizeCampaign(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function sanitizeRelativeRedirect(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  if (trimmed.includes("\\") || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  return trimmed;
}

function handle(context) {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();
  const isProdHost = host === APEX_HOST || host.endsWith("." + APEX_HOST);

  const campaign = sanitizeCampaign(
    url.searchParams.get("c") || url.searchParams.get("utm_campaign") || ""
  );
  const to = sanitizeRelativeRedirect(url.searchParams.get("to")) || "/quiz?start=1";

  const dest = new URL(to, url.origin);
  dest.searchParams.set("utm_source", "email");
  dest.searchParams.set("utm_medium", "email");
  if (campaign) dest.searchParams.set("utm_campaign", campaign);
  const content = url.searchParams.get("utm_content");
  if (content) dest.searchParams.set("utm_content", content);
  const term = url.searchParams.get("utm_term");
  if (term) dest.searchParams.set("utm_term", term);

  const cookieVal = campaign ? `email:${campaign}` : "email";
  const parts = [
    `em_attr=${encodeURIComponent(cookieVal)}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE}`,
    "SameSite=Lax",
  ];
  if (isProdHost) parts.push(`Domain=.${APEX_HOST}`);
  if (url.protocol === "https:" || isProdHost) parts.push("Secure");

  return new Response(null, {
    status: 302,
    headers: {
      Location: dest.toString(),
      "Set-Cookie": parts.join("; "),
      "Cache-Control": "no-store, private",
    },
  });
}

export function onRequestGet(context) {
  return handle(context);
}

export function onRequestHead(context) {
  return handle(context);
}
