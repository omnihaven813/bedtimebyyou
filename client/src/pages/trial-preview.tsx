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

              {/* Value Comparison */}
              <motion.div
                className="mb-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 6.5, duration: 0.6 }}
              >
                <InteractiveStoryCard
                  delay={6.8}
                  className="bg-gradient-to-r from-yellow-500/10 to-amber-500/10 border border-yellow-500/20"
                >
                  <div className="p-4">
                    <RevealText delay={7} className="text-center font-bold text-yellow-200 mb-3">
                      ⭐ You've Seen the Preview - Now Experience the Full Magic! ⭐
                    </RevealText>
                    
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="text-white/60">
                        <p className="font-semibold text-white/80 mb-2">Free Sample:</p>
                        <ul className="space-y-1">
                          <li>• ~200 words</li>
                          <li>• 1 illustration</li>
                          <li>• Basic story arc</li>
                          <li>• Simple ending</li>
                        </ul>
                      </div>
                      <div className="text-white">
                        <p className="font-semibold text-yellow-200 mb-2">Full Story ($7):</p>
                        <ul className="space-y-1">
                          <li className="text-green-300">• 400-2000+ words</li>
                          <li className="text-green-300">• 5 stunning illustrations</li>
                          <li className="text-green-300">• Complete adventure</li>
                          <li className="text-green-300">• Meaningful life lessons</li>
                          <li className="text-green-300">• PDF download</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </InteractiveStoryCard>
              </motion.div>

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
                    <RevealText delay={8} className="font-bold text-xl mb-3 text-center" data-testid="upgrade-title">
                      <AnimatedText
                        text={`${trialStory.childName} Deserves the Complete Adventure! 🚀`}
                        duration={2}
                        className="gradient-text"
                        showCursor={false}
                      />
                    </RevealText>

                    <motion.div
                      className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-lg p-3 mb-4 border border-purple-500/20"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 9, duration: 0.5 }}
                    >
                      <p className="text-center text-white/90 font-medium">
                        🎁 <span className="text-yellow-200">LIMITED TIME:</span> Your child's character is saved for the next 24 hours!
                      </p>
                    </motion.div>
                    
                    <motion.div 
                      className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-white/90 mb-4"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 10, duration: 0.6 }}
                    >
                      {[
                        "📖 Choose 2-20 pages (you decide!)",
                        "🎨 5 Pixar-style illustrations", 
                        "💝 Deep emotional storytelling",
                        "🌟 Powerful life lessons",
                        "📱 Instant PDF download",
                        "🎵 Optional voice narration"
                      ].map((feature, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 10.2 + (index * 0.1) }}
                          className="flex items-center gap-2"
                        >
                          <motion.div
                            animate={{ scale: [1, 1.2, 1] }}
                            transition={{ delay: 10.4 + (index * 0.1), duration: 0.4 }}
                          >
                            {feature}
                          </motion.div>
                        </motion.div>
                      ))}
                    </motion.div>
                    
                    {/* Social Proof */}
                    <motion.div 
                      className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-lg p-3 mb-4 border border-green-500/20"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 11, duration: 0.5 }}
                    >
                      <div className="flex items-center justify-center gap-1 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <motion.span
                            key={i}
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 11.2 + (i * 0.1) }}
                            className="text-yellow-400 text-lg"
                          >
                            ⭐
                          </motion.span>
                        ))}
                      </div>
                      <StaggeredText
                        text="Join 10,000+ parents creating magical bedtime moments!"
                        className="text-green-200 text-sm text-center font-medium"
                        staggerDelay={0.03}
                        wordDelay={11.8}
                      />
                    </motion.div>

                    <motion.div 
                      className="bg-gradient-to-r from-amber-500/10 to-yellow-500/10 rounded-lg p-3 mb-6 border border-amber-500/20"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 12, duration: 0.5 }}
                    >
                      <StaggeredText
                        text="🎨 Every full story includes 5 beautiful Pixar-style illustrations perfectly matching your child!"
                        className="text-amber-200 text-sm text-center font-medium"
                        staggerDelay={0.03}
                        wordDelay={12.3}
                      />
                    </motion.div>
                    
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 13, duration: 0.6 }}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <Button
                        onClick={() => setLocation("/checkout")}
                        className="w-full btn-primary text-lg py-6 relative overflow-hidden shadow-lg"
                        data-testid="button-upgrade"
                      >
                        <motion.div
                          className="absolute inset-0 bg-gradient-to-r from-yellow-400 via-pink-400 to-purple-400 opacity-0"
                          whileHover={{ opacity: 0.3 }}
                          transition={{ duration: 0.3 }}
                        />
                        <motion.div
                          className="flex items-center justify-center gap-2"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ repeat: Infinity, duration: 2, delay: 13.5 }}
                        >
                          <SparklesIcon className="w-5 h-5" />
                          Get {trialStory.childName}'s Full Story - Only $7
                          <ArrowRightIcon className="w-5 h-5" />
                        </motion.div>
                      </Button>
                      
                      <motion.p
                        className="text-center text-xs text-white/60 mt-2"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 13.5 }}
                      >
                        🔒 Secure checkout • Instant delivery • 100% satisfaction guaranteed
                      </motion.p>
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