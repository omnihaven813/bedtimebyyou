import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { storyFormSchema, type StoryFormData } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { trackLead } from "@/lib/analytics";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import CharacterCustomizationComponent from "@/components/character-customization";
import VoiceSelection from "@/components/voice-selection";
import SEOHead from "@/components/seo-head";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SparklesIcon, BookOpen, Heart, Mic, Users, GraduationCap, Zap, Home, CreditCard } from "lucide-react";

export default function CreateStoryOnetime() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check user credits and subscription status
  const { data: userStatus, isLoading: isLoadingStatus } = useQuery({
    queryKey: ["/api/me"],
    queryFn: async () => {
      const response = await fetch("/api/me");
      return response.json();
    }
  });

  const form = useForm<StoryFormData>({
    resolver: zodResolver(storyFormSchema),
    defaultValues: {
      childName: "",
      age: 6,
      childGender: "prefer-not-to-say",
      interests: "",
      occasion: "",
      tone: "gentle",
      storyLength: "medium",
      storyType: "single",
      educationalTheme: "none",
      includeAudio: false,
      voiceType: "professional",
      skinTone: undefined,
      hairColor: "",
      eyeColor: "",
      characterImage: "",
      characterAnalysis: "",
      familyMembers: [],
      culturalElements: "",
    },
  });

  const [characterCustomization, setCharacterCustomization] = useState({
    skinTone: form.watch('skinTone'),
    hairColor: form.watch('hairColor'),
    eyeColor: form.watch('eyeColor'),
    characterImage: form.watch('characterImage'),
    characterAnalysis: form.watch('characterAnalysis') as string | undefined,
  });

  // Redirect if no credits available
  useEffect(() => {
    if (!isLoadingStatus && userStatus && userStatus.credits <= 0) {
      setLocation("/checkout?need=credit");
    }
  }, [userStatus, isLoadingStatus, setLocation]);

  const handleCharacterCustomizationChange = (newCustomization: any) => {
    setCharacterCustomization(newCustomization);
    
    // Update form values
    Object.keys(newCustomization).forEach(key => {
      if (newCustomization[key] !== undefined) {
        form.setValue(key as keyof StoryFormData, newCustomization[key]);
      }
    });
  };

  const onSubmit = async (data: StoryFormData) => {
    console.log("Form submitted with data:", data);
    console.log("Form errors:", form.formState.errors);
    console.log("User status:", userStatus);
    
    if (!userStatus || userStatus.credits <= 0) {
      toast({
        title: "No Credits Available",
        description: "Please purchase credits to create a story.",
        variant: "destructive"
      });
      return;
    }
    
    setIsSubmitting(true);

    try {
      // Track form submission for analytics
      trackLead('story_form_submit');

      // Create the story order (this will consume the credit atomically)
      const response = await fetch("/api/story-orders/create-with-credit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          sessionId: 'onetime-' + Date.now(),
          stripeSessionId: 'onetime-' + Date.now(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create story order");
      }

      const result = await response.json();
      const { orderId } = result;
      
      console.log("Story creation result:", result);
      
      toast({
        title: "Story Creation Started! ✨",
        description: "Your personalized story is being generated. This usually takes 1-2 minutes.",
        variant: "default",
      });

      // Redirect to story output page with voice settings
      const params = new URLSearchParams({
        orderId,
        includeAudio: data.includeAudio.toString(),
        voiceType: data.voiceType || 'professional'
      });
      setLocation(`/story-output?${params.toString()}`);

    } catch (error: any) {
      console.error("Error creating story:", error);
      toast({
        title: "Story Creation Failed",
        description: error.message || "Unable to create your story. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingStatus) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading your account status...</p>
        </div>
      </div>
    );
  }

  if (!userStatus || userStatus.credits <= 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <CreditCard className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h1 className="text-2xl font-bold mb-2">No Credits Available</h1>
          <p className="text-muted-foreground mb-4">
            You need at least one credit to create a story. Purchase a story pack to get credits.
          </p>
          <Button onClick={() => setLocation("/checkout")}>
            Get Credits
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <SEOHead 
        title="Create Your Story - Use Credit | Bedtime by You"
        description="Use your credits to create a personalized bedtime story for your child. AI-powered storytelling with beautiful illustrations."
      />
      
      <div className="min-h-screen py-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-medium mb-4">
              <CreditCard className="h-4 w-4" />
              {userStatus.credits} Credit{userStatus.credits !== 1 ? 's' : ''} Available
            </div>
            <h1 className="text-4xl font-bold mb-4 bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
              Create Your Personalized Story
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              This will use <strong>1 credit</strong> to generate a beautiful, personalized bedtime story for your child
            </p>
          </div>

          <Alert className="mb-8 border-amber-200 bg-amber-50 text-amber-800">
            <SparklesIcon className="h-4 w-4" />
            <AlertDescription>
              <strong>One Credit Required:</strong> Creating this story will consume 1 of your {userStatus.credits} available credits.
            </AlertDescription>
          </Alert>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* Child Details Section */}
              <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <Heart className="h-5 w-5 text-pink-500" />
                  <h2 className="text-xl font-semibold">About Your Child</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="childName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Child's Name *</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Emma" 
                            {...field}
                            data-testid="input-child-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="age"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Age *</FormLabel>
                        <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                          <FormControl>
                            <SelectTrigger data-testid="select-age">
                              <SelectValue placeholder="Select age" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Array.from({ length: 10 }, (_, i) => i + 2).map((age) => (
                              <SelectItem key={age} value={age.toString()}>
                                {age} years old
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="childGender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Gender</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value as string || "prefer-not-to-say"}>
                          <FormControl>
                            <SelectTrigger data-testid="select-gender">
                              <SelectValue placeholder="Select gender" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="boy">Boy</SelectItem>
                            <SelectItem value="girl">Girl</SelectItem>
                            <SelectItem value="non-binary">Non-binary</SelectItem>
                            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="interests"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-700 font-medium">Interests & Hobbies *</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="e.g., dinosaurs, drawing, soccer, space exploration..."
                          {...field}
                          data-testid="textarea-interests"
                        />
                      </FormControl>
                      <FormDescription>
                        What does your child love? These will be woven into their adventure.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Character Customization */}
              <CharacterCustomizationComponent 
                value={characterCustomization}
                onChange={handleCharacterCustomizationChange}
              />

              {/* Story Options */}
              <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="h-5 w-5 text-blue-500" />
                  <h2 className="text-xl font-semibold">Story Options</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="tone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Story Tone</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-tone">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="gentle">Gentle & Calming</SelectItem>
                            <SelectItem value="adventurous">Adventurous & Exciting</SelectItem>
                            <SelectItem value="educational">Educational & Learning</SelectItem>
                            <SelectItem value="funny">Funny & Playful</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="storyLength"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Story Length</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-length">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="short">Short (3-4 minutes)</SelectItem>
                            <SelectItem value="medium">Medium (5-7 minutes)</SelectItem>
                            <SelectItem value="long">Long (8-10 minutes)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Voice Options */}
              <VoiceSelection 
                value={{
                  includeAudio: form.watch('includeAudio'),
                  voiceType: form.watch('voiceType')
                }}
                onChange={(voiceData) => {
                  form.setValue('includeAudio', voiceData.includeAudio);
                  form.setValue('voiceType', voiceData.voiceType as "professional" | "parent" | "character");
                }}
              />

              <div className="flex flex-col sm:flex-row gap-4 justify-between items-center pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation("/checkout")}
                  className="w-full sm:w-auto"
                >
                  ← Back to Pricing
                </Button>
                
                <Button
                  type="submit"
                  disabled={isSubmitting || !userStatus || userStatus.credits <= 0}
                  className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold py-2 px-8"
                  data-testid="button-create-story"
                  onClick={(e) => {
                    console.log("Button clicked!");
                    console.log("Form state:", form.formState);
                    console.log("Form values:", form.getValues());
                    console.log("Form errors:", form.formState.errors);
                    console.log("Is form valid:", form.formState.isValid);
                    // Don't prevent default - let form submission handle it
                  }}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Using Credit & Creating Story...
                    </>
                  ) : (
                    <>
                      <SparklesIcon className="h-4 w-4 mr-2" />
                      Use 1 Credit & Create Story
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </>
  );
}