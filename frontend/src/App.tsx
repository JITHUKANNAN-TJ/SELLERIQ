import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { SellerProvider } from "./context/SellerContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AppShell from "./layout/AppShell";
import Dashboard from "./pages/Dashboard";
import Finance from "./pages/Finance";
import Marketing from "./pages/Marketing";
import Inventory from "./pages/Inventory";
import Customer from "./pages/Customer";
import Analyst from "./pages/Analyst";
import Verification from "./pages/Verification";
import Upload from "./pages/Upload";
import Analyze from "./pages/Analyze";
import Onboard from "./pages/Onboard";
import History from "./pages/History";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Register from "./pages/Register";

function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="flex items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center animate-pulse">
          <Sparkles size={20} className="text-white" />
        </div>
        <div className="text-sm text-zinc-500 dark:text-zinc-400">Loading SELLERIQ...</div>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <AuthProvider>
      <SellerProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/finance" element={<Finance />} />
                <Route path="/marketing" element={<Marketing />} />
                <Route path="/inventory" element={<Inventory />} />
                <Route path="/customer" element={<Customer />} />
                <Route path="/analyst" element={<Analyst />} />
                <Route path="/verification" element={<Verification />} />
                <Route path="/upload" element={<Upload />} />
                <Route path="/analyze" element={<Analyze />} />
                <Route path="/onboard" element={<Onboard />} />
                <Route path="/history" element={<History />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </SellerProvider>
    </AuthProvider>
  );
}
