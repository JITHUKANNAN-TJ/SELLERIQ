import type { ReactNode } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
  icon?: ReactNode;
  trend?: "up" | "down" | "flat";
  className?: string;
}

export default function KpiCard({ label, value, hint, accent, icon, trend, className = "" }: KpiCardProps) {
  const trendColors = {
    up: "text-emerald-600 dark:text-emerald-400",
    down: "text-red-500 dark:text-red-400",
    flat: "text-zinc-500",
  };

  const trendIcons = {
    up: <TrendingUp size={14} />,
    down: <TrendingDown size={14} />,
    flat: <Minus size={14} />,
  };

  return (
    <div className={`group bg-white dark:bg-zinc-900 rounded-2xl shadow-card border border-zinc-200/80 dark:border-zinc-800/80 p-5 transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 ${className}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 font-medium">{label}</div>
          <div className="text-2xl font-bold mt-1.5 tracking-tight" style={accent ? { color: accent } : undefined}>{value}</div>
          {hint && <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{hint}</div>}
          {trend && (
            <div className={`flex items-center gap-1 mt-1.5 text-xs font-medium ${trendColors[trend]}`}>
              {trendIcons[trend]}
              {trend === "up" && <span>Improving</span>}
              {trend === "down" && <span>Declining</span>}
              {trend === "flat" && <span>Stable</span>}
            </div>
          )}
        </div>
        {icon && (
          <div className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110"
            style={{ background: accent ? `${accent}15` : "#f4f4f5", color: accent || "#71717a" }}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}