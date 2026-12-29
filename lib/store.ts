// Persistence: localStorage by default, with optional Supabase sync when
// NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are configured.
// Everything degrades gracefully — if Supabase is unreachable, the app
// simply stays local.

import { Memory, defaultMemory } from "./persona";

export interface ChatMessage {
  id: string;
  role: "user" | "aria";
  text: string;
  ts: number;
}

export interface PersistedState {
  messages: ChatMessage[];
  memory: Memory;
  affection: number;
}

const LOCAL_KEY = "aria-state-v1";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_KEY);

interface SupabaseMessageRow {
  id: string;
  role: string;
  text: string;
  ts: number;
}

async function sbFetch<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!SUPABASE_URL || !SUPABASE_KEY) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as T;
    return data;
  } catch {
    return null;
  }
}

function sanitizeMemory(raw: unknown): Memory {
  const m = defaultMemory();
  if (!raw || typeof raw !== "object") return m;
  const obj = raw as Partial<Memory>;
  if (typeof obj.userName === "string") m.userName = obj.userName;
  if (typeof obj.age === "string") m.age = obj.age;
  if (typeof obj.city === "string") m.city = obj.city;
  if (typeof obj.occupation === "string") m.occupation = obj.occupation;
  if (typeof obj.birthday === "string") m.birthday = obj.birthday;
  if (Array.isArray(obj.likes)) m.likes = obj.likes.filter((x): x is string => typeof x === "string");
  if (Array.isArray(obj.dislikes)) m.dislikes = obj.dislikes.filter((x): x is string => typeof x === "string");
  return m;
}

function sanitize(raw: unknown): PersistedState {
  const fallback: PersistedState = { messages: [], memory: defaultMemory(), affection: 0 };
  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Partial<PersistedState>;
  const messages = Array.isArray(obj.messages)
    ? obj.messages
        .filter((m) => m && typeof m.text === "string")
        .map((m, i) => ({
          id: typeof m.id === "string" ? m.id : `m-${i}`,
          role: m.role === "aria" ? ("aria" as const) : ("user" as const),
          text: m.text,
          ts: typeof m.ts === "number" ? m.ts : Date.now(),
        }))
    : [];
  return {
    messages,
    memory: sanitizeMemory(obj.memory),
    affection: typeof obj.affection === "number" ? obj.affection : 0,
  };
}

export function loadState(): PersistedState {
  let local: PersistedState = { messages: [], memory: defaultMemory(), affection: 0 };
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) local = sanitize(JSON.parse(raw));
  } catch {
    /* ignore */
  }

  if (!hasSupabase || typeof window === "undefined") return local;

  // Fire-and-forget refresh from the cloud; the local copy renders instantly.
  void (async () => {
    const rows = await sbFetch<SupabaseMessageRow[]>("aria_messages?order=ts.asc&limit=300");
    if (!rows || rows.length === 0) return;
    const stateRows = await sbFetch<Array<{ value: unknown }>>("aria_state?key=eq.main&select=value");
    const value = stateRows?.[0]?.value as { memory?: Memory; affection?: number } | undefined;
    try {
      localStorage.setItem(
        LOCAL_KEY,
        JSON.stringify({
          messages: rows.map((r) => ({
            id: String(r.id),
            role: r.role === "aria" ? "aria" : "user",
            text: String(r.text),
            ts: Number(r.ts),
          })),
          memory: sanitizeMemory(value?.memory),
          affection: typeof value?.affection === "number" ? value.affection : 0,
        })
      );
    } catch {
      /* ignore */
    }
  })();

  return local;
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  if (!hasSupabase) return;
  void sbFetch("aria_messages", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(
      state.messages.map((m) => ({ id: m.id, role: m.role, text: m.text, ts: m.ts }))
    ),
  });
  void sbFetch("aria_state", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify([{ key: "main", value: { memory: state.memory, affection: state.affection } }]),
  });
}

export async function clearState(): Promise<void> {
  try {
    localStorage.removeItem(LOCAL_KEY);
  } catch {
    /* ignore */
  }
  await sbFetch("aria_messages?role=in.(user,aria)", { method: "DELETE", headers: { Prefer: "return=minimal" } });
  await sbFetch("aria_state?key=eq.main", { method: "DELETE", headers: { Prefer: "return=minimal" } });
}
