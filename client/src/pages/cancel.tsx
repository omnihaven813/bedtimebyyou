import { useLocation } from "wouter";
import { ArrowLeftIcon, HeartIcon } from "lucide-react";
import SEOHead from "@/components/seo-head";

export default function Cancel() {
  const [, setLocation] = useLocation();

  return (
    <>
      <SEOHead 
        title="Order Cancelled - Bedtime by You"
        description="Your order was cancelled, but your child's magical adventure is still waiting. Come back anytime to create personalized bedtime stories."
        keywords="order cancelled, bedtime story order, payment cancelled"
        canonical="https://bedtimebyyou.com/cancel"
      />
      <div className="pt-20 min-h-screen" data-testid="cancel-page">
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-2xl text-center">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 card-glow">
            <div className="w-20 h-20 bg-gradient-to-r from-accent/20 to-secondary/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <HeartIcon className="w-8 h-8 text-accent" />
            </div>

            <h2 className="text-3xl font-bold mb-4" data-testid="cancel-title">
              No Worries!
            </h2>
            <p className="text-white/80 mb-8" data-testid="cancel-message">
              We understand. Creating the perfect bedtime story takes time to think about. Your child's magical adventure will be here waiting whenever you're ready.
            </p>

            <div className="space-y-4">
              <button
                onClick={() => setLocation("/")}
                className="w-full btn-primary"
                data-testid="button-back-to-landing"
              >
                <ArrowLeftIcon className="w-5 h-5 mr-2" />
                Back to Stories
              </button>

              <p className="text-sm text-white/60" data-testid="contact-info">
                Questions? Email us at{" "}
                <a
                  href="mailto:hello@bedtimebyyou.com"
                  className="text-primary hover:text-secondary transition-colors"
                >
                  hello@bedtimebyyou.com
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
      </div>
    </>
  );
}
