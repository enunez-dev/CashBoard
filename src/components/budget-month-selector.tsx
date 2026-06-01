import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useBudgetMonthContext } from "@/context/budget-month-context";
import { useBudgetMonths, useCurrentBudgetMonth, useCreateBudgetMonth } from "@/hooks/use-budget-months";
import { getCurrentMonthParts } from "@/utils/budget";
import { formatMonthLabel } from "@/utils/format";

const EMPTY_MONTHS: Array<{
  id: number | string;
  year: number;
  month: number;
}> = [];

export function BudgetMonthSelector() {
  const { selectedBudgetMonthId, setSelectedBudgetMonthId } = useBudgetMonthContext();
  const { data: months = EMPTY_MONTHS } = useBudgetMonths();
  const { data: currentMonth } = useCurrentBudgetMonth();
  const createBudgetMonth = useCreateBudgetMonth();

  useEffect(() => {
    if (selectedBudgetMonthId) {
      return;
    }

    if (currentMonth?.id) {
      setSelectedBudgetMonthId(currentMonth.id);
      return;
    }

    if (months[0]?.id) {
      setSelectedBudgetMonthId(months[0].id);
    }
  }, [currentMonth?.id, months, selectedBudgetMonthId, setSelectedBudgetMonthId]);

  const { year, month } = getCurrentMonthParts();

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <select
        className="field min-w-56"
        value={selectedBudgetMonthId ?? ""}
        onChange={(event) => setSelectedBudgetMonthId(event.target.value || null)}
      >
        <option value="">Selecciona un mes</option>
        {months.map((entry) => (
          <option key={entry.id} value={String(entry.id)}>
            {formatMonthLabel(entry.year, entry.month)}
          </option>
        ))}
      </select>

      {!currentMonth ? (
        <button
          type="button"
          className="button-secondary"
          onClick={() =>
            createBudgetMonth.mutate(
              { year, month },
              {
                onSuccess: (created) => setSelectedBudgetMonthId(created.id),
              },
            )
          }
        >
          Crear mes actual
        </button>
      ) : null}

      <Link className="button-primary" to="/presupuestos">
        Gestionar mes
      </Link>
    </div>
  );
}
