import clsx from "clsx";

export function ProgressBar(props: {
  value: number;
  tone?: "healthy" | "warning" | "over";
}) {
  const clamped = Math.min(Math.max(props.value, 0), 100);

  return (
    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={clsx("h-full rounded-full transition-all", {
          "bg-teal-600": props.tone === "healthy" || !props.tone,
          "bg-amber-500": props.tone === "warning",
          "bg-rose-600": props.tone === "over",
        })}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
