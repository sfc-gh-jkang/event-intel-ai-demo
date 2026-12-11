/** One tick per measured run: green for a run that matched the known answer, vermilion for one that did not. */
export function Ticks({ hits, n, label }: { hits: number; n: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-2" role="img" aria-label={`${label}: ${hits} of ${n} runs matched the known answer`}>
      <span className="ticks" aria-hidden>
        {Array.from({ length: n }, (_, i) => (
          <i key={i} className={i < hits ? 'hit' : 'miss'} />
        ))}
      </span>
      <span className="font-mono text-xs tabular-nums text-muted-foreground">{hits}/{n}</span>
    </span>
  );
}
