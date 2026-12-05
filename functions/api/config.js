const CONFIG_KV_KEY = "museum_config_v1";
const MAX_CONFIG_BYTES = 2 * 1024 * 1024;

function corsHeaders() {
  return {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}

function jsonResp(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: corsHeaders()
  });
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const buf = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestGet(context) {
  const kv = context.env && context.env.MUSEUM_KV;
  if (!kv) {
    return jsonResp({ ok: false, error: "MUSEUM_KV binding not configured" }, 503);
  }
  const raw = await kv.get(CONFIG_KV_KEY, "json");
  if (!raw || typeof raw !== "object") {
    return jsonResp({ ok: true, hasPin: false, config: null, updatedAt: 0 }, 200);
  }
  return jsonResp({
    ok: true,
    hasPin: Boolean(raw.pinHash),
    config: (raw.config && typeof raw.config === "object") ? raw.config : null,
    updatedAt: Number(raw.updatedAt) || 0
  }, 200);
}

export async function onRequestPost(context) {
  const kv = context.env && context.env.MUSEUM_KV;
  if (!kv) {
    return jsonResp({ ok: false, error: "MUSEUM_KV binding not configured" }, 503);
  }

  let body;
  try {
    const rawText = await context.request.text();
    if (rawText.length > MAX_CONFIG_BYTES) {
      return jsonResp({ ok: false, error: "Config too large" }, 413);
    }
    body = JSON.parse(rawText);
  } catch {
    return jsonResp({ ok: false, error: "Invalid JSON" }, 400);
  }

  const pin = String((body && body.pin) || "").trim();
  if (!pin) {
    return jsonResp({ ok: false, error: "请填写管理口令（首次保存会自动设为你的管理口令）" }, 400);
  }

  const pinHash = await sha256Hex(pin);
  const existing = await kv.get(CONFIG_KV_KEY, "json");

  if (existing && existing.pinHash && existing.pinHash !== pinHash) {
    return jsonResp({ ok: false, error: "管理口令不正确" }, 403);
  }

  if (body && body.action === "reset") {
    const nextPinHash = (existing && existing.pinHash) ? existing.pinHash : pinHash;
    const now = Date.now();
    await kv.put(CONFIG_KV_KEY, JSON.stringify({ pinHash: nextPinHash, config: null, updatedAt: now }));
    return jsonResp({ ok: true, config: null, updatedAt: now }, 200);
  }

  if (!body || !body.config || typeof body.config !== "object" || Array.isArray(body.config)) {
    return jsonResp({ ok: false, error: "Missing config object" }, 400);
  }

  const now = Date.now();
  const nextRecord = {
    pinHash: (existing && existing.pinHash) ? existing.pinHash : pinHash,
    config: body.config,
    updatedAt: now
  };
  await kv.put(CONFIG_KV_KEY, JSON.stringify(nextRecord));
  return jsonResp({ ok: true, hasPin: true, updatedAt: now }, 200);
}
