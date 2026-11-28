import { useState } from "react";
import { useSeller } from "../context/SellerContext";
import { Upload as UploadIcon } from "lucide-react";
import { EmptyState } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import { api } from "../services/api";

const TYPES = ["sales", "expenses", "inventory", "reviews", "products"];

export default function Upload() {
  const { seller, refreshDashboard } = useSeller();
  const [fileType, setFileType] = useState("sales");
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (!seller) return <EmptyState title="No seller profile" hint="Onboard first." />;

  const submit = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const r = await api.upload(seller.id, fileType, file);
      setMsg(`Ingested ${r.rows_ingested} rows (${r.file_type})`);
      await refreshDashboard(seller.id);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <AgentHeader icon={<UploadIcon size={22} />} title="Upload Data" subtitle="CSV / Excel ingestion" accent="#64748b" soft="#f1f5f9" />
      <Card>
        <CardHeader title="Select file type" subtitle="Choose what the file contains" accent="#64748b" />
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setFileType(t)}
                className={`px-4 py-2 rounded-lg text-sm capitalize border ${fileType === t ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900" : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"}`}
              >
                {t}
              </button>
            ))}
          </div>
<label className="block border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-2xl p-8 text-center cursor-pointer hover:border-zinc-400">
            <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <div className="flex justify-center mb-2 text-zinc-400"><UploadIcon size={28} /></div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">
              {file ? file.name : "Click to choose a CSV/Excel file"}
            </div>
          </label>
          <button
            disabled={!file || busy}
            onClick={submit}
            className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-medium disabled:opacity-50"
          >
            {busy ? "Uploading..." : "Upload & Ingest"}
          </button>
          {msg && <div className="text-sm text-center">{msg}</div>}
        </div>
      </Card>
      <div className="text-xs text-zinc-500 text-center">
        Expected columns: sales (order_id, product_id, product_name, quantity, revenue, date) · expenses (category, amount, date) · inventory (product_id, product_name, stock, reorder_level) · reviews (product_id, product_name, rating, text) · products (product_id, name, category, cost, price)
      </div>
    </div>
  );
}
