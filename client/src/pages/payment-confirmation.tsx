import { useEffect, useState } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Clock, AlertCircle, Loader2 } from "lucide-react";

interface OrderStatusResponse {
  status: 'pending' | 'paid' | 'failed';
  orderId?: string;
  message: string;
}

export default function PaymentConfirmation() {
  const [, setLocation] = useLocation();
  const [pollingInterval, setPollingInterval] = useState(2000); // Start with 2 second intervals
  const [elapsedTime, setElapsedTime] = useState(0);

  // Get session_id from URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('session_id');

  if (!sessionId) {
    setLocation('/');
    return null;
  }

  // Poll for order status
  const { data: orderStatus, isLoading, error } = useQuery<OrderStatusResponse>({
    queryKey: ['/api/order-status', sessionId],
    queryFn: async () => {
      const response = await fetch(`/api/order-status?session_id=${sessionId}`);
      if (!response.ok) {
        throw new Error('Failed to check order status');
      }
      return response.json();
    },
    refetchInterval: (data: OrderStatusResponse | undefined) => 
      data?.status === 'pending' ? pollingInterval : false,
    retry: 3,
  });

  // Adjust polling interval based on elapsed time
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedTime(prev => {
        const newTime = prev + 1;
        
        // Gradually increase polling interval to reduce server load
        if (newTime > 30 && pollingInterval < 5000) {
          setPollingInterval(5000); // After 30 seconds, poll every 5 seconds
        } else if (newTime > 60 && pollingInterval < 10000) {
          setPollingInterval(10000); // After 1 minute, poll every 10 seconds
        }
        
        return newTime;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [pollingInterval]);

  // Redirect to story form when payment is confirmed
  useEffect(() => {
    if (orderStatus?.status === 'paid' && orderStatus.orderId) {
      // Give user a moment to see the success message
      setTimeout(() => {
        setLocation(`/story-form?order_id=${orderStatus.orderId}`);
      }, 2000);
    }
  }, [orderStatus, setLocation]);

  const handleRetryPayment = () => {
    // Go back to pricing page to retry payment
    setLocation('/');
  };

  const handleContactSupport = () => {
    // In a real app, this would open a support chat or email form
    window.open('mailto:support@bedtimebyyou.com?subject=Payment Issue&body=Session ID: ' + sessionId, '_blank');
  };

  if (isLoading && !orderStatus) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mb-4" />
            <p className="text-center text-gray-600">Checking payment status...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-red-600">Connection Error</CardTitle>
            <CardDescription>
              Unable to check payment status. Please check your connection and try again.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={() => window.location.reload()} 
              className="w-full"
              data-testid="button-retry-connection"
            >
              Retry Connection
            </Button>
            <Button 
              variant="outline" 
              onClick={handleContactSupport} 
              className="w-full"
              data-testid="button-contact-support"
            >
              Contact Support
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          {orderStatus?.status === 'paid' ? (
            <>
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" data-testid="icon-success" />
              <CardTitle className="text-green-600">Payment Confirmed!</CardTitle>
              <CardDescription>
                Your payment has been successfully processed. Redirecting to story creation...
              </CardDescription>
            </>
          ) : orderStatus?.status === 'failed' ? (
            <>
              <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" data-testid="icon-failed" />
              <CardTitle className="text-red-600">Payment Failed</CardTitle>
              <CardDescription>
                There was an issue processing your payment. Please try again.
              </CardDescription>
            </>
          ) : (
            <>
              <Clock className="h-12 w-12 text-blue-500 mx-auto mb-4 animate-pulse" data-testid="icon-pending" />
              <CardTitle className="text-blue-600">Processing Payment...</CardTitle>
              <CardDescription>
                Please wait while we confirm your payment. This usually takes a few seconds.
              </CardDescription>
            </>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          {orderStatus?.status === 'pending' && (
            <div className="text-center space-y-2">
              <div className="text-sm text-gray-500" data-testid="text-elapsed-time">
                Elapsed time: {Math.floor(elapsedTime / 60)}:{(elapsedTime % 60).toString().padStart(2, '0')}
              </div>
              <div className="text-xs text-gray-400">
                This process is usually completed within 30 seconds
              </div>
            </div>
          )}

          {orderStatus?.message && (
            <div 
              className="text-center text-sm text-gray-600 bg-gray-50 p-3 rounded-lg"
              data-testid="text-status-message"
            >
              {orderStatus.message}
            </div>
          )}

          {orderStatus?.status === 'failed' && (
            <div className="space-y-3">
              <Button 
                onClick={handleRetryPayment} 
                className="w-full"
                data-testid="button-retry-payment"
              >
                Try Again
              </Button>
              <Button 
                variant="outline" 
                onClick={handleContactSupport} 
                className="w-full"
                data-testid="button-contact-support-failed"
              >
                Contact Support
              </Button>
            </div>
          )}

          {orderStatus?.status === 'pending' && elapsedTime > 60 && (
            <div className="space-y-3">
              <div className="text-center text-sm text-amber-600 bg-amber-50 p-3 rounded-lg">
                Taking longer than expected? This can happen occasionally with card processing.
              </div>
              <Button 
                variant="outline" 
                onClick={handleContactSupport} 
                className="w-full"
                data-testid="button-contact-support-slow"
              >
                Contact Support
              </Button>
            </div>
          )}

          <div className="text-center text-xs text-gray-400">
            Session ID: {sessionId?.slice(0, 8)}...
          </div>
        </CardContent>
      </Card>
    </div>
  );
}