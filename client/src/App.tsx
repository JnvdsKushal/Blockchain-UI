import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import Bridge from "./pages/Bridge";
import Transactions from "./pages/Transactions";
import Security from "./pages/Security";
import Analytics from "./pages/Analytics";
import Navbar from "./components/Navbar";
import { ChainProvider } from "./contexts/ChainContext";

function Router() {
  const [location] = useLocation();

  return (
    <>
      <Navbar currentPage={location} />
      <div className="flex">
        <div className="flex-1 lg:ml-64">
          <Switch>
            <Route path="/" component={Landing} />
            <Route path="/dashboard" component={Dashboard} />
            <Route path="/bridge" component={Bridge} />
            <Route path="/transactions" component={Transactions} />
            <Route path="/security" component={Security} />
            <Route path="/analytics" component={Analytics} />
            <Route path="/404" component={NotFound} />
            <Route component={NotFound} />
          </Switch>
        </div>
      </div>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <ChainProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
        </ChainProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;