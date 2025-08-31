import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { CheckIcon, ArrowRightIcon, SparklesIcon, LockIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import SEOHead from "@/components/seo-head";
import { AnimatedText, RevealText, StaggeredText } from "@/components/ui/animated-text";
import { AnimatedImage } from "@/components/ui/animated-image";
import { InteractiveStoryCard, PulsingHeart } from "@/components/ui/interactive-story-card";
import { motion } from "framer-motion";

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
                <motion.div 
                  className="w-20 h-20 bg-gradient-to-r from-success/20 to-primary/20 rounded-full flex items-center justify-center mx-auto mb-6"
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.5, duration: 0.4, ease: "easeOut" }}
                  >
                    <CheckIcon className="w-8 h-8 text-success" />
                  </motion.div>
                </motion.div>

                <RevealText delay={0.3} className="text-3xl font-bold mb-4" data-testid="success-title">
                  <AnimatedText 
                    text="Here's Your Free Sample! ✨" 
                    duration={1.5}
                    delay={0.8}
                    className="gradient-text"
                    onComplete={() => {}}
                  />
                </RevealText>

                <RevealText delay={1.2} className="text-white/80 mb-6" data-testid="success-subtitle">
                  This is just a taste of the magic. Full stories are 3x longer with more adventures, lessons, and details!
                </RevealText>
              </div>

              {/* Sample Illustration */}
              {trialStory.illustrationUrl && (
                <InteractiveStoryCard 
                  delay={1.8} 
                  className="mb-8" 
                  data-testid="sample-illustration"
                  glowOnHover={true}
                >
                  <div className="p-4">
                    <RevealText delay={2.2} className="text-lg font-semibold text-white mb-4 text-center">
                      <span className="flex items-center justify-center gap-2">
                        Sample Illustration <PulsingHeart className="w-5 h-5" />
                      </span>
                    </RevealText>
                    
                    <AnimatedImage
                      src={trialStory.illustrationUrl}
                      alt={`Illustration for ${trialStory.childName}'s story`}
                      delay={2.5}
                      showSparkles={true}
                      className="w-full"
                      data-testid="illustration-image"
                    />
                    
                    <motion.div 
                      className="mt-4 bg-gradient-to-t from-black/60 to-transparent p-4 rounded-lg"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 3, duration: 0.6 }}
                    >
                      <StaggeredText
                        text={`Custom illustration featuring ${trialStory.childName}`}
                        className="text-white text-sm text-center font-medium"
                        staggerDelay={0.05}
                        wordDelay={3.2}
                      />
                    </motion.div>
                  </div>
                </InteractiveStoryCard>
              )}

              {/* Story Preview */}
              <InteractiveStoryCard 
                delay={3.5} 
                className="mb-8" 
                data-testid="story-preview"
                glowOnHover={true}
                enableParallax={false}
              >
                <div className="p-6">
                  <motion.div 
                    className="text-white/90 leading-relaxed space-y-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 4, duration: 0.8 }}
                  >
                    {trialStory.storyContent.split('\n').map((paragraph, index) => (
                      <RevealText 
                        key={index} 
                        delay={4.2 + (index * 0.3)}
                        className="text-sm"
                      >
                        {paragraph}
                      </RevealText>
                    ))}
                  </motion.div>
                  
                  <motion.div 
                    className="mt-6 p-4 bg-gradient-to-r from-primary/10 to-secondary/10 rounded-lg border border-white/10"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 6, duration: 0.6 }}
                  >
                    <StaggeredText
                      text="✨ This sample story is ~200 words with 1 illustration"
                      className="text-center text-white/60 text-sm mb-2"
                      staggerDelay={0.03}
                      wordDelay={6.3}
                    />
                    <StaggeredText
                      text="Full stories can be any length you choose - from 2 to 20 pages!"
                      className="text-center text-white/80 text-sm font-semibold"
                      staggerDelay={0.03}
                      wordDelay={7}
                    />
                  </motion.div>
                </div>
              </InteractiveStoryCard>

              {/* Conversion CTA */}
              <motion.div 
                className="space-y-4"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 7.5, duration: 0.8 }}
              >
                <InteractiveStoryCard 
                  delay={7.8}
                  glowOnHover={true}
                  className="bg-gradient-to-r from-primary/20 to-secondary/20 border border-primary/30"
                >
                  <div className="p-6">
                    <RevealText delay={8} className="font-bold text-lg mb-2 text-center" data-testid="upgrade-title">
                      <AnimatedText
                        text="Love what you see? Get the full magical adventure!"
                        duration={2}
                        className="gradient-text"
                        showCursor={false}
                      />
                    </RevealText>
                    
                    <motion.div 
                      className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-white/80 mb-4"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 10, duration: 0.6 }}
                    >
                      {[
                        "📖 Choose your length: 2-20 pages",
                        "🎨 Multi-page beautiful illustrations", 
                        "💝 Deeper character development",
                        "🌟 Valuable life lessons woven in",
                        "📱 Print at home or read on screen",
                        "📚 3-story packs available ($12)"
                      ].map((feature, index) => (
                        <RevealText key={index} delay={10.2 + (index * 0.1)}>
                          {feature}
                        </RevealText>
                      ))}
                    </motion.div>
                    
                    <motion.div 
                      className="bg-yellow-500/10 rounded-lg p-3 mb-4 border border-yellow-500/20"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 11, duration: 0.5 }}
                    >
                      <StaggeredText
                        text="✨ Full stories include illustrations every 2 pages - just like real picture books!"
                        className="text-yellow-200 text-sm text-center font-medium"
                        staggerDelay={0.03}
                        wordDelay={11.3}
                      />
                    </motion.div>
                    
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 12, duration: 0.6 }}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Button
                        onClick={() => setLocation("/checkout")}
                        className="w-full btn-primary relative overflow-hidden"
                        data-testid="button-upgrade"
                      >
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-purple-400 to-pink-400 opacity-0"
                          whileHover={{ opacity: 0.2 }}
                          transition={{ duration: 0.3 }}
                        />
                        <LockIcon className="w-4 h-4 mr-2" />
                        Get Full Story - Just $7
                        <ArrowRightIcon className="w-4 h-4 ml-2" />
                      </Button>
                    </motion.div>
                  </div>
                </InteractiveStoryCard>

                <motion.div 
                  className="text-center"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 12.5, duration: 0.5 }}
                >
                  <motion.button
                    onClick={() => setLocation("/free-trial")}
                    className="text-white/60 hover:text-white underline text-sm transition-colors duration-300"
                    data-testid="button-another-trial"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    Try another free sample
                  </motion.button>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>
        </div>
      </>
    );
  }

  return null;
}