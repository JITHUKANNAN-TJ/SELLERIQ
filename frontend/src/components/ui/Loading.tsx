export function Loading({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex items-center justify-center py-12 text-zinc-500">
      <div className="animate-spin h-5 w-5 border-2 border-zinc-300 border-t-zinc-700 rounded-full mr-3" />
      {text}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="text-center py-12 text-zinc-500">
      <div className="text-3xl mb-2 opacity-40">—</div>
      <div className="font-medium">{title}</div>
      {hint && <div className="text-xs mt-1">{hint}</div>}
    </div>
  );
}
