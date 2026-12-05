const KV_KEY = "museum_wishes_v1";

function corsHeaders(extra) {
  return Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  }, extra || {});
}

function jsonResp(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: corsHeaders()
  });
}

async function readState(kv) {
  const raw = await kv.get(KV_KEY, "json");
  if (!raw || typeof raw !== "object") {
    return { wishes: {}, updatedAt: 0 };
  }
  return {
    wishes: (raw.wishes && typeof raw.wishes === "object" && !Array.isArray(raw.wishes)) ? raw.wishes : {},
    updatedAt: Number(raw.updatedAt) || 0
  };
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: corsHeaders() });
}

export async function onRequestGet(context) {
  const kv = context.env && context.env.MUSEUM_KV;
  if (!kv) {
    return jsonResp({ ok: false, error: "MUSEUM_KV binding not configured" }, 503);
  }
  const state = await readState(kv);
  return jsonResp({ ok: true, wishes: state.wishes, updatedAt: state.updatedAt }, 200);
}

export async function onRequestPost(context) {
  const kv = context.env && context.env.MUSEUM_KV;
  if (!kv) {
    return jsonResp({ ok: false, error: "MUSEUM_KV binding not configured" }, 503);
  }
  let body;
  try {
    body = await context.request.json();
  } catch {
    return jsonResp({ ok: false, error: "Invalid JSON" }, 400);
  }

  const state = await readState(kv);
  if (body && typeof body.key === "string") {
    const key = body.key.trim().slice(0, 120);
    if (!key) {
      return jsonResp({ ok: false, error: "Empty key" }, 400);
    }
    state.wishes[key] = Boolean(body.done);
  } else if (body && body.wishes && typeof body.wishes === "object" && !Array.isArray(body.wishes)) {
    const entries = Object.entries(body.wishes).slice(0, 100);
    for (const [k, v] of entries) {
      const cleanKey = String(k).trim().slice(0, 120);
      if (cleanKey) {
        state.wishes[cleanKey] = Boolean(v);
      }
    }
  } else {
    return jsonResp({ ok: false, error: "Expected { key, done } or { wishes }" }, 400);
  }

  state.updatedAt = Date.now();
  await kv.put(KV_KEY, JSON.stringify(state));
  return jsonResp({ ok: true, wishes: state.wishes, updatedAt: state.updatedAt }, 200);
}
