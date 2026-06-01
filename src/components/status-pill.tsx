import clsx from "clsx";

export function StatusPill({
  status,
  children,
}: {
  status: "healthy" | "warning" | "over";
  children: React.ReactNode;
}) {
  return (
    <span
      className={clsx("pill", {
        "bg-teal-100 text-teal-800": status === "healthy",
        "bg-amber-100 text-amber-800": status === "warning",
        "bg-rose-100 text-rose-800": status === "over",
      })}
    >
      {children}
    </span>
  );
}
