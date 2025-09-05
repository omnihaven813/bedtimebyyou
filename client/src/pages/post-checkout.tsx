import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, Mail, User, ArrowRight, Loader2, BookOpen } from "lucide-react";
import SEOHead from "@/components/seo-head";
import { useAuth } from "@/contexts/AuthContext";

interface OrderInfo {
  id: string;
  childName: string;
  email: string;
  status: string;
  requiresStoryDetails: boolean;
}

export default function PostCheckout() {
  // AUTOCALL_AUTOLOGIN
  const [, setLocation] = useLocation();
  useEffect(() => {
    const sid = new URLSearchParams(window.location.search).get('session_id') || '';
    if (!sid) return;
    (async () => {
      try {
        // First, auto-login to set the session cookie
        const loginRes = await fetch(`/api/autologin?session_id=${encodeURIComponent(sid)}`, { credentials: 'include' });
        const loginData = await loginRes.json();
        
        if (loginData && loginData.ok) {
          // Then fetch order info to determine where to redirect
          const orderRes = await fetch(`/api/checkout/verify?session_id=${sid}`);
          const orderInfo = await orderRes.json();
          
          if (orderInfo) {
            // Route based on order status - same logic as authenticated flow
            if (orderInfo.requiresStoryDetails) {
              setLocation(`/story-form?order_id=${orderInfo.id}`);
            } else if (orderInfo.status === 'paid' || orderInfo.status === 'working') {
              setLocation(`/story/${orderInfo.id}`);
            } else if (orderInfo.status === 'completed') {
              setLocation(`/story/${orderInfo.id}`);
            } else {
              // Fallback to create if status is unclear
              setLocation(`/story-form?session_id=${sessionId}`);
            }
          } else {
            // If can't get order info, go to create as fallback
            setLocation(`/story-form?session_id=${sessionId}`);
          }
        }
      } catch {}
    })();
  }, [setLocation]);
  const { toast } = useToast();
  const { user, isAuthenticated, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  
  // Get session ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const sessionId = urlParams.get('session_id');
  
  // Fetch order information
  const { data: orderInfo, isLoading: orderLoading } = useQuery<OrderInfo>({
    queryKey: ['/api/checkout/verify', sessionId],
    queryFn: async () => {
      const response = await fetch(`/api/checkout/verify?session_id=${sessionId}`);
      if (!response.ok) throw new Error('Failed to verify order');
      return response.json();
    },
    enabled: !!sessionId,
  });
  
  useEffect(() => {
    // If no session ID, redirect to home
    if (!sessionId) {
      setLocation('/');
      return;
    }
    
    // If already authenticated and order is ready, redirect appropriately
    if (isAuthenticated && orderInfo) {
      if (orderInfo.status === 'completed') {
        setLocation(`/story-form?session_id=${sessionId}`);
      } else if (orderInfo.requiresStoryDetails) {
        setLocation(`/story-form?order_id=${orderInfo.id}`);
      } else if (orderInfo.status === 'paid' || orderInfo.status === 'working') {
        // Story is being generated, go to story page which will show progress
        setLocation(`/story/${orderInfo.id}`);
      }
    }
  }, [sessionId, isAuthenticated, orderInfo, setLocation]);
  
  const handleCreateAccount = async () => {
    const emailToUse = email || orderInfo?.email;
    if (!emailToUse) {
      toast({
        title: "Email required",
        description: "Please enter your email to create an account",
        variant: "destructive",
      });
      return;
    }
    
    setIsCreatingAccount(true);
    try {
      // Send magic link with session context preservation
      const response = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: emailToUse, 
          sessionId // Preserve session context
        })
      });
      
      const result = await response.json();
      if (result.error) {
        toast({
          title: "Account creation failed",
          description: result.error,
          variant: "destructive",
        });
      } else {
        setAccountCreated(true);
        toast({
          title: "Magic link sent!",
          description: "Check your email to complete account setup and access your stories.",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsCreatingAccount(false);
    }
  };
  
  const handleSkipAccount = () => {
    // Allow guest access - use session_id for context
    if (!orderInfo || !sessionId) {
      toast({
        title: "Session expired",
        description: "Please return to checkout to complete your purchase.",
        variant: "destructive",
      });
      setLocation('/checkout');
      return;
    }
    
    // Direct users to the post-checkout success page with session context
    if (orderInfo.status === 'completed') {
      setLocation(`/story/${orderInfo.id}`);
    } else if (orderInfo.status === 'paid' || orderInfo.status === 'working') {
      // Story is being generated, redirect to story page that shows progress
      setLocation(`/story/${orderInfo.id}`);
    } else if (orderInfo.requiresStoryDetails) {
      setLocation(`/story-form?session_id=${sessionId}`);
    } else {
      // Fallback - redirect to story page
      setLocation(`/story/${orderInfo.id}`);
    }
  };
  
  if (orderLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <SEOHead 
          title="Setting Up Your Account - Bedtime by You"
          description="Creating your account to access your personalized stories"
        />
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-purple-600 mb-4" />
            <p className="text-center text-gray-600">Verifying your purchase...</p>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (accountCreated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <SEOHead 
          title="Check Your Email - Bedtime by You"
          description="Complete your account setup to access your stories"
        />
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-md mx-auto">
            <Card className="bg-white/95 backdrop-blur-sm">
              <CardHeader className="text-center">
                <div className="mx-auto w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                  <Mail className="w-8 h-8 text-purple-600" />
                </div>
                <CardTitle className="text-2xl">Check Your Email!</CardTitle>
                <CardDescription>
                  We've sent a magic link to <strong>{email || orderInfo?.email}</strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-purple-50 rounded-lg p-4">
                  <h3 className="font-semibold mb-2">What happens next?</h3>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                    <li>Click the link in your email</li>
                    <li>You'll be signed in automatically</li>
                    <li>Access all your purchased stories</li>
                    <li>Create your personalized story</li>
                  </ol>
                </div>
                
                <div className="text-center text-sm text-gray-500">
                  <p>Didn't receive the email?</p>
                  <Button 
                    variant="link" 
                    onClick={handleCreateAccount}
                    className="text-purple-600"
                  >
                    Resend magic link
                  </Button>
                </div>
                
                <Separator />
                
                <Button 
                  variant="outline" 
                  onClick={handleSkipAccount}
                  className="w-full"
                  data-testid="button-continue-guest"
                >
                  Continue as Guest
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <SEOHead 
        title="Create Your Account - Bedtime by You"
        description="Set up your account to access all your personalized bedtime stories"
      />
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-md mx-auto">
          <Card className="bg-white/95 backdrop-blur-sm">
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <CardTitle className="text-2xl">Payment Successful!</CardTitle>
              <CardDescription>
                Create an account to access all your stories
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Hide email form when session_id is present */}
              {!new URLSearchParams(window.location.search).get("session_id") && (
                <>
                  {/* Benefits of creating account */}
                  <div className="bg-purple-50 rounded-lg p-4">
                    <h3 className="font-semibold mb-2 flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      Why create an account?
                    </h3>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                      <li>Access all your purchased stories anytime</li>
                      <li>Never lose your story links</li>
                      <li>Track your story history</li>
                      <li>Get exclusive discounts and offers</li>
                    </ul>
                  </div>
                  
                  {/* Account creation form */}
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="your@email.com"
                        value={email || orderInfo?.email || ""}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-1 text-gray-900 dark:text-white"
                        data-testid="input-email"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        We'll send you a magic link to sign in
                      </p>
                    </div>
                    
                    <Button 
                      onClick={handleCreateAccount}
                      disabled={isCreatingAccount}
                      className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                      data-testid="button-create-account"
                    >
                      {isCreatingAccount ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Creating Account...
                        </>
                      ) : (
                        <>
                          <User className="w-4 h-4 mr-2" />
                          Create Account & Continue
                        </>
                      )}
                    </Button>
                  </div>
                  
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-200" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-white px-2 text-gray-500">Or</span>
                    </div>
                  </div>
                  
                  {/* Skip account creation */}
                  <Button 
                    variant="outline" 
                    onClick={handleSkipAccount}
                    className="w-full"
                    data-testid="button-skip-account"
                  >
                    Continue Without Account
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </>
              )}
              
              {/* Visible fallback CTA */}
              <div className="mt-6">
                <a href="/story-form" className="inline-block px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white">
                  ➜ Start Your Story
                </a>
              </div>
              
              <p className="text-xs text-center text-gray-500">
                You can always create an account later from your story page
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}