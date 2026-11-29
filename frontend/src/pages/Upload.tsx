import { useState, useRef } from "react";
import { useSeller } from "../context/SellerContext";
import { EmptyState } from "../components/ui/Loading";
import { Card, CardHeader } from "../components/ui/Card";
import AgentHeader from "../components/ui/AgentHeader";
import { api } from "../services/api";
import { Upload as UploadIcon, Download, Database, Plus, FileText, CheckCircle2, AlertTriangle } from "lucide-react";

const TYPES = ["sales", "expenses", "inventory", "reviews", "products"];
const TYPE_LABELS: Record<string, string> = {
  sales: "Sales / Orders",
  expenses: "Expenses",
  inventory: "Inventory / Stock",
  reviews: "Customer Reviews",
  products: "Products",
};

const API_BASE = import.meta.env.VITE_API_BASE || (typeof window !== 'undefined' ? window.location.origin + '/api' : 'http://localhost:8000/api');

export default function Upload() {
  const { seller, refreshDashboard } = useSeller();
  const [fileType, setFileType] = useState("auto");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState<"success" | "error">("success");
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
      const res = await fetch(`${API_BASE}/upload/${seller.id}`, { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      const d = await res.json();
      setPreview(d);
      if (d.detected_type && d.detected_type !== "unknown") setFileType(d.detected_type);
    } catch (e: any) {
      setMsg(e.message);
      setMsgType("error");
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
      const res = await fetch(`${API_BASE}/upload/${seller.id}`, { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      const d = await res.json();
      setMsg(`Ingested ${d.rows_ingested} rows (${d.file_type}).${d.issue_count ? ` ${d.issue_count} validation issue(s).` : ""}`);
      setMsgType("success");
      setPreview(null);
      setFile(null);
      await refreshDashboard(seller.id);
    } catch (e: any) {
      setMsg(e.message);
      setMsgType("error");
    } finally {
      setBusy(false);
    }
  };

  const loadSample = async () => {
    setBusy(true);
    setMsg("");
    try {
      const r = await api.loadSample(seller.id);
      setMsg(`Loaded sample data: ${Object.entries(r.loaded).map(([k, v]) => `${v} ${k}`).join(", ")}`);
      setMsgType("success");
      await refreshDashboard(seller.id);
    } catch (e: any) {
      setMsg(e.message);
      setMsgType("error");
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
      const res = await fetch(`${API_BASE}/manual/${seller.id}`, { method: "POST", body: fd });
      if (!res.ok) throw new Error(await res.text());
      const d = await res.json();
      setMsg(`Added ${d.rows_ingested} row (${d.file_type}).`);
      setMsgType("success");
      await refreshDashboard(seller.id);
    } catch (e: any) {
      setMsg(e.message);
      setMsgType("error");
    } finally {
      setBusy(false);
    }
  };

  const downloadTemplate = (t: string) => {
    window.open(`${API_BASE}/templates/${t}`, "_blank");
  };

  return (
    <div className="space-y-6">
      <AgentHeader icon={<UploadIcon size={22} />} title="Upload Data" subtitle="Bring your business data in" accent="#64748b" soft="#f1f5f9" />

      {/* Sample data shortcut */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
        <div className="p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Database size={20} className="text-white" />
            </div>
            <div>
              <div className="font-medium text-sm">Try with sample data</div>
              <div className="text-xs text-zinc-500">Load the FashionHub demo dataset in one click to explore the app.</div>
            </div>
          </div>
          <button disabled={busy} onClick={loadSample} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium disabled:opacity-50 hover:from-indigo-500 hover:to-purple-500 transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2">
            {busy ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Database size={16} />}
            Load sample
          </button>
        </div>
      </Card>

      {/* Templates */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.15s" }}>
        <CardHeader title="Download templates" subtitle="Empty CSV templates with example rows" accent="#64748b" />
        <div className="p-5 flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button key={t} onClick={() => downloadTemplate(t)} className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 flex items-center gap-2 transition-colors font-medium">
              <Download size={14} className="text-zinc-400" /> {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
      </Card>

      {/* Upload zone */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
        <CardHeader title="Upload file" subtitle="CSV or Excel. Columns are auto-detected." accent="#64748b" />
        <div className="p-5 space-y-4">
          {/* File type selector */}
          <div className="flex flex-wrap gap-2">
            {["auto", ...TYPES].map((t) => (
              <button
                key={t}
                onClick={() => setFileType(t)}
                className={`px-4 py-2 rounded-xl text-xs capitalize border transition-all ${
                  fileType === t
                    ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900 dark:border-white shadow-lg"
                    : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                }`}
              >
                {t === "auto" ? "Auto-detect" : TYPE_LABELS[t]}
              </button>
            ))}
          </div>

          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200 ${
              drag
                ? "border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 scale-[1.01]"
                : file
                ? "border-emerald-300 bg-emerald-50 dark:bg-emerald-900/10"
                : "border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-600 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
            }`}
          >
            <input ref={inputRef} type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            <div className="flex justify-center mb-3">
              {file ? (
                <div className="h-14 w-14 rounded-2xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                  <CheckCircle2 size={28} className="text-emerald-600" />
                </div>
              ) : (
                <div className="h-14 w-14 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                  <FileText size={28} className="text-zinc-400" />
                </div>
              )}
            </div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400 font-medium">
              {file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : "Drag & drop a file here, or click to browse"}
            </div>
            {file && (
              <div className="text-xs text-zinc-400 mt-1">Click to change file</div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            <button disabled={!file || busy} onClick={runPreview} className="flex-1 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-medium disabled:opacity-50 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors flex items-center justify-center gap-2">
              {busy ? <div className="h-4 w-4 border-2 border-zinc-400 border-t-zinc-600 rounded-full animate-spin" /> : <FileText size={16} />}
              Preview & validate
            </button>
            <button disabled={!file || busy || !preview} onClick={confirmIngest} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-medium disabled:opacity-50 hover:from-emerald-500 hover:to-teal-500 transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2">
              {busy ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <CheckCircle2 size={16} />}
              Ingest
            </button>
          </div>

          {/* Message */}
          {msg && (
            <div className={`p-3 rounded-xl text-sm flex items-center gap-2 animate-fade-in ${
              msgType === "success"
                ? "bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/30"
                : "bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/30"
            }`}>
              {msgType === "success" ? <CheckCircle2 size={16} className="shrink-0" /> : <AlertTriangle size={16} className="shrink-0" />}
              {msg}
            </div>
          )}
        </div>
      </Card>

      {/* Preview */}
      {preview && (
        <Card className="animate-fade-in-up">
          <CardHeader title="Preview" subtitle={`${preview.row_count} rows · detected: ${preview.detected_type} · ${preview.issue_count} issue(s)`} accent="#64748b" />
          <div className="p-5 space-y-4">
            <div className="text-xs text-zinc-500">
              <span className="font-medium">Column mapping:</span>{" "}
              {Object.entries(preview.mapping || {}).map(([k, v]) => `${k}-${v}`).join(", ")}
            </div>
            <div className="overflow-x-auto scrollbar-thin rounded-xl border border-zinc-200 dark:border-zinc-700">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-zinc-500 bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-700">
                    {preview.columns.map((c: string) => <th key={c} className="py-3 px-4 font-medium">{c}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {preview.preview.map((row: any, i: number) => (
                    <tr key={i} className="border-b border-zinc-50 dark:border-zinc-800/50 hover:bg-zinc-50 dark:hover:bg-zinc-800/30">
                      {preview.columns.map((c: string) => <td key={c} className="py-2 px-4">{String(row[c] ?? "")}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {preview.issues.length > 0 && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30">
                <div className="text-xs font-medium text-amber-800 dark:text-amber-300 mb-2">Validation issues</div>
                <div className="space-y-1 text-xs text-amber-700 dark:text-amber-400">
                  {preview.issues.slice(0, 10).map((iss: any, i: number) => (
                    <div key={i}>Row {iss.row} · {iss.field}: {iss.message}</div>
                  ))}
                  {preview.issues.length > 10 && <div>...and {preview.issues.length - 10} more</div>}
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Manual entry */}
      <Card className="animate-fade-in-up" style={{ animationDelay: "0.25s" }}>
        <div className="p-5">
          <button onClick={() => setShowManual(!showManual)} className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100">
            <div className="h-8 w-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
              <Plus size={16} />
            </div>
            {showManual ? "Hide manual entry" : "Add a single record manually"}
          </button>
          {showManual && (
            <div className="mt-4 space-y-4 animate-fade-in-up">
              <div className="flex flex-wrap gap-2">
                {TYPES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setManualType(t)}
                    className={`px-4 py-2 rounded-xl text-xs capitalize border transition-all ${
                      manualType === t
                        ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900 dark:border-white shadow-lg"
                        : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                    }`}
                  >
                    {TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
              <textarea
                value={manualJson}
                onChange={(e) => setManualJson(e.target.value)}
                rows={4}
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all"
              />
              <button disabled={busy} onClick={submitManual} className="w-full py-3 rounded-xl bg-gradient-to-r from-zinc-900 to-zinc-700 dark:from-white dark:to-zinc-200 text-white dark:text-zinc-900 text-sm font-medium disabled:opacity-50 hover:from-zinc-800 hover:to-zinc-600 dark:hover:from-zinc-100 dark:hover:to-zinc-300 transition-all flex items-center justify-center gap-2">
                {busy ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus size={16} />}
                Add record
              </button>
              <div className="text-xs text-zinc-500">Enter a JSON object with the fields for the chosen type. Example above.</div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}