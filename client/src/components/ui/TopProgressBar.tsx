export function TopProgressBar({
  active,
  barClass = "bg-[#0f766e]",
}: {
  active: boolean;
  barClass?: string;
}) {
  if (!active) return null;

  return (
    <div
      role="progressbar"
      aria-label="Loading"
      className="h-1 w-full overflow-hidden bg-slate-100"
    >
      <div className={`animate-line-progress h-full w-1/3 rounded-full ${barClass}`} />
    </div>
  );
}
