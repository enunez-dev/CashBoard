export function PageHeader(props: { title: string; description: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">{props.title}</h2>
        <p className="mt-2 text-sm text-slate-600">{props.description}</p>
      </div>
      {props.actions ? <div>{props.actions}</div> : null}
    </div>
  );
}
