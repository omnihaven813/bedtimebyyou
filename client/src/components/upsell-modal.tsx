import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sparkles, Heart, Moon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface UpsellModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerEmail: string;
  sessionId: string;
}

export function UpsellModal({ isOpen, onClose, customerEmail, sessionId }: UpsellModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleUpsell = async () => {
    setIsLoading(true);
    try {
      const response = await apiRequest("POST", "/api/create-subscription-checkout", {
        customerEmail,
        sessionId
      });

      if (!response.ok) {
        const errorData = await response.json();
        if (errorData.hasActiveSubscription) {
          toast({
            title: "Already Subscribed",
            description: "You already have an active subscription!",
            variant: "default",
          });
          onClose();
          return;
        }
        throw new Error(errorData.error || "Failed to create subscription checkout");
      }

      const data = await response.json();
      if (data.url) {
        // Redirect to Stripe subscription checkout
        window.location.href = data.url;
      } else {
        throw new Error("No checkout URL received");
      }
    } catch (error: any) {
      console.error("Upsell error:", error);
      toast({
        title: "Upsell Error",
        description: error.message || "Failed to start subscription checkout",
        variant: "destructive",
      });
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-auto bg-gradient-to-b from-indigo-900 via-purple-900 to-pink-900 border-purple-500/20 text-white">
        <DialogHeader className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
          </div>
          
          <DialogTitle className="text-2xl font-bold text-center">
            Loved the story? 
          </DialogTitle>
          
          <h3 className="text-xl font-semibold text-purple-200">
            Continue the 30-day bedtime adventure
          </h3>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="text-center space-y-2">
            <p className="text-purple-100">
              Transform bedtime into an ongoing magical journey with personalized episodes every night.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <Moon className="w-4 h-4 text-blue-300" />
              <span className="text-purple-100">New episode unlocks instantly</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Heart className="w-4 h-4 text-pink-300" />
              <span className="text-purple-100">Ongoing character development</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Sparkles className="w-4 h-4 text-yellow-300" />
              <span className="text-purple-100">Voice narration included</span>
            </div>
          </div>

          <div className="space-y-3">
            <Button
              onClick={handleUpsell}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 text-lg"
              data-testid="button-start-adventure"
            >
              {isLoading ? "Processing..." : "Start the nightly adventure ($19.99/mo)"}
            </Button>
            
            <p className="text-center text-xs text-purple-200">
              Cancel anytime. Episode 1 unlocks instantly.
            </p>
            
            <Button
              onClick={onClose}
              variant="ghost"
              className="w-full text-purple-200 hover:text-white hover:bg-purple-500/20"
              data-testid="button-maybe-later"
            >
              Maybe later
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}