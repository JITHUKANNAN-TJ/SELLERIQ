export function Loading({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-zinc-500 dark:text-zinc-400 animate-fade-in">
      <div className="relative mb-4">
        <div className="h-10 w-10 rounded-full border-2 border-zinc-200 dark:border-zinc-700 animate-spin border-t-zinc-600 dark:border-t-zinc-300" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500 animate-pulse-soft" />
        </div>
      </div>
      <div className="text-sm font-medium">{text}</div>
      <div className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">This may take a moment</div>
    </div>
  );
}

export function EmptyState({ title, hint, icon, action }: { title: string; hint?: string; icon?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-zinc-500 dark:text-zinc-400 animate-fade-in">
      <div className="h-16 w-16 rounded-2xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-4 text-zinc-400 dark:text-zinc-500">
        {icon || <div className="text-2xl">—</div>}
      </div>
      <div className="font-medium text-zinc-700 dark:text-zinc-300">{title}</div>
      {hint && <div className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 text-center max-w-xs">{hint}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}