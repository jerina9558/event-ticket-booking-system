export function SkeletonCard() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="h-48 bg-slate-200" />
      <div className="p-5 space-y-3">
        <div className="flex justify-between">
          <div className="h-3 w-16 rounded bg-slate-200" />
          <div className="h-4 w-20 rounded-full bg-slate-200" />
        </div>
        <div className="h-5 w-3/4 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="space-y-2 pt-2">
          <div className="h-3 w-2/3 rounded bg-slate-100" />
          <div className="h-3 w-1/2 rounded bg-slate-100" />
        </div>
        <div className="pt-3">
          <div className="h-10 w-full rounded-xl bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
