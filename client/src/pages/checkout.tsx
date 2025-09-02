import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ShieldCheckIcon, LockIcon, Home } from "lucide-react";
import { Link } from "wouter";
import { Checkbox } from "@/components/ui/checkbox";
import SEOHead from "@/components/seo-head";
import { telemetryEvents } from "@/lib/telemetry";

type PackageType = "single" | "pack" | "unlimited";

export default function Checkout() {
  const [hasExtraImages, setHasExtraImages] = useState(false);
  const [hasVoiceCloning, setHasVoiceCloning] = useState(false);
  const [packageType, setPackageType] = useState<PackageType>("single");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const calculateTotal = () => {
    let total = 0;
    if (packageType === "single") total = 7;
    else if (packageType === "pack") total = 12;
    else if (packageType === "unlimited") total = 19.99;
    
    if (hasExtraImages && packageType !== "unlimited") total += 1.99;
    if (hasVoiceCloning) total += 4.99;
    return total;
  };

  const handleCheckout = async () => {
    setIsLoading(true);
    try {
      console.log("Starting checkout with:", { hasExtraImages, hasVoiceCloning, packageType });
      
      // Get collection from URL if present
      const urlParams = new URLSearchParams(window.location.search);
      const collection = urlParams.get("collection");
      
      const response = await apiRequest("POST", "/api/create-checkout", {
        hasExtraImages,
        hasVoiceCloning,
        packageType,
        collection,
        storyCount: packageType === "pack" ? 3 : 1
      });
      
      console.log("Response received, parsing JSON...");
      const data = await response.json();
      console.log("Checkout data received:", data);
      
      // Save orderId to localStorage before redirecting to Stripe
      if (data.orderId) {
        localStorage.setItem("last_order_id", data.orderId);
        console.log("Saved orderId to localStorage:", data.orderId);
        // Track checkout started event
        telemetryEvents.checkoutStarted(data.orderId, packageType);
      }
      
      if (data.url) {
        console.log("Redirecting to Stripe checkout:", data.url);
        // Add a small delay to ensure console logging and localStorage saving
        setTimeout(() => {
          window.location.href = data.url;
        }, 100);
      } else {
        throw new Error("No checkout URL received from server");
      }
    } catch (error: any) {
      console.error("Checkout error details:", error);
      
      // Parse error message if it's a JSON response
      let errorMessage = error.message || "Failed to start checkout process";
      if (error.message && error.message.includes(":")) {
        // Extract the actual error from format like "500: {\"error\":\"message\"}"
        try {
          const parts = error.message.split(": ");
          if (parts.length > 1) {
            const jsonPart = parts.slice(1).join(": ");
            const parsed = JSON.parse(jsonPart);
            errorMessage = parsed.error || parsed.message || errorMessage;
          }
        } catch (e) {
          // Keep original message if parsing fails
        }
      }
      
      toast({
        title: "Checkout Error", 
        description: errorMessage,
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-16 md:pt-20 min-h-screen" data-testid="checkout-page">
      {/* Navigation Header */}
      <div className="container mx-auto px-4 py-4">
        <Link href="/" className="inline-flex items-center gap-2 text-white/70 hover:text-white transition-colors">
          <Home className="w-4 h-4" />
          Back to Home
        </Link>
      </div>
      <SEOHead 
        title="Checkout - Create Your Personalized Bedtime Story | Bedtime by You"
        description="Secure checkout for personalized AI bedtime stories. Choose story count, illustrations, and premium features. Instant PDF download after purchase."
        keywords="buy personalized bedtime stories, checkout bedtime story, AI story purchase, custom children's book checkout"
        canonical="https://bedtimebyyou.com/checkout"
      />
      <section className="py-8 md:py-16">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 md:p-8 card-glow">
            <h2 className="text-2xl md:text-3xl font-bold text-center mb-6 md:mb-8 px-2" data-testid="checkout-title">
              Choose Your Story Package
            </h2>

            {/* Promo Code Hint */}
            {import.meta.env.VITE_ALLOW_PROMO === 'true' && (
              <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl text-center">
                <p className="text-blue-200 text-sm">
                  💡 <strong>Have a promo code?</strong> Use code shown in your invite (e.g., BETA100) to claim a Free Sample during checkout.
                </p>
              </div>
            )}

            {/* Package Selection */}
            <div className="space-y-4 mb-8">
              <h3 className="text-lg font-semibold mb-4">Select Your Package</h3>
              
              {/* Single Story */}
              <div 
                className={`bg-white/5 rounded-xl p-6 border-2 cursor-pointer transition-all ${
                  packageType === "single" ? "border-primary bg-primary/10" : "border-white/20 hover:border-white/40"
                }`}
                onClick={() => setPackageType("single")}
                data-testid="package-single"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xl font-bold">Single Story</h4>
                    <p className="text-white/70">One personalized bedtime story with cover image</p>
                  </div>
                  <div className="text-2xl font-bold">$7</div>
                </div>
              </div>

              {/* 3-Story Pack */}
              <div 
                className={`bg-white/5 rounded-xl p-6 border-2 cursor-pointer transition-all relative ${
                  packageType === "pack" ? "border-primary bg-primary/10" : "border-white/20 hover:border-white/40"
                }`}
                onClick={() => setPackageType("pack")}
                data-testid="package-pack"
              >
                <div className="absolute -top-3 -right-1 bg-accent text-white text-xs px-3 py-1 rounded-full">
                  BEST VALUE
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xl font-bold">3-Story Adventure Pack</h4>
                    <p className="text-white/70">Three unique stories with cover images (Save $9!)</p>
                  </div>
                  <div className="text-2xl font-bold">$12</div>
                </div>
              </div>

              {/* Monthly Unlimited */}
              <div 
                className={`bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-xl p-6 border-2 cursor-pointer transition-all relative ${
                  packageType === "unlimited" ? "border-purple-400 bg-purple-500/20" : "border-purple-500/50 hover:border-purple-400"
                }`}
                onClick={() => setPackageType("unlimited")}
                data-testid="package-unlimited"
              >
                <div className="absolute -top-3 -right-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs px-3 py-1 rounded-full">
                  MOST POPULAR
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xl font-bold">Monthly Unlimited</h4>
                    <p className="text-white/70">Unlimited stories, ongoing adventures, voice narration & premium support</p>
                  </div>
                  <div className="text-2xl font-bold">$19.99<span className="text-sm font-normal">/month</span></div>
                </div>
              </div>
            </div>

            {/* Add-ons */}
            <div className="space-y-4 mb-8">
              <h3 className="text-lg font-semibold mb-4">Premium Add-ons</h3>

              {/* Extra Images Add-on */}
              {packageType !== "unlimited" && (
                <div className="bg-white/5 rounded-xl p-6 border border-white/20">
                  <label className="flex items-center justify-between cursor-pointer">
                    <div className="flex items-center">
                      <Checkbox
                        checked={hasExtraImages}
                        onCheckedChange={(checked) => setHasExtraImages(checked as boolean)}
                        className="mr-4"
                        data-testid="checkbox-extra-images"
                      />
                      <div>
                        <h4 className="font-semibold" data-testid="upsell-extra-images-title">
                          🎨 3 Extra Story Images Pack
                        </h4>
                        <p className="text-white/70 text-sm" data-testid="upsell-extra-images-description">
                          Three additional beautiful illustrations throughout your story
                        </p>
                      </div>
                    </div>
                    <div className="text-lg font-semibold" data-testid="upsell-extra-images-price">
                      +$1.99
                    </div>
                  </label>
                </div>
              )}

              {/* Voice Cloning Add-on */}
              <div className="bg-white/5 rounded-xl p-6 border border-white/20">
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center">
                    <Checkbox
                      checked={hasVoiceCloning}
                      onCheckedChange={(checked) => setHasVoiceCloning(checked as boolean)}
                      className="mr-4"
                      data-testid="checkbox-voice-cloning"
                    />
                    <div>
                      <h4 className="font-semibold" data-testid="upsell-voice-cloning-title">
                        🎤 AI Voice Cloning Premium Add-On
                      </h4>
                      <p className="text-white/70 text-sm" data-testid="upsell-voice-cloning-description">
                        Clone your voice for personalized narration of bedtime stories
                      </p>
                    </div>
                  </div>
                  <div className="text-lg font-semibold" data-testid="upsell-voice-cloning-price">
                    +$4.99
                  </div>
                </label>
              </div>

              {packageType === "unlimited" && (
                <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-6">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <ShieldCheckIcon className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-green-400">Everything Included!</h4>
                      <p className="text-white/70 text-sm">
                        Unlimited stories, extra images, ongoing adventures, voice narration & premium support
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Total */}
            <div className="border-t border-white/20 pt-6 mb-8">
              <div className="flex justify-between items-center text-xl font-bold">
                <span>Total:</span>
                <span data-testid="checkout-total">
                  ${calculateTotal()}{packageType === "unlimited" ? "/month" : ""}
                </span>
              </div>
              {packageType === "unlimited" && (
                <p className="text-white/60 text-sm mt-2 text-center">
                  Cancel anytime. No long-term commitment.
                </p>
              )}
            </div>

            {/* Checkout Button */}
            <button
              onClick={handleCheckout}
              disabled={isLoading}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="button-complete-purchase"
            >
              {isLoading ? "Processing..." : packageType === "unlimited" ? "Start Subscription" : "Complete Purchase"}
              <LockIcon className="w-5 h-5 ml-2" />
            </button>

            <p className="text-center text-sm text-white/60 mt-4" data-testid="payment-security">
              <ShieldCheckIcon className="w-4 h-4 inline mr-1" />
              Secure payment powered by Stripe
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
