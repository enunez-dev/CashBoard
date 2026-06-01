import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import App from "@/App";
import { queryClient } from "@/lib/query-client";
import { BudgetMonthProvider } from "@/context/budget-month-context";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BudgetMonthProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </BudgetMonthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
