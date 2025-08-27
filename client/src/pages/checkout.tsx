import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ShieldCheckIcon, LockIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import SEOHead from "@/components/seo-head";

export default function Checkout() {
  const [hasExtraImages, setHasExtraImages] = useState(false);
  const [storyCount, setStoryCount] = useState<1 | 3>(1);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const calculateTotal = () => {
    let total = storyCount === 3 ? 12 : 7;
    if (hasExtraImages) total += 1.99;
    return total;
  };

  const handleCheckout = async () => {
    setIsLoading(true);
    try {
      console.log("Starting checkout with:", { hasExtraImages, storyCount });
      
      const response = await apiRequest("POST", "/api/create-checkout-session", {
        hasExtraImages,
        storyCount
      });
      
      console.log("Response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("Checkout data received:", data);
      
      if (data.url) {
        console.log("Redirecting to Stripe checkout:", data.url);
        // Add a small delay to ensure console logging
        setTimeout(() => {
          window.location.href = data.url;
        }, 100);
      } else {
        throw new Error("No checkout URL received from server");
      }
    } catch (error: any) {
      console.error("Checkout error details:", error);
      toast({
        title: "Checkout Error", 
        description: error.message || "Failed to start checkout process",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="pt-16 md:pt-20 min-h-screen" data-testid="checkout-page">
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

            {/* Main Product */}
            <div className="bg-gradient-to-r from-primary/20 to-secondary/20 rounded-xl p-6 mb-6 border-2 border-primary">
              <div className="text-center mb-4">
                <h3 className="text-lg font-bold mb-2" data-testid="base-package-title">
                  ✨ Personalized Bedtime Story
                </h3>
                <p className="text-sm text-white/80">
                  Includes cover image, custom character, and beautiful PDF
                </p>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-xl font-semibold mb-2" data-testid="main-product-title">
                    ✨ Personalized Bedtime Story
                  </h3>
                  <p className="text-white/80" data-testid="main-product-description">
                    Custom 600-800 word story featuring your child
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold" data-testid="main-product-price">
                    ${storyCount === 3 ? "12" : "7"}
                  </div>
                </div>
              </div>
            </div>

            {/* Upsells */}
            <div className="space-y-4 mb-8">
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

              <div className="bg-white/5 rounded-xl p-6 border border-white/20">
                <label className="flex items-center justify-between cursor-pointer">
                  <div className="flex items-center">
                    <Checkbox
                      checked={storyCount === 3}
                      onCheckedChange={(checked) => setStoryCount(checked ? 3 : 1)}
                      className="mr-4"
                      data-testid="checkbox-story-pack"
                    />
                    <div>
                      <h4 className="font-semibold" data-testid="upsell-pack-title">
                        📚 3-Story Adventure Pack
                      </h4>
                      <p className="text-white/70 text-sm" data-testid="upsell-pack-description">
                        Three unique stories instead of one (Save $9!)
                      </p>
                    </div>
                  </div>
                  <div className="text-lg font-semibold" data-testid="upsell-pack-price">
                    +$12
                  </div>
                </label>
              </div>
            </div>

            {/* Total */}
            <div className="border-t border-white/20 pt-6 mb-8">
              <div className="flex justify-between items-center text-xl font-bold">
                <span>Total:</span>
                <span data-testid="checkout-total">${calculateTotal()}</span>
              </div>
            </div>

            {/* Checkout Button */}
            <button
              onClick={handleCheckout}
              disabled={isLoading}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              data-testid="button-complete-purchase"
            >
              {isLoading ? "Processing..." : "Complete Purchase"}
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
