import { createContext, useContext, useState, useCallback } from "react";
import { api } from "../services/api";

export interface Seller {
  id: number;
  name: string;
  business_type: string;
  goals?: string;
}

interface Ctx {
  seller: Seller | null;
  setSeller: (s: Seller | null) => void;
  dashboard: any;
  refreshDashboard: (id: number) => Promise<void>;
  loading: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  lastAnalysis: any;
  setLastAnalysis: (a: any) => void;
}

const SellerContext = createContext<Ctx | null>(null);

export function SellerProvider({ children }: { children: React.ReactNode }) {
  const [seller, setSeller] = useState<Seller | null>(null);
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<any>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("theme") as "light" | "dark") || "light";
    }
    return "light";
  });

  const toggleTheme = useCallback(() => {
    setTheme((t) => {
      const next = t === "light" ? "dark" : "light";
      localStorage.setItem("theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  // apply on mount
  if (typeof window !== "undefined") {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }

  const refreshDashboard = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const d = await api.dashboard(id);
      setDashboard(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <SellerContext.Provider value={{ seller, setSeller, dashboard, refreshDashboard, loading, theme, toggleTheme, lastAnalysis, setLastAnalysis }}>
      {children}
    </SellerContext.Provider>
  );
}

export function useSeller() {
  const c = useContext(SellerContext);
  if (!c) throw new Error("useSeller must be used within SellerProvider");
  return c;
}
