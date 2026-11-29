import { Building2, ArrowRight, Store, Globe, Target, AlertTriangle, Clock } from "lucide-react";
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
    setErr("");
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

  const BUSINESS_TYPES = [
    { value: "clothing", label: "Clothing / Apparel", icon: "👕" },
    { value: "electronics", label: "Electronics", icon: "📱" },
    { value: "handmade", label: "Handmade Products", icon: "🎨" },
    { value: "grocery", label: "Grocery", icon: "🛒" },
    { value: "general", label: "General", icon: "🏪" },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <AgentHeader icon={<Building2 size={22} />} title="Onboard Your Business" subtitle="Tell us about your store" accent="#64748b" soft="#f1f5f9" />

      {/* Business Type Selection */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <CardHeader title="Business Type" subtitle="Select your primary category" accent="#64748b" />
        <div className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {BUSINESS_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setForm({ ...form, business_type: t.value })}
                className={`p-4 rounded-xl border text-left transition-all ${
                  form.business_type === t.value
                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 shadow-lg shadow-indigo-500/10"
                    : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                }`}
              >
                <div className="text-2xl mb-2">{t.icon}</div>
                <div className="text-sm font-medium">{t.label}</div>
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Business Details */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.15s" }}>
        <CardHeader title="Business Profile" subtitle="Basic information about your store" accent="#64748b" />
        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
              <Store size={14} /> Business Name
            </label>
            <input
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              placeholder="e.g. FashionHub"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
              <Globe size={14} /> Sales Channels
            </label>
            <input
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              placeholder="e.g. Shopify, Amazon, Etsy"
              value={form.sales_channels}
              onChange={(e) => setForm({ ...form, sales_channels: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
              <Target size={14} /> Business Goals
            </label>
            <input
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              placeholder="e.g. Increase profit margin by 15%"
              value={form.goals}
              onChange={(e) => setForm({ ...form, goals: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-2">
              <AlertTriangle size={14} /> Major Challenges
            </label>
            <input
              className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              placeholder="e.g. Low margins, high returns"
              value={form.challenges}
              onChange={(e) => setForm({ ...form, challenges: e.target.value })}
            />
          </div>
        </div>
      </Card>

      {/* Submit */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <div className="p-5">
          {err && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 text-sm text-red-600 dark:text-red-400 animate-fade-in">
              {err}
            </div>
          )}
          <button
            disabled={busy}
            onClick={submit}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-medium disabled:opacity-50 hover:from-indigo-500 hover:to-purple-500 transition-all shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 group"
          >
            {busy ? (
              <>
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating profile...
              </>
            ) : (
              <>
                Create Profile
                <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </>
            )}
          </button>
          <div className="flex items-center gap-2 mt-4 text-xs text-zinc-400 justify-center">
            <Clock size={12} />
            <span>Takes less than a minute</span>
          </div>
        </div>
      </Card>
    </div>
  );
}