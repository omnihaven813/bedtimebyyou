import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { CheckIcon, DownloadIcon, PlusIcon, CircleIcon, LoaderIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StoryStatus {
  status: "pending" | "processing" | "completed" | "failed";
  storyContent?: string;
  illustrationUrl?: string;
  pdfUrl?: string;
}

export default function Download() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Get order ID from URL parameters
  const orderId = new URLSearchParams(window.location.search).get("orderId");
  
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

  const handleDownloadPDF = async () => {
    if (!orderId) return;
    
    try {
      const response = await fetch(`/api/download-pdf/${orderId}`);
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
    return null;
  }

  // Show loading state
  if (!storyStatus || storyStatus.status === "processing") {
    return (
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
    );
  }

  // Show error state
  if (storyStatus.status === "failed") {
    return (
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
    );
  }

  // Show completed state with download options
  if (storyStatus.status === "completed" && storyStatus.storyContent) {
    const storyLines = storyStatus.storyContent.split('\n');
    const title = storyLines[0] || "Your Special Story";
    const preview = storyLines.slice(1).join('\n').substring(0, 200) + "...";

    return (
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

              {/* Story Preview */}
              <div className="bg-white/5 rounded-xl p-6 mb-8 text-left" data-testid="story-preview">
                <h3 className="font-semibold mb-3 text-center gradient-text" data-testid="story-title">
                  {title}
                </h3>
                <p className="text-white/80 text-sm" data-testid="story-preview-text">
                  {preview}
                </p>
                <div className="text-center mt-4">
                  <span className="text-xs text-white/60">
                    Preview • Full story: {Math.round(storyStatus.storyContent.length / 4)} words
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
    );
  }

  return null;
}
