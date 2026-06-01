import { Link } from "react-router-dom";

export function EmptyState(props: {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
}) {
  return (
    <section className="card p-8 text-center">
      <h3 className="text-2xl font-semibold text-slate-900">{props.title}</h3>
      <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600">{props.description}</p>
      {props.actionLabel && props.actionTo ? (
        <Link className="button-primary mt-6" to={props.actionTo}>
          {props.actionLabel}
        </Link>
      ) : null}
    </section>
  );
}
