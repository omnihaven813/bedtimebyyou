import { useLocation } from "wouter";
import HeroSection from "@/components/hero-section";
import Testimonials from "@/components/testimonials";
import FAQSection from "@/components/faq-section";
import { SparklesIcon } from "lucide-react";

export default function Home() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen" data-testid="home-page">
      <HeroSection />
      <Testimonials />
      <FAQSection />
      
      {/* Final CTA Section */}
      <section className="py-16 bg-gradient-to-r from-primary/20 to-secondary/20" data-testid="final-cta">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6" data-testid="final-cta-title">
            Ready to Create Magic Tonight?
          </h2>
          <p className="text-xl text-white/80 mb-8 max-w-2xl mx-auto" data-testid="final-cta-subtitle">
            Join thousands of parents who've discovered the joy of personalized bedtime stories.
          </p>
          <button
            onClick={() => setLocation("/checkout")}
            className="btn-primary"
            data-testid="button-final-cta"
          >
            Get Started Now - $7
            <SparklesIcon className="w-5 h-5 ml-2" />
          </button>
        </div>
      </section>
    </div>
  );
}
