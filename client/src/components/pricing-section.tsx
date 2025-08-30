import { useLocation } from "wouter";
import { Check, Crown, Heart, Zap, Star, BookOpen, Users, Mic, Sparkles, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SubscriptionCard } from "@/components/subscription-card";

export default function PricingSection() {
  const [, setLocation] = useLocation();
  const [userStatus, setUserStatus] = useState({ subscribed: false, credits: 0 });
  
  // Add-on states for single-story
  const [singleExtraImages, setSingleExtraImages] = useState(false);
  const [singleVoiceClone, setSingleVoiceClone] = useState(false);
  
  // Add-on states for 3-pack
  const [packExtraImages, setPackExtraImages] = useState(false);
  const [packVoiceClone, setPackVoiceClone] = useState(false);

  useEffect(() => {
    // Check subscription and credit status
    const checkUserStatus = async () => {
      try {
        const response = await fetch('/api/me');
        const data = await response.json();
        setUserStatus({ subscribed: data.subscribed, credits: data.credits || 0 });
      } catch (e) {
        console.error('Failed to check user status:', e);
      }
    };
    checkUserStatus();
  }, []);

  return (
    <section className="py-12 md:py-20 bg-gradient-to-b from-purple-900/20 to-blue-900/20" data-testid="pricing-section">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12 md:mb-16">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 px-3 py-2 md:px-4 md:py-2 rounded-full border border-yellow-500/30 backdrop-blur-sm mb-4 md:mb-6">
            <Crown className="w-3 h-3 md:w-4 md:h-4 text-yellow-400" />
            <span className="text-xs md:text-sm text-yellow-200 font-medium">Premium Storytelling Experience</span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 md:mb-4 text-white px-2">
            Choose Your <span className="gradient-text">Adventure</span>
          </h2>
          <p className="text-white/80 text-base md:text-lg max-w-2xl mx-auto px-4">
            Create magical memories that last a lifetime. Every story is professionally crafted with your child as the hero.
          </p>
        </div>

        {/* Credits Status Alert */}
        {userStatus.credits > 0 && (
          <Alert className="mb-6 md:mb-8 max-w-4xl mx-auto border-green-200 bg-green-50 text-green-800">
            <CreditCard className="h-4 w-4" />
            <AlertDescription>
              <span className="font-semibold">You have {userStatus.credits} credit{userStatus.credits !== 1 ? 's' : ''} available!</span>{' '}
              Use your credits to create personalized stories without additional purchase.{' '}
              <Button 
                onClick={() => setLocation("/create-story-onetime")}
                variant="link"
                className="text-green-700 hover:text-green-800 p-0 h-auto font-semibold underline"
                data-testid="use-credits-link"
              >
                Use Credits Now →
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 md:gap-8 max-w-7xl mx-auto">
          {/* Mobile-Optimized Free Trial */}
          <Card className="bg-white/5 backdrop-blur-sm border-white/20 hover:border-green-400/50 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-green-400 to-teal-400"></div>
            <CardHeader className="text-center pb-6 md:pb-8">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-gradient-to-r from-green-500 to-teal-500 rounded-full mx-auto mb-3 md:mb-4 flex items-center justify-center">
                <Star className="w-6 h-6 md:w-8 md:h-8 text-white" />
              </div>
              <CardTitle className="text-xl md:text-2xl text-white mb-2">Free Sample</CardTitle>
              <CardDescription className="text-white/70 text-sm">
                Try our magic with a mini story
              </CardDescription>
              <div className="text-3xl md:text-4xl font-bold text-green-400 mb-1 md:mb-2">FREE</div>
              <div className="text-white/60 text-xs md:text-sm">Perfect for testing</div>
            </CardHeader>
            <CardContent className="space-y-4 md:space-y-6">
              <div className="space-y-2 md:space-y-3">
                <div className="flex items-center gap-2 md:gap-3">
                  <Check className="w-4 h-4 md:w-5 md:h-5 text-green-400 flex-shrink-0" />
                  <span className="text-white/80 text-sm md:text-base">Short personalized preview</span>
                </div>
                <div className="flex items-center gap-2 md:gap-3">
                  <Check className="w-4 h-4 md:w-5 md:h-5 text-green-400 flex-shrink-0" />
                  <span className="text-white/80 text-sm md:text-base">Child's name featured</span>
                </div>
                <div className="flex items-center gap-2 md:gap-3">
                  <Check className="w-4 h-4 md:w-5 md:h-5 text-green-400 flex-shrink-0" />
                  <span className="text-white/80 text-sm md:text-base">Basic illustration</span>
                </div>
                <div className="flex items-center gap-2 md:gap-3">
                  <Check className="w-4 h-4 md:w-5 md:h-5 text-green-400 flex-shrink-0" />
                  <span className="text-white/80 text-sm md:text-base">2-3 minutes read time</span>
                </div>
              </div>
              <Button 
                onClick={() => setLocation("/free-trial")}
                className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-semibold h-10 md:h-11"
                data-testid="pricing-free-trial"
              >
                Try Free Sample
              </Button>
            </CardContent>
          </Card>

          {/* Single Story - Most Popular */}
          <Card className="bg-white/5 backdrop-blur-sm border-white/20 hover:border-purple-400/50 transition-all duration-300 relative overflow-hidden ring-2 ring-purple-400/30 scale-105">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-400 to-pink-400"></div>
            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
              <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-1 text-sm font-semibold">
                MOST POPULAR
              </Badge>
            </div>
            <CardHeader className="text-center pb-8 pt-8">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                <BookOpen className="w-8 h-8 text-white" />
              </div>
              <CardTitle className="text-2xl text-white mb-2">Complete Story</CardTitle>
              <CardDescription className="text-white/70">
                Full magical adventure + premium features
              </CardDescription>
              <div className="text-4xl font-bold text-purple-400 mb-2">$7</div>
              <div className="text-white/60 text-sm">One-time purchase</div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span className="text-white/80">Full 8-12 page story</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span className="text-white/80">4+ Pixar-style illustrations</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span className="text-white/80">Professional PDF format</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span className="text-white/80">Print at home ready</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span className="text-white/80">Custom character creation</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span className="text-white/80">Educational themes</span>
                </div>
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  <span className="text-white/80 font-semibold">+$3 Voice Narration</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mic className="w-5 h-5 text-pink-400" />
                  <span className="text-white/80 font-semibold">+$19 Custom Voice Clone</span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80 font-semibold">Family member integration</span>
                </div>
              </div>
              
              {/* Add-on checkboxes for Single Story */}
              <div className="space-y-2 border-t border-white/10 pt-4">
                <div className="text-white/80 text-sm font-medium mb-2">Optional Add-ons:</div>
                <label className="flex items-center gap-2 text-white/70 hover:text-white/90 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={singleExtraImages}
                    onChange={(e) => setSingleExtraImages(e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <span className="text-sm">+ 3 Extra Images ($1.99)</span>
                </label>
                <label className="flex items-center gap-2 text-white/70 hover:text-white/90 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={singleVoiceClone}
                    onChange={(e) => setSingleVoiceClone(e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-gray-100 border-gray-300 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <span className="text-sm">+ Voice Cloning ($4.99)</span>
                </label>
              </div>
              
              {userStatus.credits > 0 ? (
                <Button 
                  onClick={() => setLocation("/create-story-onetime")}
                  className="w-full bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-semibold text-lg py-3"
                  data-testid="pricing-use-credit"
                >
                  <CreditCard className="w-5 h-5 mr-2" />
                  Use 1 Credit
                </Button>
              ) : (
                <Button 
                  onClick={async () => {
                    try {
                      const body = {
                        extraImages: singleExtraImages,
                        voiceClone: singleVoiceClone
                      };
                      const response = await fetch('/api/checkout/single-story', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(body)
                      });
                      const data = await response.json();
                      if (data.url) {
                        window.location.href = data.url;
                      } else {
                        console.error('Failed to get checkout URL:', data.error);
                      }
                    } catch (error) {
                      console.error('Failed to start single story checkout:', error);
                    }
                  }}
                  className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold text-lg py-3"
                  data-testid="pricing-single-story"
                >
                  <Heart className="w-5 h-5 mr-2" />
                  Buy Single Story – $7
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Premium Bundle */}
          <Card className="bg-white/5 backdrop-blur-sm border-white/20 hover:border-yellow-400/50 transition-all duration-300 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-yellow-400 to-orange-400"></div>
            <CardHeader className="text-center pb-8">
              <div className="w-16 h-16 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                <Crown className="w-8 h-8 text-white" />
              </div>
              <CardTitle className="text-2xl text-white mb-2">Story Collection</CardTitle>
              <CardDescription className="text-white/70">
                Multiple adventures + premium access
              </CardDescription>
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-2xl text-white/60 line-through">$21</span>
                <span className="text-4xl font-bold text-yellow-400">$12</span>
              </div>
              <div className="text-white/60 text-sm">Save $9 • 3 Stories</div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-yellow-400" />
                  <span className="text-white/80">3 complete stories</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-yellow-400" />
                  <span className="text-white/80">12+ premium illustrations</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-yellow-400" />
                  <span className="text-white/80">Interactive story choices</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-yellow-400" />
                  <span className="text-white/80">Educational series themes</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mic className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80 font-semibold">Voice narration included</span>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-purple-400" />
                  <span className="text-white/80 font-semibold">Sibling stories</span>
                </div>
                <div className="flex items-center gap-3">
                  <Star className="w-5 h-5 text-green-400" />
                  <span className="text-white/80 font-semibold">Cultural customization</span>
                </div>
              </div>
              
              {/* Add-on checkboxes for 3-Pack */}
              <div className="space-y-2 border-t border-white/10 pt-4">
                <div className="text-white/80 text-sm font-medium mb-2">Optional Add-ons:</div>
                <label className="flex items-center gap-2 text-white/70 hover:text-white/90 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={packExtraImages}
                    onChange={(e) => setPackExtraImages(e.target.checked)}
                    className="w-4 h-4 text-yellow-600 bg-gray-100 border-gray-300 rounded focus:ring-yellow-500 focus:ring-2"
                  />
                  <span className="text-sm">+ 3 Extra Images ($1.99)</span>
                </label>
                <label className="flex items-center gap-2 text-white/70 hover:text-white/90 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={packVoiceClone}
                    onChange={(e) => setPackVoiceClone(e.target.checked)}
                    className="w-4 h-4 text-yellow-600 bg-gray-100 border-gray-300 rounded focus:ring-yellow-500 focus:ring-2"
                  />
                  <span className="text-sm">+ Voice Cloning ($4.99)</span>
                </label>
              </div>
              
              <Button 
                onClick={async () => {
                  try {
                    const body = {
                      extraImages: packExtraImages,
                      voiceClone: packVoiceClone
                    };
                    const response = await fetch('/api/checkout/three-pack', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(body)
                    });
                    const data = await response.json();
                    if (data.url) {
                      window.location.href = data.url;
                    } else {
                      console.error('Failed to get checkout URL:', data.error);
                    }
                  } catch (error) {
                    console.error('Failed to start three-pack checkout:', error);
                  }
                }}
                className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-semibold"
                data-testid="pricing-bundle"
              >
                <Crown className="w-5 h-5 mr-2" />
                Buy 3-Story Pack – $12
              </Button>
            </CardContent>
          </Card>

          {/* Monthly Unlimited Subscription */}
          <Card className="bg-white/5 backdrop-blur-sm border-white/20 hover:border-blue-400/50 transition-all duration-300 relative overflow-hidden ring-2 ring-blue-400/50">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-400 to-indigo-400"></div>
            <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
              <Badge className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-1 text-sm font-semibold">
                BEST VALUE
              </Badge>
            </div>
            <CardHeader className="text-center pb-8 pt-8">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                <Zap className="w-8 h-8 text-white" />
              </div>
              <CardTitle className="text-2xl text-white mb-2">Unlimited Stories</CardTitle>
              <CardDescription className="text-white/70">
                Unlimited personalized stories + ongoing adventures
              </CardDescription>
              <div className="text-4xl font-bold text-blue-400 mb-2">$19.99</div>
              <div className="text-white/60 text-sm">Per month • Cancel anytime</div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80 font-semibold">Unlimited personalized stories</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80">Ongoing story adventures</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80">Character consistency across series</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80">All story formats & themes</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80">Premium illustrations</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80">Voice narration included</span>
                </div>
                <div className="flex items-center gap-3">
                  <Check className="w-5 h-5 text-blue-400" />
                  <span className="text-white/80">Priority support & early access</span>
                </div>
              </div>
              <Button 
                onClick={async () => {
                  if (userStatus.subscribed) {
                    setLocation('/create-story');
                  } else {
                    try {
                      const response = await fetch('/api/checkout/create-session', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({})
                      });
                      const data = await response.json();
                      if (data.url) {
                        window.location.href = data.url;
                      }
                    } catch (error) {
                      console.error('Failed to start subscription checkout:', error);
                    }
                  }
                }}
                className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white font-semibold text-lg py-3"
                data-testid="pricing-unlimited-subscription"
              >
                <Zap className="w-5 h-5 mr-2" />
                {userStatus.subscribed ? 'Go to Create Story' : 'Subscribe for $19.99/month'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Voice Cloning Premium Add-On */}
        <div className="mt-16">
          <Card className="bg-gradient-to-r from-pink-500/10 to-purple-500/10 backdrop-blur-sm border-pink-500/30 max-w-4xl mx-auto">
            <CardHeader className="text-center">
              <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full mx-auto mb-6 flex items-center justify-center">
                <Mic className="w-10 h-10 text-white" />
              </div>
              <CardTitle className="text-3xl text-white mb-4">
                <span className="gradient-text">AI Voice Cloning</span> Premium Add-On
              </CardTitle>
              <CardDescription className="text-white/80 text-lg">
                Transform any story into a magical experience with your own voice narrating every adventure
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-pink-400" />
                    <span className="text-white/90">Record your voice once, use forever</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-pink-400" />
                    <span className="text-white/90">Professional AI voice cloning</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-pink-400" />
                    <span className="text-white/90">Works with all future stories</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Check className="w-5 h-5 text-pink-400" />
                    <span className="text-white/90">Perfect parent-child bonding</span>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-5xl font-bold text-pink-400 mb-2">$4.99</div>
                  <div className="text-white/60 mb-6">One-time setup</div>
                  <Button 
                    onClick={() => setLocation("/voice-cloning")}
                    className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white font-semibold text-lg py-4"
                    data-testid="pricing-voice-cloning"
                  >
                    <Mic className="w-5 h-5 mr-2" />
                    Create Voice Clone
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Restore Access Link */}
        <div className="mt-12 text-center">
          <p className="text-white/70">
            <a 
              href="/restore" 
              className="text-blue-300 hover:text-blue-200 underline transition-colors"
            >
              Already have Unlimited? Restore Access
            </a>
          </p>
        </div>

        {/* Trust Indicators */}
        <div className="mt-16 text-center">
          <div className="inline-flex items-center gap-8 bg-white/5 backdrop-blur-sm rounded-2xl px-8 py-6 border border-white/10">
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-green-400" />
              <span className="text-white/80 text-sm">30-day money-back guarantee</span>
            </div>
            <div className="hidden md:block w-px h-8 bg-white/20"></div>
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-red-400" />
              <span className="text-white/80 text-sm">Made with love by parents</span>
            </div>
            <div className="hidden md:block w-px h-8 bg-white/20"></div>
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-400" />
              <span className="text-white/80 text-sm">Instant download</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}