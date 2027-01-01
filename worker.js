// Shared AI Worker for GitHub Trending and Power Electronics Radar.
// Secrets remain in Cloudflare Worker runtime: DEEPSEEK_API_KEY and TURNSTILE_SECRET.
// Bind AI_RATE_LIMITER as a Cloudflare Rate Limiting binding.
const ALLOWED_ORIGIN = "https://offddo.github.io";
const EXPECTED_HOSTNAME = "offddo.github.io";
const MODEL = "deepseek-flash";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const MAX_BODY_BYTES = 24000;
const MAX_MESSAGES = 4;
const MAX_TEXT_CHARS = 12000;
const MAX_OUTPUT_TOKENS = 1200;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}
function reply(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function fromB64url(value) {
  const base = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base + "=".repeat((4 - base.length % 4) % 4));
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function sign(payload, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload))));
}
async function issueSession(secret) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS, scope: "project-summary" })));
  return payload + "." + await sign(payload, secret);
}
async function verifySession(token, secret) {
  if (typeof token !== "string" || token.length > 2048) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const expected = await sign(parts[0], secret);
  if (expected.length !== parts[1].length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i++) mismatch |= expected.charCodeAt(i) ^ parts[1].charCodeAt(i);
  if (mismatch) return false;
  try {
    const data = JSON.parse(new TextDecoder().decode(fromB64url(parts[0])));
    return data.scope === "project-summary" && Number(data.exp) > Math.floor(Date.now() / 1000);
  } catch { return false; }
}
async function verifyTurnstile(token, ip, secret) {
  const form = new URLSearchParams({ secret, response: token });
  if (ip && ip !== "unknown") form.set("remoteip", ip);
  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST", signal: AbortSignal.timeout(12000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
  const result = await response.json();
  return result.success === true && result.hostname === EXPECTED_HOSTNAME;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const path = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
    // Public readiness only: no tokens, secrets, or upstream AI requests.
    if (request.method === "GET" && path === "/health") {
      const ready = Boolean(env.DEEPSEEK_API_KEY && env.TURNSTILE_SECRET && env.AI_RATE_LIMITER?.limit);
      return reply({ service: "offddo-ai", version: 2, model: MODEL, ready }, ready ? 200 : 503);
    }
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders() });
    if (request.method !== "POST") return reply({ error: "POST only" }, 405);
    if (!env.DEEPSEEK_API_KEY || !env.TURNSTILE_SECRET) return reply({ error: "Worker secrets are not configured" }, 500);
    if (!env.AI_RATE_LIMITER) return reply({ error: "Rate limiter binding AI_RATE_LIMITER is not configured" }, 503);

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const { success: withinLimit } = await env.AI_RATE_LIMITER.limit({ key: ip });
    if (!withinLimit) return reply({ error: "请求过于频繁，请稍后再试（每分钟最多 10 次）" }, 429);

    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > MAX_BODY_BYTES) return reply({ error: "Request too large" }, 413);
    let payload;
    try {
      const raw = await request.arrayBuffer();
      if (raw.byteLength > MAX_BODY_BYTES) return reply({ error: "Request too large" }, 413);
      payload = JSON.parse(new TextDecoder().decode(raw));
    } catch { return reply({ error: "Invalid JSON" }, 400); }
    if (!payload || typeof payload !== "object") return reply({ error: "Invalid JSON" }, 400);
    if (path.endsWith("/session")) {
      if (typeof payload.turnstileToken !== "string" || !payload.turnstileToken) return reply({ error: "请先完成人机验证" }, 403);
      try {
        const ok = await verifyTurnstile(payload.turnstileToken, ip, env.TURNSTILE_SECRET);
        if (!ok) return reply({ error: "人机验证未通过，请重新验证后再试" }, 403);
        const sessionToken = await issueSession(env.TURNSTILE_SECRET);
        return reply({ sessionToken, expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000 });
      } catch {
        return reply({ error: "无法完成安全验证，请稍后重试" }, 502);
      }
    }

    // Accept earlier clients sending a single-use Turnstile token with messages.
    const authorization = request.headers.get("Authorization") || "";
    const sessionToken = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const hasValidSession = await verifySession(sessionToken, env.TURNSTILE_SECRET).catch(() => false);
    if (!hasValidSession) {
      if (typeof payload.turnstileToken !== "string" || !payload.turnstileToken) {
        return reply({ code: "SESSION_EXPIRED", error: "AI 会话已过期，请重新完成人机验证" }, 401);
      }
      try {
        const ok = await verifyTurnstile(payload.turnstileToken, ip, env.TURNSTILE_SECRET);
        if (!ok) return reply({ error: "人机验证未通过，请重新验证后再试" }, 403);
      } catch {
        return reply({ error: "无法完成安全验证，请稍后重试" }, 502);
      }
    }

    if (!Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > MAX_MESSAGES) return reply({ error: "Invalid messages" }, 400);
    const messages = payload.messages.map(m => ({
      role: m?.role === "system" ? "system" : "user",
      content: typeof m?.content === "string" ? m.content.slice(0, MAX_TEXT_CHARS) : "",
    })).filter(m => m.content);
    if (!messages.length) return reply({ error: "Empty prompt" }, 400);

    try {
      const upstream = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST", signal: AbortSignal.timeout(75000),
        headers: { "Authorization": "Bearer " + env.DEEPSEEK_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ model: MODEL, thinking: { type: "disabled" }, messages, temperature: 0.3, max_tokens: MAX_OUTPUT_TOKENS }),
      });
      if (!upstream.ok) {
        const errors = {
          400: "DeepSeek 拒绝了请求，请核对模型和参数。",
          401: "DeepSeek 密钥无效，请检查 Worker 的 DEEPSEEK_API_KEY。",
          402: "DeepSeek 余额不足，请检查账户余额。",
          403: "DeepSeek 拒绝访问，请核对账户权限。",
          404: "DeepSeek 接口或模型不可用。",
          422: "DeepSeek 参数不受支持，请检查模型设置。",
          429: "DeepSeek 请求过多，请稍后再试。"
        };
        // Keep provider failures separate from local session expiry.
        return reply({ code: "UPSTREAM", upstreamStatus: upstream.status,
          error: errors[upstream.status] || "DeepSeek 暂时不可用，请稍后重试。" }, 502);
      }
      const data = await upstream.json();
      if (!data?.choices?.[0]?.message?.content?.trim()) {
        return reply({code:"EMPTY_RESULT",error:"DeepSeek 没有返回正文，请重试。"},502);
      }
      return reply(data);
    } catch (e) {
      const timedOut = e.name === "TimeoutError" || e.name === "AbortError";
      return reply({ code: "UPSTREAM", error: timedOut ? "DeepSeek 响应超时，请稍后重试。" : "无法读取 DeepSeek 的响应。" }, timedOut ? 504 : 502);
    }
  },
};
