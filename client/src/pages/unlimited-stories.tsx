import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Crown, Zap, BookOpen, Star, Heart, Mic, Users, Clock, CheckCircle } from "lucide-react";
import SEOHead from "@/components/seo-head";

const unlimitedStorySchema = z.object({
  childName: z.string().min(1, "Child's name is required"),
  age: z.string().min(1, "Age is required"),
  interests: z.string().min(1, "Interests are required"),
  occasion: z.string().optional(),
  tone: z.string().default("gentle"),
  storyLength: z.string().default("medium"),
  storyType: z.string().default("single"),
  educationalTheme: z.string().optional(),
  familyMembers: z.string().optional(),
  culturalElements: z.string().optional(),
  includeAudio: z.boolean().default(false),
  voiceType: z.string().default("professional")
});

type UnlimitedStoryForm = z.infer<typeof unlimitedStorySchema>;

export default function UnlimitedStories() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Upsell modal state
  const [showUpsell, setShowUpsell] = useState(false);
  const [upsellExtraImages, setUpsellExtraImages] = useState(false);
  const [upsellVoiceClone, setUpsellVoiceClone] = useState(false);
  const [processingUpsell, setProcessingUpsell] = useState(false);

  // Check if upsell should be shown
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const handled = params.get("upsell"); // "success" | "cancel" | null
    // Only show upsell right after sub success (no upsell result in query yet)
    if (!handled) {
      setShowUpsell(true);
    }
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<UnlimitedStoryForm>({
    resolver: zodResolver(unlimitedStorySchema),
    defaultValues: {
      tone: "gentle",
      storyLength: "medium",
      storyType: "single",
      voiceType: "professional"
    }
  });

  // Check subscription status
  const { data: subscriptionStatus, isLoading: isCheckingSubscription } = useQuery({
    queryKey: ["/api/me"],
    retry: false,
  });

  // Redirect to checkout if user doesn't have an active subscription
  useEffect(() => {
    if (subscriptionStatus && !subscriptionStatus.subscribed) {
      console.log('User not subscribed, redirecting to checkout');
      setLocation('/checkout');
    }
  }, [subscriptionStatus, setLocation]);

  const createUnlimitedStoryMutation = useMutation({
    mutationFn: async (data: UnlimitedStoryForm) => {
      const response = await apiRequest("POST", "/api/story-orders/unlimited", data);
      return response.json();
    },
    onSuccess: (result) => {
      if (result.seriesId) {
        // Monthly adventure series
        toast({
          title: "Monthly Adventure Series Started! 🌟",
          description: `${result.message} Episode 1 is being created now!`,
          duration: 6000,
        });
      } else {
        // Regular story
        toast({
          title: "Story Generation Started! ✨",
          description: result.message || "Your unlimited story is being created!",
        });
      }
      setLocation(`/story-output/${result.orderId}`);
    },
    onError: (error: any) => {
      toast({
        title: "Error Creating Story",
        description: error.message || "Failed to create unlimited story",
        variant: "destructive",
      });
    }
  });

  const onSubmit = (data: UnlimitedStoryForm) => {
    createUnlimitedStoryMutation.mutate(data);
  };

  // Handle upsell add-ons purchase
  const handleUpsellPurchase = async () => {
    if (!upsellExtraImages && !upsellVoiceClone) {
      toast({
        title: "No add-ons selected",
        description: "Pick an add-on or tap Skip.",
        variant: "destructive"
      });
      return;
    }

    setProcessingUpsell(true);
    try {
      const body = {
        extraImages: upsellExtraImages,
        voiceClone: upsellVoiceClone
      };
      
      const response = await fetch('/api/checkout/addons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      const result = await response.json();
      
      if (result.error) {
        toast({
          title: "Checkout Error",
          description: result.error,
          variant: "destructive"
        });
        return;
      }
      
      if (result.url) {
        window.location.href = result.url; // Redirect to Stripe Checkout
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Could not start add-ons checkout. Please try again.",
        variant: "destructive"
      });
      console.error('Upsell checkout error:', error);
    } finally {
      setProcessingUpsell(false);
    }
  };

  // Handle upsell skip
  const handleUpsellSkip = () => {
    setShowUpsell(false);
  };


  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-900 via-blue-900 to-indigo-900" data-testid="unlimited-stories-page">
      <SEOHead 
        title="Unlimited Stories - Create Endless Adventures | Bedtime by You"
        description="Create unlimited personalized bedtime stories for your child with our premium subscription. Ongoing adventures, character consistency, and premium features included."
        keywords="unlimited stories, premium subscription, personalized bedtime stories, ongoing adventures"
        canonical="https://bedtimebyyou.com/unlimited-stories"
      />
      
      <div className="container mx-auto px-4 py-6 md:py-8">
        {/* Mobile-Optimized Header */}
        <div className="text-center mb-8 md:mb-12">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 px-3 py-2 md:px-4 md:py-2 rounded-full border border-blue-500/30 backdrop-blur-sm mb-4 md:mb-6">
            <Crown className="w-3 h-3 md:w-4 md:h-4 text-yellow-400" />
            <span className="text-xs md:text-sm text-blue-200 font-medium">Premium Unlimited Access</span>
          </div>
          
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold mb-4 md:mb-6 text-white px-2">
            Unlimited <span className="gradient-text">Stories</span>
          </h1>
          <p className="text-white/80 text-base md:text-xl max-w-3xl mx-auto px-2">
            Create endless magical adventures for your child with premium illustrations, voice narration, and ongoing story series.
          </p>
        </div>

        <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          {/* Mobile-Optimized Subscription Status Card */}
          <div className="lg:col-span-1">
            <Card className="bg-white/5 backdrop-blur-sm border-white/20 lg:sticky top-8">
              <CardHeader>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                    <Zap className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-white">Unlimited Access</CardTitle>
                    <CardDescription className="text-white/70">$19.99/month subscription</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {subscriptionStatus?.hasAccess && (
                  <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                      <span className="text-green-200 font-medium">Active Subscription</span>
                    </div>
                    <div className="text-white/60 text-sm">
                      Unlimited stories activated
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-white/80">
                    <Star className="w-4 h-4 text-yellow-400" />
                    <span className="text-sm">Unlimited story creation</span>
                  </div>
                  <div className="flex items-center gap-3 text-white/80">
                    <BookOpen className="w-4 h-4 text-blue-400" />
                    <span className="text-sm">Ongoing adventures</span>
                  </div>
                  <div className="flex items-center gap-3 text-white/80">
                    <Mic className="w-4 h-4 text-purple-400" />
                    <span className="text-sm">Voice narration included</span>
                  </div>
                  <div className="flex items-center gap-3 text-white/80">
                    <Users className="w-4 h-4 text-green-400" />
                    <span className="text-sm">Family member integration</span>
                  </div>
                </div>

                <Separator className="bg-white/10" />
                
                <div className="text-center">
                  <div className="text-white/60 text-sm mb-2">Stories created this month</div>
                  <div className="text-2xl font-bold text-blue-400">Unlimited</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Story Creation Form */}
          <div className="lg:col-span-2">
            <Card className="bg-white/5 backdrop-blur-sm border-white/20">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Sparkles className="w-6 h-6 text-yellow-400" />
                  <CardTitle className="text-2xl text-white">Create Your Story</CardTitle>
                </div>
                <CardDescription className="text-white/70">
                  Fill in the details below to generate a personalized story instantly
                </CardDescription>
              </CardHeader>
              <CardContent>
                {/* Upsell Modal for Post-Subscription Add-ons */}
                {showUpsell && (
                  <div className="mb-6 p-4 border border-amber-500/30 rounded-xl bg-gradient-to-r from-amber-500/10 to-yellow-500/10 backdrop-blur-sm" data-testid="upsell-modal">
                    <h3 className="text-white font-semibold text-lg mb-2 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-400" />
                      Boost your first story?
                    </h3>
                    <p className="text-white/70 text-sm mb-4">
                      One-time upgrades for this account:
                    </p>
                    
                    <div className="space-y-3 mb-4">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={upsellExtraImages}
                          onChange={(e) => setUpsellExtraImages(e.target.checked)}
                          className="w-4 h-4 rounded border-white/20 bg-white/5 text-blue-500 focus:ring-blue-500/20"
                          data-testid="checkbox-extra-images"
                        />
                        <span className="text-white text-sm">+ 3 Extra Images ($1.99)</span>
                      </label>
                      
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={upsellVoiceClone}
                          onChange={(e) => setUpsellVoiceClone(e.target.checked)}
                          className="w-4 h-4 rounded border-white/20 bg-white/5 text-blue-500 focus:ring-blue-500/20"
                          data-testid="checkbox-voice-clone"
                        />
                        <span className="text-white text-sm">+ Voice Cloning ($4.99)</span>
                      </label>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        onClick={handleUpsellPurchase}
                        disabled={processingUpsell}
                        className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                        data-testid="button-buy-addons"
                      >
                        {processingUpsell ? "Processing..." : "Get Add-Ons"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleUpsellSkip}
                        className="border-white/20 text-white/80 hover:bg-white/5"
                        data-testid="button-skip-addons"
                      >
                        Skip
                      </Button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

                  {/* Child Details */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="childName" className="text-white">Child's Name</Label>
                      <Input
                        id="childName"
                        {...register("childName")}
                        className="bg-white/5 border-white/20 text-white placeholder:text-white/40"
                        placeholder="Emma"
                        data-testid="input-child-name"
                      />
                      {errors.childName && (
                        <p className="text-red-400 text-sm">{errors.childName.message}</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="age" className="text-white">Age</Label>
                      <Input
                        id="age"
                        type="number"
                        {...register("age")}
                        className="bg-white/5 border-white/20 text-white placeholder:text-white/40"
                        placeholder="5"
                        min="2"
                        max="12"
                        data-testid="input-age"
                      />
                      {errors.age && (
                        <p className="text-red-400 text-sm">{errors.age.message}</p>
                      )}
                    </div>
                  </div>

                  {/* Interests */}
                  <div className="space-y-2">
                    <Label htmlFor="interests" className="text-white">Interests & Favorite Things</Label>
                    <Input
                      id="interests"
                      {...register("interests")}
                      className="bg-white/5 border-white/20 text-white placeholder:text-white/40"
                      placeholder="unicorns, rainbows, adventure, friendship"
                      data-testid="input-interests"
                    />
                    {errors.interests && (
                      <p className="text-red-400 text-sm">{errors.interests.message}</p>
                    )}
                  </div>

                  {/* Story Configuration */}
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-white">Story Type</Label>
                      <Select onValueChange={(value) => setValue("storyType", value)}>
                        <SelectTrigger className="bg-white/5 border-white/20 text-white" data-testid="select-story-type">
                          <SelectValue placeholder="Choose story type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">Single Adventure</SelectItem>
                          <SelectItem value="series">Series Episode</SelectItem>
                          <SelectItem value="monthly">🌟 Monthly Adventure Series (10 episodes over 30 days)</SelectItem>
                          <SelectItem value="educational">Educational Story</SelectItem>
                          <SelectItem value="interactive">Interactive Story</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-white">Story Length</Label>
                      <Select onValueChange={(value) => setValue("storyLength", value)}>
                        <SelectTrigger className="bg-white/5 border-white/20 text-white" data-testid="select-story-length">
                          <SelectValue placeholder="Choose length" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="short">Short (2-3 pages)</SelectItem>
                          <SelectItem value="medium">Medium (4-6 pages)</SelectItem>
                          <SelectItem value="long">Long (8-12 pages)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Advanced Options */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="occasion" className="text-white">Special Occasion (Optional)</Label>
                      <Input
                        id="occasion"
                        {...register("occasion")}
                        className="bg-white/5 border-white/20 text-white placeholder:text-white/40"
                        placeholder="birthday, Christmas, first day of school"
                        data-testid="input-occasion"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="familyMembers" className="text-white">Family Members to Include (Optional)</Label>
                      <Input
                        id="familyMembers"
                        {...register("familyMembers")}
                        className="bg-white/5 border-white/20 text-white placeholder:text-white/40"
                        placeholder="Mom, Dad, little brother Sam, dog Buddy"
                        data-testid="input-family-members"
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <Button 
                    type="submit"
                    disabled={isSubmitting || createUnlimitedStoryMutation.isPending}
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold text-lg py-4"
                    data-testid="button-create-unlimited-story"
                  >
                    {isSubmitting || createUnlimitedStoryMutation.isPending ? (
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Creating Your Story...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5" />
                        Create Unlimited Story
                      </div>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Benefits Section */}
        <div className="mt-16 text-center">
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="bg-white/5 backdrop-blur-sm rounded-lg p-6 border border-white/10">
              <Clock className="w-12 h-12 text-blue-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Instant Generation</h3>
              <p className="text-white/70">Stories ready in 1-2 minutes with premium illustrations</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-lg p-6 border border-white/10">
              <Heart className="w-12 h-12 text-red-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Character Consistency</h3>
              <p className="text-white/70">Your child looks the same across all story adventures</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-lg p-6 border border-white/10">
              <Crown className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Premium Features</h3>
              <p className="text-white/70">Voice narration, ongoing series, and priority support</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}