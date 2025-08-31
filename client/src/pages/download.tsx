import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { CheckIcon, DownloadIcon, PlusIcon, CircleIcon, LoaderIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import SEOHead from "@/components/seo-head";
import { UpsellModal } from "@/components/upsell-modal";

interface StoryStatus {
  status: "pending" | "processing" | "completed" | "failed";
  storyContent?: string;
  illustrationUrl?: string;
  pdfUrl?: string;
  audioUrl?: string;
  voiceType?: string;
  storyType?: string;
  educationalTheme?: string;
  familyMembers?: string[];
  culturalElements?: string;
  isInteractive?: boolean;
  characterDescription?: string;
}

export default function Download() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showUpsell, setShowUpsell] = useState(false);
  const [upsellData, setUpsellData] = useState<{customerEmail: string, sessionId: string} | null>(null);
  
  // Get order ID and session ID from URL parameters
  const orderId = new URLSearchParams(window.location.search).get("orderId");
  const sessionId = new URLSearchParams(window.location.search).get("session_id");
  
  const { data: storyStatus, error } = useQuery<StoryStatus>({
    queryKey: ["/api/story-status", orderId],
    enabled: !!orderId,
    refetchInterval: (query) => {
      // Stop polling when story is completed or failed
      return query.state.data?.status === "completed" || query.state.data?.status === "failed" ? false : 2000;
    },
  });

  useEffect(() => {
    if (!orderId) {
      toast({
        title: "Missing Order",
        description: "Please complete the story form first",
        variant: "destructive",
      });
      setLocation("/checkout");
    }
  }, [orderId, setLocation, toast]);

  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: "Failed to check story status",
        variant: "destructive",
      });
    }
  }, [error, toast]);

  // Check for upsell eligibility when story is completed
  useEffect(() => {
    if (storyStatus?.status === "completed" && sessionId && !showUpsell) {
      // Check if this was a free sample and eligible for upsell
      fetch(`/api/upsell-check/${sessionId}`)
        .then(res => res.json())
        .then(data => {
          if (data.eligible && data.customerEmail) {
            setUpsellData({
              customerEmail: data.customerEmail,
              sessionId: sessionId
            });
            // Show upsell modal after a short delay
            setTimeout(() => {
              setShowUpsell(true);
            }, 2000);
          }
        })
        .catch(err => console.log('Upsell check error:', err));
    }
  }, [storyStatus, sessionId, showUpsell]);

  const handleDownloadPDF = async () => {
    if (!orderId) return;
    
    try {
      const response = await fetch(`/api/story-orders/${orderId}/download`);
      if (!response.ok) throw new Error("Download failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "story.pdf";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      toast({
        title: "Download Error",
        description: "Failed to download PDF",
        variant: "destructive",
      });
    }
  };

  if (!orderId) {
    return (
      <>
        <SEOHead 
          title="Download Your Story - Bedtime by You"
          description="Download your personalized AI-generated bedtime story as a high-quality PDF. Print at home or read digitally."
          keywords="download story, personalized bedtime story pdf, children's book download"
          canonical="https://bedtimebyyou.com/download"
        />
        <div className="pt-20 min-h-screen" data-testid="download-page">
          <div className="container mx-auto px-4">
            <p className="text-center">Please complete the story form first.</p>
          </div>
        </div>
      </>
    );
  }

  // Show loading state
  if (!storyStatus || storyStatus.status === "processing") {
    return (
      <>
        <SEOHead 
          title="Creating Your Story - Bedtime by You"
          description="Your personalized bedtime story is being generated. Please wait while our AI creates your magical adventure."
          keywords="generating story, personalized bedtime story, AI story creation"
          canonical="https://bedtimebyyou.com/download"
        />
        <div className="pt-20 min-h-screen" data-testid="download-loading">
          <section className="py-16">
          <div className="container mx-auto px-4 max-w-2xl text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 card-glow">
              <div className="animate-spin w-16 h-16 border-4 border-primary border-t-transparent rounded-full mx-auto mb-6"></div>
              <h2 className="text-2xl font-bold mb-4" data-testid="loading-title">
                Creating Your Magical Story...
              </h2>
              <p className="text-white/80 mb-6" data-testid="loading-subtitle">
                Our storytelling wizards are crafting a personalized adventure just for your child. This usually takes 2-3 minutes.
              </p>

              <div className="bg-white/5 rounded-xl p-4">
                <div className="flex items-center justify-center space-x-2 mb-2">
                  <CheckIcon className="w-4 h-4 text-success" />
                  <span className="text-sm" data-testid="status-payment">Payment confirmed</span>
                </div>
                <div className="flex items-center justify-center space-x-2 mb-2">
                  <LoaderIcon className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-sm" data-testid="status-generating">Generating story...</span>
                </div>
                <div className="flex items-center justify-center space-x-2 text-white/50">
                  <CircleIcon className="w-4 h-4" />
                  <span className="text-sm" data-testid="status-pdf">Creating PDF...</span>
                </div>
              </div>
            </div>
          </div>
        </section>
        </div>
      </>
    );
  }

  // Show error state
  if (storyStatus.status === "failed") {
    return (
      <>
        <SEOHead 
          title="Story Generation Error - Bedtime by You"
          description="There was an issue generating your personalized bedtime story. Please try again."
          keywords="story error, bedtime story problem, story generation failed"
          canonical="https://bedtimebyyou.com/download"
        />
        <div className="pt-20 min-h-screen" data-testid="download-error">
        <section className="py-16">
          <div className="container mx-auto px-4 max-w-2xl text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 card-glow">
              <h2 className="text-2xl font-bold mb-4 text-destructive" data-testid="error-title">
                Something Went Wrong
              </h2>
              <p className="text-white/80 mb-8" data-testid="error-message">
                We encountered an issue generating your story. Please try again or contact support.
              </p>
              <Button 
                onClick={() => setLocation("/checkout")} 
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

  // Show completed state with download options
  if (storyStatus.status === "completed" && storyStatus.storyContent) {
    const storyLines = storyStatus.storyContent.split('\n');
    const title = storyLines[0] || "Your Special Story";
    const preview = storyLines.slice(1).join('\n').substring(0, 200) + "...";

    return (
      <>
        <SEOHead 
          title="Download Your Story - Bedtime by You"
          description="Your personalized bedtime story is ready for download. Get your beautiful PDF story with custom illustrations."
          keywords="download bedtime story, personalized story pdf, custom children's book"
          canonical="https://bedtimebyyou.com/download"
        />
        <div className="pt-20 min-h-screen" data-testid="download-success">
        <section className="py-16">
          <div className="container mx-auto px-4 max-w-2xl text-center">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-12 card-glow">
              <div className="w-20 h-20 bg-gradient-to-r from-success/20 to-primary/20 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckIcon className="w-8 h-8 text-success" />
              </div>

              <h2 className="text-3xl font-bold mb-4" data-testid="success-title">
                Your Story is Ready! 🎉
              </h2>
              <p className="text-white/80 mb-8" data-testid="success-subtitle">
                Your personalized bedtime story is ready for download. Click the button below to get your beautiful PDF.
              </p>

              {/* Premium Features Showcase */}
              {(storyStatus.audioUrl || storyStatus.storyType !== 'single' || storyStatus.familyMembers?.length > 0 || storyStatus.culturalElements) && (
                <div className="mb-8 space-y-4">
                  {/* Story Type Badge */}
                  {storyStatus.storyType && storyStatus.storyType !== 'single' && (
                    <div className="flex justify-center">
                      <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 px-4 py-2 rounded-full border border-purple-500/30">
                        <span className="text-purple-300 font-semibold">
                          {storyStatus.storyType === 'series' && '📚 Series Adventure'}
                          {storyStatus.storyType === 'educational' && `🎓 Educational: ${storyStatus.educationalTheme}`}
                          {storyStatus.storyType === 'interactive' && '🎮 Interactive Adventure'}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Audio Player */}
                  {storyStatus.audioUrl && (
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 card-glow">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                          🎧
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-white">Audio Narration</h3>
                          <p className="text-white/60 text-sm">
                            {storyStatus.voiceType === 'parent' && 'Warm Parent Voice'}
                            {storyStatus.voiceType === 'character' && 'Playful Character Voice'}
                            {storyStatus.voiceType === 'professional' && 'Professional Narrator'}
                          </p>
                        </div>
                      </div>
                      <audio controls className="w-full bg-white/5 rounded-lg" data-testid="audio-player">
                        <source src={storyStatus.audioUrl} type="audio/mpeg" />
                        Your browser does not support the audio element.
                      </audio>
                    </div>
                  )}

                  {/* Family & Cultural Features */}
                  {(storyStatus.familyMembers?.length > 0 || storyStatus.culturalElements) && (
                    <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 card-glow">
                      <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        👨‍👩‍👧‍👦 Story Features
                      </h3>
                      <div className="grid gap-3">
                        {storyStatus.familyMembers?.length > 0 && (
                          <div className="flex items-center gap-2">
                            <span className="text-purple-300">Family Members:</span>
                            <span className="text-white/80">{storyStatus.familyMembers.join(', ')}</span>
                          </div>
                        )}
                        {storyStatus.culturalElements && (
                          <div className="flex items-center gap-2">
                            <span className="text-purple-300">Cultural Elements:</span>
                            <span className="text-white/80">{storyStatus.culturalElements}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Enhanced Story Preview with Interactive Elements */}
              <div className="bg-white/5 rounded-xl p-6 mb-8 text-left" data-testid="story-preview">
                <h3 className="font-semibold mb-3 text-center gradient-text" data-testid="story-title">
                  {title}
                </h3>
                
                {/* Interactive Story Content */}
                <div className="story-content max-h-96 overflow-y-auto space-y-3">
                  {storyStatus.storyContent.split('\n').slice(1, 10).map((line, index) => {
                    // Handle interactive choice points
                    if (line.includes('[CHOICE:')) {
                      const choices = line.replace(/\[CHOICE:\s*/, '').replace(/\]/, '').split(' / ');
                      return (
                        <div key={index} className="my-4 p-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-lg border border-blue-500/30">
                          <p className="text-blue-300 font-semibold mb-3">🎮 Interactive Choice:</p>
                          <div className="space-y-2">
                            {choices.map((choice, choiceIndex) => (
                              <div
                                key={choiceIndex}
                                className="p-2 bg-white/10 rounded text-white/80 text-sm"
                              >
                                {String.fromCharCode(65 + choiceIndex)}) {choice.trim()}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    
                    // Handle illustration tags
                    if (line.includes('[ILLUSTRATION:')) {
                      return (
                        <div key={index} className="my-3 p-2 bg-gradient-to-r from-green-500/20 to-teal-500/20 rounded border border-green-500/30 text-center">
                          <p className="text-green-300 text-sm">🎨 {line}</p>
                        </div>
                      );
                    }
                    
                    // Regular story text
                    return (
                      <p key={index} className="text-white/80 text-sm leading-relaxed">
                        {line}
                      </p>
                    );
                  })}
                  
                  {storyStatus.storyContent.split('\n').length > 10 && (
                    <div className="text-center py-4">
                      <p className="text-white/60 text-xs">... and much more in your full story!</p>
                    </div>
                  )}
                </div>
                
                <div className="text-center mt-4 pt-4 border-t border-white/20">
                  <span className="text-xs text-white/60">
                    Preview • Full story: {Math.round(storyStatus.storyContent.length / 4)} words
                    {storyStatus.isInteractive && ' • Interactive Choices'}
                    {storyStatus.audioUrl && ' • Audio Narration'}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <Button
                  onClick={handleDownloadPDF}
                  className="w-full btn-primary"
                  data-testid="button-download-pdf"
                >
                  <DownloadIcon className="w-5 h-5 mr-2" />
                  Download Story PDF
                </Button>

                <Button
                  onClick={() => setLocation("/checkout")}
                  className="w-full btn-secondary"
                  data-testid="button-create-another"
                >
                  <PlusIcon className="w-5 h-5 mr-2" />
                  Create Another Story
                </Button>
              </div>

              <div className="mt-8 pt-6 border-t border-white/20">
                <p className="text-sm text-white/60 mb-4" data-testid="share-message">
                  Love your story? Share it with friends!
                </p>
                <div className="flex justify-center space-x-4">
                  <button className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors">
                    <i className="fab fa-facebook-f"></i>
                  </button>
                  <button className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors">
                    <i className="fab fa-twitter"></i>
                  </button>
                  <button className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-colors">
                    <i className="fab fa-instagram"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
        </div>

        {/* Upsell Modal */}
        {showUpsell && upsellData && (
          <UpsellModal
            isOpen={showUpsell}
            onClose={() => setShowUpsell(false)}
            customerEmail={upsellData.customerEmail}
            sessionId={upsellData.sessionId}
          />
        )}
      </>
    );
  }

  return null;
}
