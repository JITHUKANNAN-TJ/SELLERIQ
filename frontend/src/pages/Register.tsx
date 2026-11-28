import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Card, CardHeader } from "../components/ui/Card";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await register(name, email, password);
      navigate("/onboard");
    } catch (ex: any) {
      setErr(ex.message || "Registration failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <div className="text-2xl font-bold tracking-tight">SELLERIQ</div>
          <div className="text-sm text-zinc-500">Create your account</div>
        </div>
        <Card>
          <CardHeader title="Register" />
          <form onSubmit={submit} className="p-5 space-y-4">
            <input className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
            <input className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-3 text-sm" type="password" placeholder="Password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
            <button disabled={busy} className="w-full py-2.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-medium disabled:opacity-50">
              {busy ? "Creating..." : "Create Account"}
            </button>
            {err && <div className="text-sm text-red-500 text-center">{err}</div>}
            <div className="text-center text-sm text-zinc-500">
              Already have an account? <Link to="/login" className="text-indigo-600 font-medium">Sign in</Link>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
