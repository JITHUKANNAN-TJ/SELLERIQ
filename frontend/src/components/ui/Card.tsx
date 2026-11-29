import type { ReactNode, CSSProperties } from "react";

export function Card({ children, className = "", style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`bg-white dark:bg-zinc-900 rounded-2xl shadow-card border border-zinc-200/80 dark:border-zinc-800/80 transition-all duration-200 hover:shadow-card-hover ${className}`} style={style}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, accent }: { title: string; subtitle?: string; accent?: string }) {
  return (
    <div className="px-5 py-4 border-b border-zinc-100 dark:border-zinc-800/60">
      <div className="flex items-center gap-2">
        {accent && <div className="h-1 w-4 rounded-full" style={{ background: accent }} />}
        <h2 className="text-base font-semibold tracking-tight" style={accent ? { color: accent } : undefined}>{title}</h2>
      </div>
      {subtitle && <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{subtitle}</p>}
    </div>
  );
}