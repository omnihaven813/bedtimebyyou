import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { initGA4, initMetaPixel } from "./lib/analytics";
import { useAnalytics } from "./hooks/use-analytics";
import Home from "@/pages/home";
import Checkout from "@/pages/checkout";
import StoryForm from "@/pages/story-form";
import Download from "@/pages/download";
import Cancel from "@/pages/cancel";
import FreeTrial from "@/pages/free-trial";
import TrialPreview from "@/pages/trial-preview";
import StoryCollections from "@/pages/story-collections";
import VoiceCloning from "@/pages/voice-cloning";
import Achievements from "@/pages/achievements";
import UnlimitedStories from "@/pages/unlimited-stories";
import StoryOutput from "@/pages/story-output";
import StoryWizard from "@/pages/story-wizard";
import NotFound from "@/pages/not-found";
import Account from "@/pages/account";
import EpisodesToday from "@/pages/episodes-today";
import PaymentConfirmation from "@/pages/payment-confirmation";
import ProgressStepper from "@/components/progress-stepper";
import Navigation from "@/components/navigation";
import { AuthProvider } from "@/components/auth-provider";
import { useLocation } from "wouter";

function Router() {
  const [location] = useLocation();
  const showStepper = ["/checkout", "/payment-confirmation", "/story-form", "/download"].some(path => location.startsWith(path));
  
  // Track page views for analytics
  useAnalytics();

  return (
    <div className="min-h-screen magic-bg">
      <Navigation />
      {showStepper && <ProgressStepper currentPath={location} />}
      <div className="pt-16"> {/* Add top padding for fixed navigation */}
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/story-form" component={StoryForm} />
          <Route path="/download" component={Download} />
          <Route path="/cancel" component={Cancel} />
          <Route path="/free-trial" component={FreeTrial} />
          <Route path="/trial-preview" component={TrialPreview} />
          <Route path="/story-collections" component={StoryCollections} />
          <Route path="/collections" component={StoryCollections} />
          <Route path="/voice-cloning" component={VoiceCloning} />
          <Route path="/achievements" component={Achievements} />
          <Route path="/unlimited-stories" component={UnlimitedStories} />
          <Route path="/story-output/:orderId" component={StoryOutput} />
          <Route path="/story-wizard" component={StoryWizard} />
          <Route path="/payment-confirmation" component={PaymentConfirmation} />
          <Route path="/account" component={Account} />
          <Route path="/episodes/today" component={EpisodesToday} />
          <Route component={NotFound} />
        </Switch>
      </div>
    </div>
  );
}

function App() {
  // Initialize analytics when app loads
  useEffect(() => {
    if (import.meta.env.VITE_GA4_ID || import.meta.env.VITE_META_PIXEL_ID) {
      initGA4();
      initMetaPixel();
    } else {
      console.log('Analytics not configured - set VITE_GA4_ID and VITE_META_PIXEL_ID to enable tracking');
    }
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Router />
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
