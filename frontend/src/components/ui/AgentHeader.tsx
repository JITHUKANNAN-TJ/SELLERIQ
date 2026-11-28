import type { ReactNode } from "react";

export default function AgentHeader({ icon, title, subtitle, accent, soft }: { icon: ReactNode; title: string; subtitle?: string; accent: string; soft: string }) {
  return (
    <div className="mb-6 flex items-center gap-4">
      <div className="h-12 w-12 rounded-2xl flex items-center justify-center" style={{ background: soft, color: accent }}>
        {icon}
      </div>
      <div>
        <h1 className="text-2xl font-bold tracking-tight" style={{ color: accent }}>{title}</h1>
        {subtitle && <p className="text-sm text-zinc-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}
