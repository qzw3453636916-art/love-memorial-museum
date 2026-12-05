const KV_KEY = "museum_live_v1";
const CONFIG_KV_KEY = "museum_config_v1";
const MAX_NOTES = 40;

async function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const buf = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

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

function defaultState() {
  return {
    pulse: { count: 0, lastFrom: "", lastAt: 0 },
    moods: {
      A: { emoji: "✨", text: "想和你分享今天的好天气", updatedAt: 0 },
      B: { emoji: "🌙", text: "正在认真生活中", updatedAt: 0 }
    },
    notes: [],
    confessedAt: "",
    updatedAt: 0
  };
}

async function readState(kv) {
  const raw = await kv.get(KV_KEY, "json");
  const base = defaultState();
  if (!raw || typeof raw !== "object") return base;
  if (raw.pulse && typeof raw.pulse === "object") {
    base.pulse.count = Math.max(0, Number(raw.pulse.count) || 0);
    base.pulse.lastFrom = String(raw.pulse.lastFrom || "").slice(0, 30);
    base.pulse.lastAt = Number(raw.pulse.lastAt) || 0;
  }
  if (raw.moods && typeof raw.moods === "object") {
    for (const slot of ["A", "B"]) {
      if (raw.moods[slot] && typeof raw.moods[slot] === "object") {
        base.moods[slot] = {
          emoji: String(raw.moods[slot].emoji || "✨").slice(0, 8),
          text: String(raw.moods[slot].text || "").slice(0, 60),
          updatedAt: Number(raw.moods[slot].updatedAt) || 0
        };
      }
    }
  }
  if (Array.isArray(raw.notes)) {
    base.notes = raw.notes.slice(0, MAX_NOTES).map((n) => ({
      id: String(n.id || "").slice(0, 40),
      author: String(n.author || "匿名").slice(0, 24),
      mood: String(n.mood || "💞").slice(0, 8),
      text: String(n.text || "").slice(0, 160),
      likes: Math.max(0, Number(n.likes) || 0),
      createdAt: Number(n.createdAt) || 0
    })).filter((n) => n.id && n.text);
  }
  if (typeof raw.confessedAt === "string") {
    base.confessedAt = raw.confessedAt.slice(0, 40);
  }
  base.updatedAt = Number(raw.updatedAt) || 0;
  return base;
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
  return jsonResp({ ok: true, state }, 200);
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
  if (!body || typeof body.action !== "string") {
    return jsonResp({ ok: false, error: "Missing action" }, 400);
  }

  const state = await readState(kv);
  const now = Date.now();

  switch (body.action) {
    case "pulse": {
      state.pulse.count += 1;
      state.pulse.lastFrom = String(body.from || "匿名").trim().slice(0, 30) || "匿名";
      state.pulse.lastAt = now;
      break;
    }
    case "mood": {
      const slot = body.slot === "B" ? "B" : "A";
      state.moods[slot] = {
        emoji: String(body.emoji || "✨").trim().slice(0, 8) || "✨",
        text: String(body.text || "").trim().slice(0, 60),
        updatedAt: now
      };
      break;
    }
    case "addNote": {
      const text = String(body.text || "").trim().slice(0, 160);
      if (!text) return jsonResp({ ok: false, error: "Empty note" }, 400);
      const id = now.toString(36) + "_" + Math.random().toString(36).slice(2, 7);
      state.notes.unshift({
        id,
        author: String(body.author || "匿名").trim().slice(0, 24) || "匿名",
        mood: String(body.mood || "💞").trim().slice(0, 8) || "💞",
        text,
        likes: 0,
        createdAt: now
      });
      state.notes = state.notes.slice(0, MAX_NOTES);
      break;
    }
    case "likeNote": {
      const id = String(body.id || "");
      const target = state.notes.find((n) => n.id === id);
      if (!target) return jsonResp({ ok: false, error: "Note not found" }, 404);
      target.likes += 1;
      break;
    }
    case "deleteNote": {
      const id = String(body.id || "");
      state.notes = state.notes.filter((n) => n.id !== id);
      break;
    }
    case "confess": {
      if (!state.confessedAt) {
        const dt = String(body.iso || "").trim().slice(0, 40);
        state.confessedAt = dt || new Date(now).toISOString();
      }
      break;
    }
    case "resetConfess": {
      state.confessedAt = "";
      break;
    }
    case "adminSet": {
      const pin = String(body.pin || "").trim();
      const existingCfg = await kv.get(CONFIG_KV_KEY, "json");
      if (existingCfg && existingCfg.pinHash) {
        if (!pin || (await sha256Hex(pin)) !== existingCfg.pinHash) {
          return jsonResp({ ok: false, error: "管理口令不正确" }, 403);
        }
      } else if (pin) {
        await kv.put(CONFIG_KV_KEY, JSON.stringify({
          pinHash: await sha256Hex(pin),
          config: (existingCfg && existingCfg.config) || null,
          updatedAt: now
        }));
      }

      if (body.pulse && typeof body.pulse === "object") {
        state.pulse.count = Math.max(0, Math.floor(Number(body.pulse.count) || 0));
        state.pulse.lastFrom = String(body.pulse.lastFrom || "").trim().slice(0, 30);
        state.pulse.lastAt = Math.max(0, Number(body.pulse.lastAt) || 0);
      }
      if (body.moods && typeof body.moods === "object") {
        for (const slot of ["A", "B"]) {
          if (body.moods[slot] && typeof body.moods[slot] === "object") {
            state.moods[slot] = {
              emoji: String(body.moods[slot].emoji || "✨").trim().slice(0, 8) || "✨",
              text: String(body.moods[slot].text || "").trim().slice(0, 60),
              updatedAt: Number(body.moods[slot].updatedAt) || now
            };
          }
        }
      }
      if (Array.isArray(body.notes)) {
        state.notes = body.notes.slice(0, MAX_NOTES).map((n) => ({
          id: String(n.id || (now.toString(36) + "_" + Math.random().toString(36).slice(2, 6))).slice(0, 40),
          author: String(n.author || "匿名").trim().slice(0, 24) || "匿名",
          mood: String(n.mood || "💞").trim().slice(0, 8) || "💞",
          text: String(n.text || "").trim().slice(0, 160),
          likes: Math.max(0, Math.floor(Number(n.likes) || 0)),
          createdAt: Number(n.createdAt) || now
        })).filter((n) => n.text);
      }
      if (typeof body.confessedAt === "string") {
        state.confessedAt = body.confessedAt.trim().slice(0, 40);
      }
      break;
    }
    default:
      return jsonResp({ ok: false, error: "Unknown action" }, 400);
  }

  state.updatedAt = now;
  await kv.put(KV_KEY, JSON.stringify(state));
  return jsonResp({ ok: true, state }, 200);
}
