import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { MainLayout } from "@/components/layout/main-layout";

// Pages
import WorkbenchPage from "@/pages/workbench";
import ApprovalsPage from "@/pages/approvals";
import UploadPage from "@/pages/upload";
import DashboardPage from "@/pages/dashboard";
import AssistantPage from "@/pages/assistant";

function Router() {
  return (
    <MainLayout>
      <Switch>
        <Route path="/" component={WorkbenchPage} />
        <Route path="/approvals" component={ApprovalsPage} />
        <Route path="/upload" component={UploadPage} />
        <Route path="/dashboard" component={DashboardPage} />
        <Route path="/assistant" component={AssistantPage} />
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
