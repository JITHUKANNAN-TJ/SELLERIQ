import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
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
  if (loading) return <div className="flex items-center justify-center min-h-screen text-zinc-500">Loading...</div>;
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
