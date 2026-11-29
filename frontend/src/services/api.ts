const BASE = import.meta.env.VITE_API_BASE || 
  (typeof window !== 'undefined' ? window.location.origin + '/api' : 'http://localhost:8000/api');

function getToken() {
  return localStorage.getItem("token") || "";
}

async function request(path: string, opts?: RequestInit) {
  const headers: any = { ...(opts?.headers || {}) };
  const t = getToken();
  if (t) headers["Authorization"] = `Bearer ${t}`;
  const res = await fetch(BASE + path, { ...opts, headers });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  register: (data: any) =>
    request("/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  login: (data: any) =>
    request("/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  me: () => request("/auth/me"),
  sellerByUser: (userId: number) => request(`/sellers/by-user/${userId}`),
  onboard: (data: any) =>
    request("/onboard", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  upload: (sellerId: number, fileType: string, file: File) => {
    const fd = new FormData();
    fd.append("file_type", fileType);
    fd.append("file", file);
    return request(`/upload/${sellerId}`, { method: "POST", body: fd });
  },
  analyze: (sellerId: number, question: string, refresh = false) =>
    request("/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seller_id: sellerId, question, refresh }) }),
  agentChat: (agent: string, sellerId: number, question: string, history: any[] = [], refresh = false) =>
    request(`/chat/${agent}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seller_id: sellerId, question, history, refresh }),
    }),
  dashboard: (sellerId: number) => request(`/dashboard/${sellerId}`),
  analyses: (sellerId: number) => request(`/analyses/${sellerId}`),
  loadSample: (sellerId: number) => request(`/load-sample/${sellerId}`, { method: "POST" }),
  aiStatus: () => request("/ai/status"),
  webResearch: () => request("/ai/web-research"),
  setWebResearch: (enabled: boolean) =>
    request("/ai/web-research", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled }) }),
  approve: (recId: number, status: string) =>
    request("/approvals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recommendation_id: recId, status }) }),
};
