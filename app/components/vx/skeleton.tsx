/** Placeholder with the rough shape of a loaded data step, so the page does not jump when the data arrives. */
export function StepSkeleton({ what, cards = 4, blocks = 3 }: { what: string; cards?: number; blocks?: number }) {
  return (
    <div aria-busy="true" role="status" aria-label={`Reading ${what} from Snowflake`} className="space-y-8">
      <div className="flex items-center gap-2 text-muted-foreground"><span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden />Reading {what} from Snowflake.</div>
      <div className="h-16 max-w-3xl animate-pulse border border-border bg-muted" aria-hidden />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-hidden>
        {Array.from({ length: cards }, (_, i) => <div key={i} className="h-36 animate-pulse border border-border bg-muted" />)}
      </div>
      {Array.from({ length: blocks }, (_, i) => <div key={i} className="h-56 animate-pulse border border-border bg-muted" aria-hidden />)}
    </div>
  );
}
