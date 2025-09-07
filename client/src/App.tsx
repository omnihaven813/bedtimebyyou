import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { initGA4, initMetaPixel } from "./lib/analytics";
import { useAnalytics } from "./hooks/use-analytics";
import { checkAndStoreReferralFromURL } from "./lib/referrals";
import Home from "@/pages/home";
import Checkout from "@/pages/checkout";
import StoryForm from "@/pages/story-form";
import Download from "@/pages/download";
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
import SubscriptionAccount from "@/pages/subscription-account";
import EpisodesToday from "@/pages/episodes-today";
import PaymentConfirmation from "@/pages/payment-confirmation";
import PostCheckout from "@/pages/post-checkout";
import Referrals from "@/pages/referrals";
import AdminPanel from "@/pages/admin-panel";
import TermsOfService from "@/pages/terms-of-service";
import SupabaseCallback from "@/pages/auth/supabase-callback";
import PrivacyPolicy from "@/pages/privacy-policy";
import Success from "@/pages/success";
import CancelPage from "@/pages/cancel";
import AdminAvatarPreview from "@/pages/admin/avatar-preview";
import AdminAvatarAB from "@/pages/admin/avatar-ab";
import AdminImagePrompt from "@/pages/admin/image-prompt";
import AdminCosts from "@/pages/admin/costs";
import CreateStoryOnetime from "@/pages/create-story-onetime";
import Library from "@/pages/library";
import OrderDownload from "@/pages/OrderDownload";
import OrderProgress from "@/components/OrderProgress";
import ProgressStepper from "@/components/progress-stepper";
import Navigation from "@/components/navigation";
import AdminTools from "@/pages/AdminTools";
import Attach from "@/pages/attach";
import { AuthProvider } from "@/contexts/AuthContext";
import { useLocation } from "wouter";

function Router() {
  const [location] = useLocation();
  const showStepper = ["/checkout", "/payment-confirmation", "/story-form", "/download", "/create-story-onetime"].some(path => location.startsWith(path));
  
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
          <Route path="/cancel" component={CancelPage} />
          <Route path="/free-trial" component={FreeTrial} />
          <Route path="/trial-preview" component={TrialPreview} />
          <Route path="/story-collections" component={StoryCollections} />
          <Route path="/collections" component={StoryCollections} />
          <Route path="/voice-cloning" component={VoiceCloning} />
          <Route path="/achievements" component={Achievements} />
          <Route path="/unlimited-stories" component={UnlimitedStories} />
          <Route path="/story-output/:orderId" component={StoryOutput} />
          <Route path="/story/:orderId" component={StoryOutput} />
          <Route path="/story-wizard" component={StoryWizard} />
          <Route path="/payment-confirmation" component={PaymentConfirmation} />
          <Route path="/post-checkout" component={PostCheckout} />
          <Route path="/account" component={Account} />
          <Route path="/library" component={Library} />
          <Route path="/subscription-account" component={SubscriptionAccount} />
          <Route path="/create-story" component={UnlimitedStories} />
          <Route path="/create-story-onetime" component={CreateStoryOnetime} />
          <Route path="/episodes/today" component={EpisodesToday} />
          <Route path="/referrals" component={Referrals} />
          <Route path="/admin" component={AdminPanel} />
          <Route path="/admin/avatar-preview" component={AdminAvatarPreview} />
          <Route path="/admin/avatar-ab" component={AdminAvatarAB} />
          <Route path="/admin/image-prompt" component={AdminImagePrompt} />
          <Route path="/admin/costs" component={AdminCosts} />
          <Route path="/admin/tools" component={AdminTools} />
          <Route path="/order/:id/progress">
            {(params) => <OrderProgress orderId={params.id} />}
          </Route>
          <Route path="/order/:id/download" component={OrderDownload} />
          <Route path="/terms" component={TermsOfService} />
          <Route path="/privacy" component={PrivacyPolicy} />
          <Route path="/success" component={Success} />
          <Route path="/attach" component={Attach} />
          <Route path="/auth/callback/supabase" component={SupabaseCallback} />
          <Route path="/create">
            {() => {
              window.location.href = '/story-wizard';
              return null;
            }}
          </Route>
          <Route path="/story-form">
            {() => {
              window.location.href = '/story-wizard';
              return null;
            }}
          </Route>
          <Route component={NotFound} />
        </Switch>
      </div>
    </div>
  );
}

function App() {
  // Initialize analytics and check for referral codes
  useEffect(() => {
    // Initialize analytics
    if (import.meta.env.VITE_GA4_ID || import.meta.env.VITE_META_PIXEL_ID) {
      initGA4();
      initMetaPixel();
    } else {
      console.log('Analytics not configured - set VITE_GA4_ID and VITE_META_PIXEL_ID to enable tracking');
    }
    
    // Check for referral code in URL
    checkAndStoreReferralFromURL();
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
