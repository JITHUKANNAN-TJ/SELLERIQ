const BASE = "http://localhost:8000/api";

async function request(path: string, opts?: RequestInit) {
  const res = await fetch(BASE + path, opts);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  onboard: (data: any) =>
    request("/onboard", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  upload: (sellerId: number, fileType: string, file: File) => {
    const fd = new FormData();
    fd.append("file_type", fileType);
    fd.append("file", file);
    return request(`/upload/${sellerId}`, { method: "POST", body: fd });
  },
  analyze: (sellerId: number, question: string) =>
    request("/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ seller_id: sellerId, question }) }),
  dashboard: (sellerId: number) => request(`/dashboard/${sellerId}`),
  analyses: (sellerId: number) => request(`/analyses/${sellerId}`),
  seller: (sellerId: number) => request(`/sellers/${sellerId}`),
  approve: (recId: number, status: string) =>
    request("/approvals", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recommendation_id: recId, status }) }),
};
