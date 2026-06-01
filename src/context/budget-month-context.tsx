import { createContext, useContext, useMemo, useState } from "react";

interface BudgetMonthContextValue {
  selectedBudgetMonthId: string | number | null;
  setSelectedBudgetMonthId: (value: string | number | null) => void;
}

const BudgetMonthContext = createContext<BudgetMonthContextValue | undefined>(undefined);

export function BudgetMonthProvider({ children }: { children: React.ReactNode }) {
  const [selectedBudgetMonthId, setSelectedBudgetMonthId] = useState<string | number | null>(null);

  const value = useMemo(
    () => ({
      selectedBudgetMonthId,
      setSelectedBudgetMonthId,
    }),
    [selectedBudgetMonthId],
  );

  return (
    <BudgetMonthContext.Provider value={value}>{children}</BudgetMonthContext.Provider>
  );
}

export function useBudgetMonthContext() {
  const context = useContext(BudgetMonthContext);

  if (!context) {
    throw new Error("useBudgetMonthContext must be used inside BudgetMonthProvider");
  }

  return context;
}
