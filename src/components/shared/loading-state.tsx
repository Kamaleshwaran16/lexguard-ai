import { Card, CardContent } from '@/components/ui/card';

export function CardSkeleton() {
  return (
    <Card className="animate-pulse bg-slate-900/40">
      <CardContent className="p-6 space-y-4">
        <div className="h-4 bg-slate-800 rounded w-1/3" />
        <div className="h-8 bg-slate-800/80 rounded w-1/2" />
        <div className="h-3 bg-slate-800/50 rounded w-2/3" />
      </CardContent>
    </Card>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="w-full space-y-3 animate-pulse">
      <div className="h-10 bg-slate-900 rounded-lg border border-slate-800" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 bg-slate-900/50 rounded-lg border border-slate-800/60" />
      ))}
    </div>
  );
}

export function DetailPanelSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-pulse">
      <div className="h-[400px] bg-slate-900/60 rounded-xl border border-slate-800 p-6 space-y-4">
        <div className="h-4 bg-slate-800 rounded w-1/4" />
        <div className="h-20 bg-slate-800/50 rounded" />
        <div className="h-40 bg-slate-800/40 rounded" />
      </div>
      <div className="h-[400px] bg-slate-900/60 rounded-xl border border-slate-800 p-6 space-y-4">
        <div className="h-6 bg-slate-800 rounded w-2/3" />
        <div className="h-4 bg-slate-800/60 rounded w-1/3" />
        <div className="h-32 bg-slate-800/40 rounded" />
      </div>
    </div>
  );
}
