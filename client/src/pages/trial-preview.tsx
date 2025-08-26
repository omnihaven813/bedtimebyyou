import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { CheckIcon, ArrowRightIcon, SparklesIcon, LockIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import SEOHead from "@/components/seo-head";

interface TrialStory {
  storyContent?: string;
  illustrationUrl?: string;
  childName?: string;
  status: "pending" | "processing" | "completed" | "failed";
}

export default function TrialPreview() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Get story ID from URL parameters
  const storyId = new URLSearchParams(window.location.search).get("storyId");
  
  const { data: trialStory, error } = useQuery<TrialStory>({
    queryKey: ["/api/trial-status", storyId],
    enabled: !!storyId,
    refetchInterval: (query) => {
      return query.state.data?.status === "completed" || query.state.data?.status === "failed" ? false : 2000;
    },
  });

  useEffect(() => {
    if (!storyId) {
      toast({
        title: "Missing Story",
        description: "Please start a free trial first",
        variant: "destructive",
      });
      setLocation("/free-trial");
    }
  }, [storyId, setLocation, toast]);

  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: "Failed to load your free trial story",
        variant: "destructive",
      });
    }
  }, [error, toast]);

  if (!storyId || !trialStory || trialStory.status === "processing") {
    return (
      <>
        <SEOHead 
          title="Creating Your Free Sample Story - Bedtime by You"
          description="Your free sample personalized bedtime story is being generated. Please wait while we create your preview."
          keywords="free trial story, sample bedtime story, AI story preview"
          canonical="https://bedtimebyyou.com/trial-preview"
        />
        <div className="min-h-screen magic-bg" data-testid="trial-loading">
        <section className="py-20">
          <div className="container mx-auto px-4 max-w-2xl text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 card-glow">
              <div className="animate-spin w-16 h-16 border-4 border-primary border-t-transparent rounded-full mx-auto mb-6"></div>
              <h2 className="text-2xl font-bold mb-4" data-testid="loading-title">
                Creating Your Free Sample Story...
              </h2>
              <p className="text-white/80" data-testid="loading-subtitle">
                Our storytelling wizards are crafting a personalized preview just for your child. This takes about 1 minute.
              </p>
            </div>
          </div>
        </section>
        </div>
      </>
    );
  }

  if (trialStory.status === "failed") {
    return (
      <>
        <SEOHead 
          title="Story Generation Error - Bedtime by You"
          description="There was an issue generating your free sample story. Please try again or contact support."
          keywords="trial story error, free sample problem, story generation failed"
          canonical="https://bedtimebyyou.com/trial-preview"
        />
        <div className="min-h-screen magic-bg" data-testid="trial-error">
        <section className="py-20">
          <div className="container mx-auto px-4 max-w-2xl text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 card-glow">
              <h2 className="text-2xl font-bold mb-4 text-destructive" data-testid="error-title">
                Story Generation Temporarily Unavailable
              </h2>
              <p className="text-white/80 mb-8" data-testid="error-message">
                We're experiencing high demand right now! Our AI storytellers are working hard to create magical stories for everyone. Please try again in a few minutes, or contact us for immediate assistance.
              </p>
              <Button 
                onClick={() => setLocation("/free-trial")} 
                className="btn-primary"
                data-testid="button-try-again"
              >
                Try Again
              </Button>
            </div>
          </div>
        </section>
        </div>
      </>
    );
  }

  if (trialStory.status === "completed" && trialStory.storyContent) {
    return (
      <>
        <SEOHead 
          title="Your Free Sample Story - Bedtime by You"
          description="Your free sample personalized bedtime story is ready! See your child's custom character and story preview."
          keywords="free trial story complete, sample bedtime story, personalized story preview"
          canonical="https://bedtimebyyou.com/trial-preview"
        />
        <div className="min-h-screen magic-bg" data-testid="trial-success">
        <section className="py-20">
          <div className="container mx-auto px-4 max-w-2xl">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 card-glow">
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-gradient-to-r from-success/20 to-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckIcon className="w-8 h-8 text-success" />
                </div>
                <h2 className="text-3xl font-bold mb-4" data-testid="success-title">
                  Here's Your Free Sample! ✨
                </h2>
                <p className="text-white/80 mb-6" data-testid="success-subtitle">
                  This is just a taste of the magic. Full stories are 3x longer with more adventures, lessons, and details!
                </p>
              </div>

              {/* Sample Illustration */}
              {trialStory.illustrationUrl && (
                <div className="mb-8" data-testid="sample-illustration">
                  <div className="bg-white/5 rounded-xl p-4">
                    <h3 className="text-lg font-semibold text-white mb-4 text-center">Sample Illustration</h3>
                    <div className="relative rounded-lg overflow-hidden">
                      <img 
                        src={trialStory.illustrationUrl} 
                        alt={`Illustration for ${trialStory.childName}'s story`}
                        className="w-full h-auto rounded-lg shadow-lg"
                        data-testid="illustration-image"
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                        <p className="text-white text-sm text-center font-medium">
                          Custom illustration featuring {trialStory.childName}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Story Preview */}
              <div className="bg-white/5 rounded-xl p-6 mb-8" data-testid="story-preview">
                <div className="text-white/90 leading-relaxed space-y-4">
                  {trialStory.storyContent.split('\n').map((paragraph, index) => (
                    <p key={index} className="text-sm">
                      {paragraph}
                    </p>
                  ))}
                </div>
                <div className="mt-6 p-4 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg border border-white/10">
                  <p className="text-center text-white/60 text-sm mb-2">
                    ✨ This sample story is ~200 words with 1 illustration
                  </p>
                  <p className="text-center text-white/80 text-sm font-semibold">
                    Full stories can be any length you choose - from 2 to 20 pages!
                  </p>
                </div>
              </div>

              {/* Conversion CTA */}
              <div className="space-y-4">
                <div className="bg-gradient-to-r from-primary/20 to-secondary/20 rounded-xl p-6 border border-primary/30">
                  <h3 className="font-bold text-lg mb-2 text-center" data-testid="upgrade-title">
                    Love what you see? Get the full magical adventure!
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-white/80 mb-4">
                    <div>📖 Choose your length: 2-20 pages</div>
                    <div>🎨 Multi-page beautiful illustrations</div>
                    <div>💝 Deeper character development</div>
                    <div>🌟 Valuable life lessons woven in</div>
                    <div>📱 Print at home or read on screen</div>
                    <div>📚 3-story packs available ($12)</div>
                  </div>
                  <div className="bg-yellow-500/10 rounded-lg p-3 mb-4 border border-yellow-500/20">
                    <p className="text-yellow-200 text-sm text-center font-medium">
                      ✨ Full stories include illustrations every 2 pages - just like real picture books!
                    </p>
                  </div>
                  <Button
                    onClick={() => setLocation("/checkout")}
                    className="w-full btn-primary"
                    data-testid="button-upgrade"
                  >
                    <LockIcon className="w-4 h-4 mr-2" />
                    Get Full Story - Just $7
                    <ArrowRightIcon className="w-4 h-4 ml-2" />
                  </Button>
                </div>

                <div className="text-center">
                  <button
                    onClick={() => setLocation("/free-trial")}
                    className="text-white/60 hover:text-white underline text-sm"
                    data-testid="button-another-trial"
                  >
                    Try another free sample
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
        </div>
      </>
    );
  }

  return null;
}