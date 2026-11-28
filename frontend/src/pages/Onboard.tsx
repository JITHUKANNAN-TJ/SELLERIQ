import { Building2 } from "lucide-react";
import { useState } from "react";
import { useSeller } from "../context/SellerContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import { api } from "../services/api";

export default function Onboard() {
  const { setSeller, refreshDashboard } = useSeller();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", business_type: "clothing", sales_channels: "", goals: "", challenges: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!form.name.trim()) { setErr("Business name is required"); return; }
    setBusy(true);
    try {
      const r = await api.onboard({ ...form, user_id: user?.id });
      setSeller({ id: r.seller_id, name: r.name, business_type: form.business_type, goals: form.goals });
      await refreshDashboard(r.seller_id);
      navigate("/upload");
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <AgentHeader icon={<Building2 size={22} />} title="Onboard Your Business" subtitle="Tell us about your store" accent="#64748b" soft="#f1f5f9" />
      <Card>
        <CardHeader title="Business Profile" accent="#64748b" />
        <div className="p-5 space-y-4">
          <input className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm" placeholder="Business name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm" value={form.business_type} onChange={(e) => setForm({ ...form, business_type: e.target.value })}>
            <option value="clothing">Clothing / Apparel</option>
            <option value="electronics">Electronics</option>
            <option value="handmade">Handmade Products</option>
            <option value="grocery">Grocery</option>
            <option value="general">General</option>
          </select>
          <input className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm" placeholder="Sales channels (e.g. Shopify, Amazon)" value={form.sales_channels} onChange={(e) => setForm({ ...form, sales_channels: e.target.value })} />
          <input className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm" placeholder="Business goals" value={form.goals} onChange={(e) => setForm({ ...form, goals: e.target.value })} />
          <input className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm" placeholder="Major challenges" value={form.challenges} onChange={(e) => setForm({ ...form, challenges: e.target.value })} />
          <button disabled={busy} onClick={submit} className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-medium disabled:opacity-50">
            {busy ? "Creating..." : "Create Profile"}
          </button>
          {err && <div className="text-sm text-red-500 text-center">{err}</div>}
        </div>
      </Card>
    </div>
  );
}
