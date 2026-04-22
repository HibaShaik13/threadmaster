import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import NotFound from "@/pages/not-found";

import Home from "./pages/home";
import Hub from "./pages/dashboard/hub";
import VisualSimulation from "./pages/dashboard/visual";
import Compiler from "./pages/dashboard/compiler";
import Analyzer from "./pages/dashboard/analyzer";
import Chat from "./pages/dashboard/chat";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={Hub} /> {/* Redirect dashboard root to hub */}
      <Route path="/dashboard/hub" component={Hub} />
      <Route path="/dashboard/visual" component={VisualSimulation} />
      <Route path="/dashboard/compiler" component={Compiler} />
      <Route path="/dashboard/analyzer" component={Analyzer} />
      <Route path="/dashboard/chat" component={Chat} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="threadmaster-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
