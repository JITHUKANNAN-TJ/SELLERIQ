import { useState, useRef } from "react";
import { useSeller } from "../context/SellerContext";
import { EmptyState } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import { api } from "../services/api";
import { Upload as UploadIcon, Download, Database, Plus } from "lucide-react";

const TYPES = ["sales", "expenses", "inventory", "reviews", "products"];
const TYPE_LABELS: Record<string, string> = {
  sales: "Sales / Orders",
  expenses: "Expenses",
  inventory: "Inventory / Stock",
  reviews: "Customer Reviews",
  products: "Products",
};

export default function Upload() {
  const { seller, refreshDashboard } = useSeller();
  const [fileType, setFileType] = useState("auto");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [manualType, setManualType] = useState("sales");
  const [manualJson, setManualJson] = useState('{"product_name":"Cotton T-Shirt","quantity":2,"revenue":900}');
  const [showManual, setShowManual] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!seller) return <EmptyState title="No seller profile" hint="Register and onboard first." />;

  const handleFile = (f: File) => {
    setFile(f);
    setPreview(null);
    setMsg("");
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) handleFile(f);
  };

  const runPreview = async () => {
    if (!file) return;
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file_type", fileType);
      fd.append("file", file);
      fd.append("preview", "true");
      const res = await fetch(`http://localhost:8000/api/upload/${seller.id}`, { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      const d = await res.json();
      setPreview(d);
      if (d.detected_type && d.detected_type !== "unknown") setFileType(d.detected_type);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const confirmIngest = async () => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file_type", fileType === "auto" ? (preview?.detected_type || "sales") : fileType);
      fd.append("file", file);
      fd.append("preview", "false");
      const res = await fetch(`http://localhost:8000/api/upload/${seller.id}`, { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      const d = await res.json();
      setMsg(`Ingested ${d.rows_ingested} rows (${d.file_type}).${d.issue_count ? ` ${d.issue_count} validation issue(s).` : ""}`);
      setPreview(null);
      setFile(null);
      await refreshDashboard(seller.id);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const loadSample = async () => {
    setBusy(true);
    setMsg("");
    try {
      const r = await api.loadSample(seller.id);
      setMsg(`Loaded sample data: ${JSON.stringify(r.loaded)}`);
      await refreshDashboard(seller.id);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const submitManual = async () => {
    setBusy(true);
    setMsg("");
    try {
      const fd = new FormData();
      fd.append("file_type", manualType);
      fd.append("payload", manualJson);
      const res = await fetch(`http://localhost:8000/api/manual/${seller.id}`, { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      const d = await res.json();
      setMsg(`Added ${d.rows_ingested} row (${d.file_type}).`);
      await refreshDashboard(seller.id);
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const downloadTemplate = (t: string) => {
    window.open(`http://localhost:8000/api/templates/${t}`, "_blank");
  };

  return (
    <div className="space-y-6">
      <AgentHeader icon={<UploadIcon size={22} />} title="Upload Data" subtitle="Bring your business data in" accent="#64748b" soft="#f1f5f9" />

      {/* Sample data shortcut */}
      <Card>
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="font-medium text-sm">Try with sample data</div>
            <div className="text-xs text-zinc-500">Load the FashionHub demo dataset in one click to explore the app.</div>
          </div>
          <button disabled={busy} onClick={loadSample} className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-medium disabled:opacity-50 flex items-center gap-2">
            <Database size={16} /> Load sample
          </button>
        </div>
      </Card>

      {/* Templates */}
      <Card>
        <CardHeader title="Download templates" subtitle="Empty CSV templates with example rows" accent="#64748b" />
        <div className="p-5 flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button key={t} onClick={() => downloadTemplate(t)} className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1">
              <Download size={12} /> {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </Card>

      {/* Upload zone */}
      <Card>
        <CardHeader title="Upload file" subtitle="CSV or Excel. Columns are auto-detected." accent="#64748b" />
        <div className="p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {["auto", ...TYPES].map((t) => (
              <button key={t} onClick={() => setFileType(t)} className={`px-3 py-1.5 rounded-lg text-xs capitalize border ${fileType === t ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900" : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700"}`}>
                {t === "auto" ? "Auto-detect" : TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition ${drag ? "border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20" : "border-zinc-300 dark:border-zinc-700 hover:border-zinc-400"}`}
          >
            <input ref={inputRef} type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            <div className="flex justify-center mb-2 text-zinc-400"><UploadIcon size={28} /></div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">
              {file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : "Drag & drop a file here, or click to browse"}
            </div>
          </div>

          <div className="flex gap-2">
            <button disabled={!file || busy} onClick={runPreview} className="flex-1 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-medium disabled:opacity-50">
              {busy ? "Working..." : "Preview & validate"}
            </button>
            <button disabled={!file || busy || !preview} onClick={confirmIngest} className="flex-1 py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-medium disabled:opacity-50">
              Ingest
            </button>
          </div>
          {msg && <div className="text-sm text-center">{msg}</div>}
        </div>
      </Card>

      {/* Preview */}
      {preview && (
        <Card>
          <CardHeader title="Preview" subtitle={`${preview.row_count} rows · detected: ${preview.detected_type} · ${preview.issue_count} issue(s)`} accent="#64748b" />
          <div className="p-5 space-y-3">
            <div className="text-xs text-zinc-500">Column mapping: {Object.entries(preview.mapping || {}).map(([k, v]) => `${k}→${v}`).join(", ")}</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-zinc-500 border-b border-zinc-100 dark:border-zinc-800">
                    {preview.columns.map((c: string) => <th key={c} className="py-1 pr-3">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {preview.preview.map((row: any, i: number) => (
                    <tr key={i} className="border-b border-zinc-50 dark:border-zinc-800/50">
                      {preview.columns.map((c: string) => <td key={c} className="py-1 pr-3">{String(row[c] ?? "")}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {preview.issues.length > 0 && (
              <div className="text-xs text-amber-600 space-y-1">
                <div className="font-medium">Validation issues:</div>
                {preview.issues.slice(0, 10).map((iss: any, i: number) => (
                  <div key={i}>Row {iss.row} · {iss.field}: {iss.message}</div>
                ))}
                {preview.issues.length > 10 && <div>...and {preview.issues.length - 10} more</div>}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Manual entry */}
      <Card>
        <div className="p-5">
          <button onClick={() => setShowManual(!showManual)} className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            <Plus size={16} /> {showManual ? "Hide" : "Add a single record manually"}
          </button>
          {showManual && (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button key={t} onClick={() => setManualType(t)} className={`px-3 py-1.5 rounded-lg text-xs capitalize border ${manualType === t ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900" : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700"}`}>
                    {TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
              <textarea value={manualJson} onChange={(e) => setManualJson(e.target.value)} rows={3} className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-xs font-mono" />
              <button disabled={busy} onClick={submitManual} className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-medium disabled:opacity-50">
                {busy ? "Adding..." : "Add record"}
              </button>
              <div className="text-xs text-zinc-500">Enter a JSON object with the fields for the chosen type. Example above.</div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}