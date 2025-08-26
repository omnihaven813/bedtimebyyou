import { ArrowRightIcon, SparklesIcon, UserPenIcon, HeartIcon, DownloadIcon } from "lucide-react";
import { useLocation } from "wouter";

export default function HeroSection() {
  const [, setLocation] = useLocation();

  return (
    <section className="relative overflow-hidden py-20" data-testid="hero-section">
      {/* Floating decorative elements */}
      <div className="absolute top-20 left-10 w-4 h-4 bg-accent rounded-full animate-twinkle"></div>
      <div
        className="absolute top-40 right-20 w-3 h-3 bg-secondary rounded-full animate-twinkle"
        style={{ animationDelay: "0.5s" }}
      ></div>
      <div
        className="absolute bottom-20 left-1/4 w-2 h-2 bg-primary rounded-full animate-twinkle"
        style={{ animationDelay: "1s" }}
      ></div>

      <div className="container mx-auto px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight" data-testid="hero-title">
            <span className="gradient-text">
              <SparklesIcon className="inline w-16 h-16 mb-2" />
              A Magical Bedtime Story
            </span>
            <br />
            <span className="text-white">Starring Your Child</span>
          </h1>
          <p className="text-xl md:text-2xl text-white/80 mb-8 max-w-2xl mx-auto" data-testid="hero-subtitle">
            Delivered in minutes. Personalized just for them. Watch their eyes light up as they become the hero of their
            own adventure.
          </p>

          <div className="space-y-4">
            <button
              onClick={() => setLocation("/free-trial")}
              className="btn-primary"
              data-testid="button-free-trial"
            >
              Try Free Sample Story
              <SparklesIcon className="w-5 h-5 ml-2" />
            </button>
            <div className="text-white/60 text-sm">
              Or{" "}
              <button
                onClick={() => setLocation("/checkout")}
                className="text-primary hover:text-secondary underline font-semibold"
                data-testid="button-start-checkout"
              >
                Get Full Story - $7
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-3xl mx-auto">
            <div className="text-center" data-testid="feature-personalized">
              <div className="w-16 h-16 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <UserPenIcon className="w-8 h-8 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">Personalized</h3>
              <p className="text-white/70 text-sm">Featuring your child's name, age, and favorite interests</p>
            </div>
            <div className="text-center" data-testid="feature-lessons">
              <div className="w-16 h-16 bg-gradient-to-r from-accent/20 to-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <HeartIcon className="w-8 h-8 text-accent" />
              </div>
              <h3 className="font-semibold mb-2">Cozy Lessons</h3>
              <p className="text-white/70 text-sm">Gentle life lessons wrapped in magical adventures</p>
            </div>
            <div className="text-center" data-testid="feature-pdf">
              <div className="w-16 h-16 bg-gradient-to-r from-secondary/20 to-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <DownloadIcon className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="font-semibold mb-2">Instant PDF</h3>
              <p className="text-white/70 text-sm">Beautiful, printable story ready in minutes</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
