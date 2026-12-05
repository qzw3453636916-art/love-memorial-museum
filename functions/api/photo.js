const CONFIG_KV_KEY = "museum_config_v1";
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"]);

function corsHeaders(contentType) {
  return {
    "Content-Type": contentType || "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
}

function jsonResp(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign(corsHeaders(), { "Cache-Control": "no-store" })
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
  const url = new URL(context.request.url);
  const id = (url.searchParams.get("id") || "").trim();
  if (!/^[a-zA-Z0-9_-]{4,64}$/.test(id)) {
    return jsonResp({ ok: false, error: "Invalid photo id" }, 400);
  }
  const res = await kv.getWithMetadata("photo_" + id, "arrayBuffer");
  if (!res || !res.value) {
    return jsonResp({ ok: false, error: "Photo not found" }, 404);
  }
  const mime = (res.metadata && res.metadata.contentType) || "image/jpeg";
  return new Response(res.value, {
    status: 200,
    headers: Object.assign(corsHeaders(mime), {
      "Cache-Control": "public, max-age=31536000, immutable"
    })
  });
}

export async function onRequestPost(context) {
  const kv = context.env && context.env.MUSEUM_KV;
  if (!kv) {
    return jsonResp({ ok: false, error: "MUSEUM_KV binding not configured" }, 503);
  }

  let form;
  try {
    form = await context.request.formData();
  } catch {
    return jsonResp({ ok: false, error: "Expected multipart/form-data" }, 400);
  }

  const pin = String(form.get("pin") || "").trim();
  if (!pin) {
    return jsonResp({ ok: false, error: "请先在面板底部输入管理口令再上传照片" }, 400);
  }

  const pinHash = await sha256Hex(pin);
  const existingCfg = await kv.get(CONFIG_KV_KEY, "json");
  if (existingCfg && existingCfg.pinHash && existingCfg.pinHash !== pinHash) {
    return jsonResp({ ok: false, error: "管理口令不正确" }, 403);
  }

  const file = form.get("file");
  if (!file || typeof file.arrayBuffer !== "function") {
    return jsonResp({ ok: false, error: "Missing image file" }, 400);
  }

  const contentType = ALLOWED_TYPES.has(file.type) ? file.type : "image/jpeg";
  const buf = await file.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > MAX_PHOTO_BYTES) {
    return jsonResp({ ok: false, error: "图片体积超出限制（最大 8MB）" }, 413);
  }

  if (!existingCfg || !existingCfg.pinHash) {
    await kv.put(CONFIG_KV_KEY, JSON.stringify({
      pinHash,
      config: (existingCfg && existingCfg.config) || null,
      updatedAt: Date.now()
    }));
  }

  const id = Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  await kv.put("photo_" + id, buf, { metadata: { contentType } });

  const origin = new URL(context.request.url).origin;
  const photoUrl = origin + "/api/photo?id=" + id;
  return jsonResp({ ok: true, id, url: photoUrl, size: buf.byteLength }, 200);
}
