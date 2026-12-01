export type Any = Record<string, any>;
const BASE = (import.meta as any).env?.VITE_API_URL || ""; // empty = same origin (production single-service deploy)

export const getToken = () => localStorage.getItem("token");
export const setToken = (t: string | null) => (t ? localStorage.setItem("token", t) : localStorage.removeItem("token"));

async function req<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(opts.headers as any) };
  const tok = getToken();
  if (tok) headers.Authorization = `Bearer ${tok}`;
  const res = await fetch(BASE + path, { ...opts, headers });
  if (res.status === 401) {
    setToken(null);
    window.dispatchEvent(new Event("auth-expired"));
  }
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const j = await res.json();
      msg = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}
const post = (b: any) => ({ method: "POST", body: JSON.stringify(b) });

export const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export const api = {
  register: (b: Any) => req<{ access_token: string }>("/auth/register", post(b)),
  login: (b: Any) => req<{ access_token: string }>("/auth/login", post(b)),
  forgot: (b: Any) => req<{ ok: boolean; dev_code?: string }>("/auth/forgot", post(b)),
  resetPassword: (b: Any) => req<{ ok: boolean }>("/auth/reset", post(b)),
  me: () => req<Any>("/auth/me"),
  profile: () => req<Any | null>("/profile"),
  saveProfile: (b: Any) => req<Any>("/profile", { method: "PUT", body: JSON.stringify(b) }),
  weights: () => req<Any[]>("/profile/weights"),
  logWeight: (weight_kg: number) => req("/profile/weight", post({ weight_kg })),
  today: (day: string) => req<Any>(`/workouts/today?day=${day}`),
  week: (start?: string) => req<Any[]>(`/workouts/week${start ? `?start=${start}` : ""}`),
  logSet: (b: Any) => req("/workouts/log", post(b)),
  progress: (slug: string) => req<Any[]>(`/workouts/progress/${slug}`),
  heatmap: () => req<{ planned: Any; done: Any }>("/workouts/heatmap"),
  exercises: () => req<Any[]>("/exercises"),
  videos: (slug: string) => req<Any[]>(`/exercises/${slug}/videos`),
  alternatives: (slug: string) => req<Any[]>(`/exercises/${slug}/alternatives`),
  citations: () => req<Any[]>("/citations"),
  nutritionDay: (day: string) => req<Any>(`/nutrition/day?day=${day}`),
  swapOptions: (day: string, meal: string, i: number) => req<Any[]>(`/nutrition/swap-options?day=${day}&meal=${meal}&item_index=${i}`),
  swap: (b: Any) => req<Any>("/nutrition/swap", post(b)),
  chat: (b: Any) => req<{ reply: string; sources: Any[] }>("/advisor-chat", post(b)),
  chatHistory: () => req<Any[]>("/advisor-chat/history"),
  pdf: async () => {
    const res = await fetch(BASE + "/export-pdf", { headers: { Authorization: `Bearer ${getToken()}` } });
    if (!res.ok) throw new Error("PDF failed");
    return res.blob();
  },
};
