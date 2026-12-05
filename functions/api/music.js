const CONFIG_KV_KEY = "museum_config_v1";
const MAX_AUDIO_BYTES = 24 * 1024 * 1024;

const EXT_MIME = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".mp4": "audio/mp4",
  ".aac": "audio/aac",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".wav": "audio/wav",
  ".webm": "audio/webm",
  ".flac": "audio/flac"
};

function corsHeaders(extra) {
  return Object.assign({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Range"
  }, extra || {});
}

function jsonResp(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: corsHeaders({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    })
  });
}

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const buf = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function detectAudioMime(file) {
  const rawType = String((file && file.type) || "").toLowerCase();
  if (rawType.startsWith("audio/")) return rawType;
  const name = String((file && file.name) || "").toLowerCase();
  const dot = name.lastIndexOf(".");
  if (dot !== -1) {
    const ext = name.slice(dot);
    if (EXT_MIME[ext]) return EXT_MIME[ext];
  }
  return "audio/mpeg";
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
    return jsonResp({ ok: false, error: "Invalid audio id" }, 400);
  }

  const res = await kv.getWithMetadata("music_" + id, "arrayBuffer");
  if (!res || !res.value) {
    return jsonResp({ ok: false, error: "Audio not found" }, 404);
  }

  const buf = res.value;
  const total = buf.byteLength;
  const mime = (res.metadata && res.metadata.contentType) || "audio/mpeg";
  const rangeHeader = context.request.headers.get("Range");

  if (rangeHeader && total > 0) {
    const m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (m) {
      let start = 0;
      let end = total - 1;
      if (m[1] === "" && m[2] !== "") {
        const suffix = Number(m[2]);
        if (suffix <= 0) {
          return new Response(null, {
            status: 416,
            headers: corsHeaders({ "Content-Range": `bytes */${total}` })
          });
        }
        start = Math.max(0, total - suffix);
      } else if (m[1] !== "") {
        start = Number(m[1]);
        end = m[2] !== "" ? Math.min(Number(m[2]), total - 1) : total - 1;
        if (start >= total || start > end) {
          return new Response(null, {
            status: 416,
            headers: corsHeaders({ "Content-Range": `bytes */${total}` })
          });
        }
      }
      const chunk = buf.slice(start, end + 1);
      return new Response(chunk, {
        status: 206,
        headers: corsHeaders({
          "Content-Type": mime,
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${start}-${end}/${total}`,
          "Content-Length": String(chunk.byteLength),
          "Cache-Control": "public, max-age=31536000, immutable"
        })
      });
    }
  }

  return new Response(buf, {
    status: 200,
    headers: corsHeaders({
      "Content-Type": mime,
      "Accept-Ranges": "bytes",
      "Content-Length": String(total),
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
    return jsonResp({ ok: false, error: "请先填写管理口令再上传歌曲" }, 400);
  }

  const pinHash = await sha256Hex(pin);
  const existingCfg = await kv.get(CONFIG_KV_KEY, "json");
  if (existingCfg && existingCfg.pinHash && existingCfg.pinHash !== pinHash) {
    return jsonResp({ ok: false, error: "管理口令不正确" }, 403);
  }

  const file = form.get("file");
  if (!file || typeof file.arrayBuffer !== "function") {
    return jsonResp({ ok: false, error: "Missing audio file" }, 400);
  }

  const buf = await file.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > MAX_AUDIO_BYTES) {
    return jsonResp({ ok: false, error: "歌曲体积超出限制（单首最大 24MB）" }, 413);
  }

  if (!existingCfg || !existingCfg.pinHash) {
    await kv.put(CONFIG_KV_KEY, JSON.stringify({
      pinHash,
      config: (existingCfg && existingCfg.config) || null,
      updatedAt: Date.now()
    }));
  }

  const contentType = detectAudioMime(file);
  const id = Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  await kv.put("music_" + id, buf, { metadata: { contentType } });

  const origin = new URL(context.request.url).origin;
  return jsonResp({
    ok: true,
    id,
    url: origin + "/api/music?id=" + id,
    size: buf.byteLength,
    contentType
  }, 200);
}
