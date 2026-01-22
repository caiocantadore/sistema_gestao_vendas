import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import Products from "./pages/Products";
import Stock from "./pages/Stock";
import Sales from "./pages/Sales";
import RecurringPurchases from "./pages/RecurringPurchases";
import PurchaseOrders from "./pages/PurchaseOrders";
import StockAlerts from "./pages/StockAlerts";
import MinimumStockSuggestions from "./pages/MinimumStockSuggestions";
import TeamManagement from "./pages/TeamManagement";
import AuditLog from "./pages/AuditLog";
import NotificationSettings from "./pages/NotificationSettings";
import Invoices from "./pages/Invoices";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/customers" component={Customers} />
      <Route path="/products" component={Products} />
      <Route path="/stock" component={Stock} />
      <Route path="/sales" component={Sales} />
      <Route path="/recurring-purchases" component={RecurringPurchases} />
      <Route path="/purchase-orders" component={PurchaseOrders} />
      <Route path="/stock-alerts" component={StockAlerts} />
      <Route path="/minimum-stock-suggestions" component={MinimumStockSuggestions} />
      <Route path="/team-management" component={TeamManagement} />
      <Route path="/audit-log" component={AuditLog} />
      <Route path="/notifications" component={NotificationSettings} />
      <Route path="/invoices" component={Invoices} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <DashboardLayout>
            <Router />
          </DashboardLayout>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
