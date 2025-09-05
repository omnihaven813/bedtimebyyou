import React, { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { telemetryEvents } from "@/lib/telemetry";
import { CheckCircle, Package, FileText, Mic, Users, SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface OrderDetails {
  childName?: string;
  age?: number;
  storyLength?: string;
  includeAudio?: boolean;
  familyMembers?: string;
}

export default function PaymentConfirmation() {
  const [, nav] = useLocation();
  const [orderDetails, setOrderDetails] = useState<OrderDetails>({});
  const [redirectCountdown, setRedirectCountdown] = useState(5);

  useEffect(() => {
    // Acquire orderId from one of the following:
    // 1) URL param e.g., /payment/confirm/:orderId
    // 2) Query string ?orderId=...
    // 3) Stripe session metadata in local storage set earlier
    let orderId = "";

    // Example: get from query string
    try {
      const q = new URLSearchParams(window.location.search);
      orderId = q.get("orderId") || "";
    } catch {}

    // Fallback: localStorage (if you saved it before redirecting to Stripe)
    if (!orderId) {
      orderId = localStorage.getItem("last_order_id") || "";
    }

    // Try to retrieve order details from localStorage
    const storedDetails = localStorage.getItem("order_details");
    if (storedDetails) {
      try {
        setOrderDetails(JSON.parse(storedDetails));
      } catch {}
    }

    if (orderId) {
      // Track payment confirmation
      telemetryEvents.checkoutCompleted(orderId, 0);
      
      // Countdown and redirect to post-checkout for proper flow
      const countdownInterval = setInterval(() => {
        setRedirectCountdown(prev => {
          if (prev <= 1) {
            clearInterval(countdownInterval);
            nav(`/post-checkout?session_id=${orderId}`, { replace: true });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(countdownInterval);
    }
  }, [nav]);

  return (
    <div className="min-h-screen py-12">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 md:p-12 border border-white/20 text-center">
            {/* Success Icon */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-white" />
              </div>
            </div>

            {/* Success Message */}
            <h1 className="text-3xl md:text-4xl font-bold mb-4 text-white">
              Payment Successful!
            </h1>
            <p className="text-white/80 text-lg mb-8">
              Thank you for your purchase. Your magical story adventure is about to begin!
            </p>

            {/* Order Details */}
            <div className="bg-white/5 rounded-2xl p-6 mb-8 text-left">
              <h2 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                <Package className="w-5 h-5" />
                Order Details
              </h2>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-white/10">
                  <span className="text-white/60">Package</span>
                  <span className="text-white font-medium">Personalized Story</span>
                </div>
                {orderDetails.childName && (
                  <div className="flex justify-between items-center py-2 border-b border-white/10">
                    <span className="text-white/60">Child's Name</span>
                    <span className="text-white font-medium">{orderDetails.childName}</span>
                  </div>
                )}
                {orderDetails.age && (
                  <div className="flex justify-between items-center py-2 border-b border-white/10">
                    <span className="text-white/60">Age</span>
                    <span className="text-white font-medium">{orderDetails.age} years old</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-2 border-b border-white/10">
                  <span className="text-white/60">Story Length</span>
                  <span className="text-white font-medium">
                    {orderDetails.storyLength === 'short' ? '2-4 pages' : 
                     orderDetails.storyLength === 'long' ? '15-20 pages' : '6-12 pages'}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-white/10">
                  <span className="text-white/60">Illustrations</span>
                  <span className="text-white font-medium">✓ Included</span>
                </div>
                {orderDetails.includeAudio && (
                  <div className="flex justify-between items-center py-2 border-b border-white/10">
                    <span className="text-white/60">Audio Narration</span>
                    <span className="text-white font-medium">✓ Included</span>
                  </div>
                )}
              </div>
            </div>

            {/* What's Next */}
            <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 rounded-2xl p-6 mb-8">
              <h3 className="text-lg font-semibold mb-3 text-white">What happens next?</h3>
              <div className="space-y-3 text-left">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white font-semibold">1</span>
                  </div>
                  <div>
                    <p className="text-white/80">You'll be redirected to create your personalized story</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white font-semibold">2</span>
                  </div>
                  <div>
                    <p className="text-white/80">Fill in your child's details and preferences</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white font-semibold">3</span>
                  </div>
                  <div>
                    <p className="text-white/80">Download your custom story in minutes!</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Redirect Countdown */}
            <div className="mb-6">
              <p className="text-white/60 text-sm mb-2">
                Redirecting in {redirectCountdown} seconds...
              </p>
              <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-1000"
                  style={{ width: `${(5 - redirectCountdown) * 20}%` }}
                />
              </div>
            </div>

            {/* Manual Continue Button */}
            <Button
              onClick={() => nav("/story-form", { replace: true })}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold"
              data-testid="button-continue-to-story"
            >
              <SparklesIcon className="w-4 h-4 mr-2" />
              Continue to Create Story
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}