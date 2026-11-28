import { useState } from "react";
import { api } from "./services/api";

type View = "onboard" | "upload" | "analyze" | "dashboard";

export default function App() {
  const [view, setView] = useState<View>("onboard");
  const [sellerId, setSellerId] = useState<number | null>(null);
  const [sellerName, setSellerName] = useState("");

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 960, margin: "0 auto", padding: 16 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>SELLERIQ</h1>
        <nav style={{ display: "flex", gap: 8 }}>
          {(["onboard", "upload", "analyze", "dashboard"] as View[]).map((v) => (
            <button key={v} onClick={() => setView(v)} disabled={v !== "onboard" && !sellerId}>
              {v}
            </button>
          ))}
        </nav>
      </header>
      {sellerId && <p style={{ color: "#666" }}>Seller: {sellerName} (id {sellerId})</p>}
      {view === "onboard" && (
        <Onboard onDone={(id, name) => { setSellerId(id); setSellerName(name); setView("upload"); }} />
      )}
      {view === "upload" && sellerId && <Upload sellerId={sellerId} />}
      {view === "analyze" && sellerId && <Analyze sellerId={sellerId} />}
      {view === "dashboard" && sellerId && <Dashboard sellerId={sellerId} />}
    </div>
  );
}

function Onboard({ onDone }: { onDone: (id: number, name: string) => void }) {
  const [form, setForm] = useState({ name: "", business_type: "clothing", sales_channels: "", goals: "", challenges: "" });
  const [err, setErr] = useState("");
  return (
    <div>
      <h2>Onboard Seller</h2>
      <div style={{ display: "grid", gap: 8, maxWidth: 480 }}>
        <input placeholder="Business name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select value={form.business_type} onChange={(e) => setForm({ ...form, business_type: e.target.value })}>
          <option value="clothing">Clothing</option>
          <option value="electronics">Electronics</option>
          <option value="handmade">Handmade</option>
          <option value="grocery">Grocery</option>
          <option value="general">General</option>
        </select>
        <input placeholder="Sales channels" value={form.sales_channels} onChange={(e) => setForm({ ...form, sales_channels: e.target.value })} />
        <input placeholder="Goals" value={form.goals} onChange={(e) => setForm({ ...form, goals: e.target.value })} />
        <input placeholder="Challenges" value={form.challenges} onChange={(e) => setForm({ ...form, challenges: e.target.value })} />
        <button onClick={async () => {
          try { const r = await api.onboard(form); onDone(r.seller_id, r.name); }
          catch (e: any) { setErr(e.message); }
        }}>Create Profile</button>
        {err && <p style={{ color: "red" }}>{err}</p>}
      </div>
    </div>
  );
}

function Upload({ sellerId }: { sellerId: number }) {
  const [fileType, setFileType] = useState("sales");
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  return (
    <div>
      <h2>Upload Data (CSV/Excel)</h2>
      <select value={fileType} onChange={(e) => setFileType(e.target.value)}>
        {["sales", "expenses", "inventory", "reviews", "products"].map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button onClick={async () => {
        if (!file) return;
        try { const r = await api.upload(sellerId, fileType, file); setMsg(`Ingested ${r.rows_ingested} rows (${r.file_type})`); }
        catch (e: any) { setMsg(e.message); }
      }}>Upload</button>
      <p>{msg}</p>
    </div>
  );
}

function Analyze({ sellerId }: { sellerId: number }) {
  const [q, setQ] = useState("Why are my profits decreasing even though my sales are increasing?");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  return (
    <div>
      <h2>Ask SELLERIQ</h2>
      <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={3} style={{ width: "100%" }} />
      <button disabled={loading} onClick={async () => {
        setLoading(true);
        try { const r = await api.analyze(sellerId, q); setResult(r); }
        catch (e: any) { setResult({ error: e.message }); }
        setLoading(false);
      }}>{loading ? "Analyzing..." : "Analyze"}</button>
      {result && (
        <div style={{ marginTop: 16 }}>
          {result.error && <p style={{ color: "red" }}>{result.error}</p>}
          <h3>Selected agents</h3>
          <p>{(result.selected_agents || []).join(", ")}</p>
          <h3>Findings</h3>
          <ul>{(result.findings || []).map((f: string, i: number) => <li key={i}>{f}</li>)}</ul>
          <h3>Analyst insight</h3>
          <p>{result.analyst?.insight}</p>
          <ul>{(result.analyst?.combined_findings || []).map((f: string, i: number) => <li key={i}>{f}</li>)}</ul>
          <h3>Verification</h3>
          <p>Verified: {String(result.verification?.verified)} | Confidence: {result.verification?.confidence}</p>
          {result.verification?.issues?.length > 0 && <ul>{result.verification.issues.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}

function Dashboard({ sellerId }: { sellerId: number }) {
  const [data, setData] = useState<any>(null);
  return (
    <div>
      <h2>Dashboard</h2>
      <button onClick={async () => { try { setData(await api.dashboard(sellerId)); } catch (e: any) { setData({ error: e.message }); } }}>Load</button>
      {data && data.error && <p style={{ color: "red" }}>{data.error}</p>}
      {data && !data.error && (
        <div>
          <h3>Financial Summary</h3>
          <pre>{JSON.stringify(data.summary, null, 2)}</pre>
          <h3>Product Profitability</h3>
          <table border={1} cellPadding={4}>
            <thead><tr><th>Product</th><th>Qty</th><th>Revenue</th><th>Profit</th><th>Margin%</th></tr></thead>
            <tbody>
              {(data.product_profitability || []).map((p: any, i: number) => (
                <tr key={i}><td>{p.product_name}</td><td>{p.quantity_sold}</td><td>{p.revenue}</td><td>{p.profit}</td><td>{p.margin_pct}</td></tr>
              ))}
            </tbody>
          </table>
          <h3>Inventory</h3>
          <pre>{JSON.stringify(data.inventory, null, 2)}</pre>
          <h3>Sentiment</h3>
          <pre>{JSON.stringify(data.sentiment, null, 2)}</pre>
          <h3>Recommendations</h3>
          <ul>
            {(data.recommendations || []).map((r: any) => (
              <li key={r.id}>
                [{r.priority}] {r.title} — {r.status}
                {r.requires_approval && (
                  <>
                    <button onClick={async () => { await api.approve(r.id, "approved"); }}>Approve</button>
                    <button onClick={async () => { await api.approve(r.id, "rejected"); }}>Reject</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
