import { useLocation } from "wouter";
import HeroSection from "@/components/hero-section";
import PricingSection from "@/components/pricing-section";
import Testimonials from "@/components/testimonials";
import TestimonialsCarousel from "@/components/testimonials-carousel";
import FAQSection from "@/components/faq-section";
import SEOHead from "@/components/seo-head";
import { SparklesIcon } from "lucide-react";

export default function Home() {
  const [, setLocation] = useLocation();

  const homeStructuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Bedtime by You",
    "description": "AI-powered personalized bedtime story generator for children with custom illustrations and voice narration",
    "url": "https://bedtimebyyou.com",
    "applicationCategory": "EducationalApplication",
    "operatingSystem": "Web",
    "offers": [
      {
        "@type": "Offer",
        "name": "Complete Story",
        "price": "7.00",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "description": "Full 8-12 page personalized story with illustrations"
      },
      {
        "@type": "Offer",
        "name": "Story Collection",
        "price": "12.00",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "description": "3 complete stories with premium illustrations"
      },
      {
        "@type": "Offer",
        "name": "AI Voice Cloning",
        "price": "4.99",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "description": "Premium AI voice cloning add-on for personalized narration"
      },
      {
        "@type": "Offer",
        "name": "Unlimited Stories Subscription",
        "price": "19.99",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock",
        "description": "Monthly unlimited personalized stories with ongoing adventures"
      }
    ],
    "author": {
      "@type": "Organization",
      "name": "Bedtime by You"
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.9",
      "ratingCount": "10000"
    },
    "features": [
      "Personalized bedtime stories",
      "AI-generated Pixar-style illustrations",
      "Custom character creation",
      "Voice narration",
      "PDF download for printing",
      "Educational themes",
      "Cultural customization"
    ]
  };

  return (
    <div className="min-h-screen" data-testid="home-page">
      <SEOHead 
        title="Bedtime by You - AI-Powered Personalized Bedtime Stories for Children"
        description="Create magical personalized bedtime stories featuring your child as the hero. AI-generated stories with Pixar-style illustrations, voice narration, and custom characters. Instant PDF download for printing at home."
        keywords="personalized bedtime stories, AI children stories, custom bedtime books, personalized children books, AI story generator, bedtime story app, custom story books, children's literature, bedtime reading, personalized gifts for kids"
        canonical="https://bedtimebyyou.com/"
        structuredData={homeStructuredData}
      />
      <HeroSection />
      <PricingSection />
      <TestimonialsCarousel />
      <FAQSection />
      
      {/* Final CTA Section */}
      <section className="py-20 bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-blue-500/10" data-testid="final-cta">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 px-4 py-2 rounded-full border border-yellow-500/30 backdrop-blur-sm mb-6">
              <SparklesIcon className="w-4 h-4 text-yellow-400" />
              <span className="text-sm text-yellow-200 font-medium">Start Your Child's Adventure Tonight</span>
            </div>
            
            <h2 className="text-4xl md:text-5xl font-bold mb-6" data-testid="final-cta-title">
              Ready to See Your Child's
              <br />
              <span className="gradient-text">Face Light Up?</span>
            </h2>
            
            <p className="text-xl text-white/80 mb-12 max-w-2xl mx-auto leading-relaxed" data-testid="final-cta-subtitle">
              Join over 10,000 parents who've made bedtime the most magical part of their child's day. 
              Create memories that will last a lifetime.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-12">
              <button
                onClick={() => setLocation("/free-trial")}
                className="btn-primary text-xl px-12 py-5 h-auto group"
                data-testid="button-final-cta-trial"
              >
                <SparklesIcon className="w-6 h-6 mr-3 group-hover:animate-spin" />
                Try Free Sample Now
              </button>
              
              <div className="text-white/60 text-lg">or</div>
              
              <button
                onClick={() => setLocation("/checkout")}
                className="btn-secondary text-xl px-12 py-5 h-auto"
                data-testid="button-final-cta"
              >
                Create Full Story - $7
              </button>
            </div>
            
            {/* Trust indicators */}
            <div className="flex flex-wrap justify-center items-center gap-8 text-white/70 text-sm">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                  ✓
                </div>
                <span>30-Day Money Back Guarantee</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
                  ⚡
                </div>
                <span>Instant Download</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center">
                  ❤️
                </div>
                <span>10,000+ Happy Families</span>
              </div>
            </div>
            
            <div className="mt-8 pt-8 border-t border-white/20">
              <button
                onClick={() => setLocation("/collections")}
                className="text-purple-300 hover:text-purple-200 underline font-semibold text-lg"
                data-testid="button-collections-link"
              >
                📚 Explore Premium Story Collections →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
