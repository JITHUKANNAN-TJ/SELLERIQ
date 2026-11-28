export default function AgentHeader({ icon, title, subtitle, accent, soft }: { icon: string; title: string; subtitle?: string; accent: string; soft: string }) {
  return (
    <div className="mb-6 flex items-center gap-4">
      <div className="h-12 w-12 rounded-2xl flex items-center justify-center text-2xl" style={{ background: soft }}>
        {icon}
      </div>
      <div>
        <h1 className="text-2xl font-bold" style={{ color: accent }}>{title}</h1>
        {subtitle && <p className="text-sm text-zinc-500">{subtitle}</p>}
      </div>
    </div>
  );
}
