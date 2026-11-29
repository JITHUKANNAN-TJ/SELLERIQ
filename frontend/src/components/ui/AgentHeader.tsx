import type { ReactNode } from "react";

interface AgentHeaderProps {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  accent: string;
  soft: string;
}

export default function AgentHeader({ icon, title, subtitle, accent, soft }: AgentHeaderProps) {
  return (
    <div className="mb-6 flex items-center gap-4 animate-fade-in-down">
      <div className="h-14 w-14 rounded-2xl flex items-center justify-center shadow-card transition-transform duration-200 hover:scale-105"
        style={{ background: `linear-gradient(135deg, ${soft}, ${soft}dd)`, color: accent }}>
        {icon}
      </div>
      <div className="flex-1">
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: accent }}>{title}</h1>
        {subtitle && <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}