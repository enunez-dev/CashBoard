import { ArrowDownCircle, ArrowUpCircle, Landmark, Wallet } from "lucide-react";
import { formatCurrency } from "@/utils/format";

const iconMap = {
  income: ArrowUpCircle,
  budget: Landmark,
  spent: ArrowDownCircle,
  available: Wallet,
};

export function SummaryCard(props: {
  title: string;
  value: number;
  kind: keyof typeof iconMap;
  tone: string;
}) {
  const Icon = iconMap[props.kind];

  return (
    <article className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{props.title}</p>
          <h3 className="mt-3 text-3xl font-semibold text-slate-900">
            {formatCurrency(props.value)}
          </h3>
        </div>
        <div className="rounded-2xl p-3" style={{ backgroundColor: props.tone }}>
          <Icon className="h-5 w-5 text-slate-900" />
        </div>
      </div>
    </article>
  );
}
