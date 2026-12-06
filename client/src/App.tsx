import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";

import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

import {
PortalRedirect,
Registration,
RoleLogin,
RoleSelection,
} from "./pages/AccessFlow";

import ClaimForm from "./pages/ClaimForm";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import RolePortal from "./pages/RolePortal";

function Router() {
return ( <Switch> <Route path="/" component={RoleSelection} /> <Route path="/register" component={Registration} /> <Route path="/login" component={RoleLogin} />

  <Route path="/forgot-password" component={ForgotPassword} />
  <Route path="/reset-password" component={ResetPassword} />

  <Route path="/portal" component={PortalRedirect} />
  <Route path="/welcome" component={Home} />
  <Route path="/app" component={RolePortal} />
  <Route path="/submit-claim" component={ClaimForm} />
  <Route path="/404" component={NotFound} />

  <Route component={NotFound} />
</Switch>


);
}

export default function App() {
return ( <ErrorBoundary> <ThemeProvider defaultTheme="light"> <TooltipProvider> <Toaster richColors position="top-right" /> <Router /> </TooltipProvider> </ThemeProvider> </ErrorBoundary>
);
}
