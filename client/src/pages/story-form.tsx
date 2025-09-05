import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { storyFormSchema, type StoryFormData } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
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
import { SparklesIcon, BookOpen, Heart, Mic, Users, GraduationCap, Zap, Home } from "lucide-react";

export default function StoryForm() {
  const [, setLocation] = useLocation();
  
  // Check if user has a verified order ID from webhook processing
  const urlParams = new URLSearchParams(window.location.search);
  const orderId = urlParams.get('order_id');
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<StoryFormData>({
    resolver: zodResolver(storyFormSchema),
    defaultValues: {
      childName: "",
      age: 6,
      gender: "prefer-not-to-say",
      interests: "",
      occasion: "",
      tone: "gentle",
      storyLength: "medium",
      storyType: "single",
      educationalTheme: "none",
      includeAudio: false,
      voiceType: "professional",
      skinTone: undefined,
      hairColor: undefined,
      eyeColor: undefined,
      characterImage: undefined,
      characterAnalysis: undefined,
      familyMembers: "",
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

  // Get session ID from URL parameters
  const sessionId = new URLSearchParams(window.location.search).get("session_id");

  // Debug log the session ID
  console.log("Story form sessionId:", sessionId);

  useEffect(() => {
    if (!sessionId) {
      // Don't redirect immediately, just show the missing session state
      return;
    }
    console.log("Story form loaded with valid session:", sessionId);
  }, [sessionId, setLocation, toast]);

  const handleCharacterCustomizationChange = (newCustomization: any) => {
    setCharacterCustomization(newCustomization);
    form.setValue('skinTone', newCustomization.skinTone);
    form.setValue('hairColor', newCustomization.hairColor);
    form.setValue('eyeColor', newCustomization.eyeColor);
    form.setValue('characterImage', newCustomization.characterImage);
    form.setValue('characterAnalysis', newCustomization.characterAnalysis);
  };

  const onSubmit = async (data: StoryFormData) => {
    if (!sessionId) return;
    
    setIsSubmitting(true);
    try {
      console.log('[Story Form] Starting async story creation');
      
      // Use new async story creation endpoint
      const response = await apiRequest("POST", "/api/story/start", {
        ...data
      });
      
      const result = await response.json();
      console.log('[Story Form] Async story creation response:', result);
      
      if (result.jobId && result.storyId) {
        // Track lead conversion - story form submitted
        trackLead({
          childName: data.childName,
          age: data.age,
          storyType: data.storyType,
          orderId: result.storyId
        });
        
        // Success - redirect with both IDs for proper status tracking
        const params = new URLSearchParams({
          storyId: result.storyId,
          jobId: result.jobId
        });
        setLocation(`/story-output?${params.toString()}`);
      } else {
        throw new Error(result.error || "Failed to start story creation");
      }
    } catch (error: any) {
      console.error('[Story Form] Story submission error:', error);
      toast({
        title: "Submission Error",
        description: error.message || "Failed to submit story details",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!sessionId) {
    return (
      <>
        <SEOHead 
          title="Create Your Story - Bedtime by You"
          description="Design a personalized bedtime story for your child"
        />
        <div className="min-h-screen pt-20 pb-12" data-testid="story-form-missing-session">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto text-center">
              <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 md:p-12 border border-white/20">
                <div className="w-20 h-20 bg-gradient-to-r from-orange-500 to-red-500 rounded-full mx-auto mb-6 flex items-center justify-center">
                  <SparklesIcon className="w-10 h-10 text-white" />
                </div>
                
                <h1 className="text-3xl font-bold mb-4 text-white">
                  Ready to Create Your Story?
                </h1>
                
                <p className="text-white/80 text-lg mb-8">
                  Complete your purchase to unlock story creation, or try our free preview first.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button 
                    onClick={() => setLocation("/")}
                    className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold"
                    data-testid="button-back-home"
                  >
                    <Home className="w-5 h-5 mr-2" />
                    Back to Home
                  </Button>
                  <Button 
                    onClick={() => setLocation("/free-trial")}
                    className="bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-semibold"
                    data-testid="try-free-sample-button"
                  >
                    <SparklesIcon className="w-4 h-4 mr-2" />
                    Try Free Sample
                  </Button>
                  
                  <Button 
                    onClick={() => setLocation("/checkout")}
                    className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold"
                    data-testid="go-to-checkout-button"
                  >
                    <BookOpen className="w-4 h-4 mr-2" />
                    Get Full Story
                  </Button>
                  
                  <Button 
                    onClick={() => setLocation("/")}
                    variant="outline"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    data-testid="back-to-home-button"
                  >
                    Back to Home
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen py-6 md:py-8" data-testid="story-form-page">
      <section>
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-8 md:mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-3 md:mb-4 px-2" data-testid="story-form-title">
              <SparklesIcon className="inline w-6 h-6 md:w-8 md:h-8 mr-2 text-purple-400" />
              Create Your Personalized Story
            </h2>
            <p className="text-white/80 text-base md:text-lg px-2" data-testid="story-form-subtitle">
              Fill in the details below to generate your personalized story instantly
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              {/* Mobile-Optimized Story Information */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 md:p-8 card-glow">
                <h3 className="text-xl md:text-2xl font-semibold mb-4 md:mb-6 flex items-center gap-2 text-white">
                  <BookOpen className="w-5 h-5 md:w-6 md:h-6" />
                  Story Details
                </h3>
                <div className="grid gap-4 md:gap-6 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="childName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-child-name">Child's Name *</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Adley"
                            className="bg-white/10 border-white/20 text-white placeholder-white/50"
                            data-testid="input-child-name"
                            {...field}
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
                        <FormLabel data-testid="label-age">Age *</FormLabel>
                        <Select
                          onValueChange={(value) => field.onChange(parseInt(value))}
                          value={field.value?.toString()}
                        >
                          <FormControl>
                            <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-age">
                              <SelectValue placeholder="Select age" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Array.from({ length: 10 }, (_, i) => i + 3).map((age) => (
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
                </div>

                <div className="grid gap-6 md:grid-cols-2 mt-6">
                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-gender">Child's Gender</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || "prefer-not-to-say"}>
                          <FormControl>
                            <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-gender">
                              <SelectValue placeholder="Select gender" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="girl">Girl</SelectItem>
                            <SelectItem value="boy">Boy</SelectItem>
                            <SelectItem value="non-binary">Non-binary / Another</SelectItem>
                            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-white/60">
                          Helps us use appropriate pronouns in the story
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="interests"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-interests">Interests & Hobbies *</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="e.g., dinosaurs, princesses, soccer, art"
                            className="bg-white/10 border-white/20 text-white placeholder-white/50 min-h-[100px]"
                            data-testid="input-interests"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="occasion"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-occasion">Special Occasion (Optional)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., birthday, bedtime, learning colors"
                            className="bg-white/10 border-white/20 text-white placeholder-white/50"
                            data-testid="input-occasion"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid gap-6 md:grid-cols-2 mt-6">
                  <FormField
                    control={form.control}
                    name="tone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-tone">Story Tone</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-tone">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="gentle">Gentle & Calming</SelectItem>
                            <SelectItem value="adventurous">Adventurous & Exciting</SelectItem>
                            <SelectItem value="funny">Funny & Silly</SelectItem>
                            <SelectItem value="educational">Educational & Learning</SelectItem>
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
                        <FormLabel data-testid="label-story-length">Story Length</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-story-length">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="short">Short (2-4 pages) - Perfect for quick bedtime</SelectItem>
                            <SelectItem value="medium">Medium (6-12 pages) - Classic story length</SelectItem>
                            <SelectItem value="long">Long (15-20 pages) - Epic adventure</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Advanced Story Options */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 card-glow">
                <h3 className="text-2xl font-semibold mb-6 flex items-center gap-2 text-white">
                  <Zap className="w-6 h-6" />
                  Premium Features
                </h3>
                
                <div className="grid gap-6 md:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="storyType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-story-type">Story Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-story-type">
                              <SelectValue placeholder="Choose story type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="single">📖 Single Adventure</SelectItem>
                            <SelectItem value="series">📚 Story Series</SelectItem>
                            <SelectItem value="educational">🎓 Educational Story</SelectItem>
                            <SelectItem value="interactive">🎮 Interactive Adventure</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-white/60">
                          Choose your story experience type
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="educationalTheme"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-educational-theme">Educational Theme</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-educational-theme">
                              <SelectValue placeholder="Choose learning focus" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">✨ Pure Adventure</SelectItem>
                            <SelectItem value="math">🔢 Math & Numbers</SelectItem>
                            <SelectItem value="science">🔬 Science & Nature</SelectItem>
                            <SelectItem value="social-emotional">❤️ Emotions & Friendship</SelectItem>
                            <SelectItem value="language">🗣️ Language Learning</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription className="text-white/60">
                          Add educational elements to your story
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="mt-6">
                  <FormField
                    control={form.control}
                    name="includeAudio"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0 mb-6">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-include-audio"
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="flex items-center gap-2">
                            <Mic className="w-4 h-4" />
                            Include Audio Narration
                          </FormLabel>
                          <FormDescription className="text-white/60">
                            AI-generated voice narration with character variations
                          </FormDescription>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch('includeAudio') && (
                    <FormField
                      control={form.control}
                      name="voiceType"
                      render={({ field }) => (
                        <FormItem>
                          <VoiceSelection
                            value={{
                              includeAudio: form.watch('includeAudio') || false,
                              voiceType: field.value || 'professional'
                            }}
                            onChange={(voiceData) => {
                              form.setValue('includeAudio', voiceData.includeAudio);
                              field.onChange(voiceData.voiceType);
                            }}
                            childName={form.watch('childName') || 'Alex'}
                            className="mt-4"
                          />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              </div>

              {/* Family & Cultural Elements */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 card-glow">
                <h3 className="text-2xl font-semibold mb-6 flex items-center gap-2 text-white">
                  <Users className="w-6 h-6" />
                  Family & Culture
                </h3>
                
                <div className="grid gap-6">
                  <FormField
                    control={form.control}
                    name="familyMembers"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-family-members">Family Members & Pets</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="e.g., little sister Emma, dog Buddy, grandma Sarah"
                            className="bg-white/10 border-white/20 text-white placeholder-white/50 min-h-[80px]"
                            data-testid="input-family-members"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription className="text-white/60">
                          Include siblings, pets, or relatives in the story
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="culturalElements"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-cultural-elements">Cultural Elements & Traditions</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Christmas, Diwali, family traditions, heritage"
                            className="bg-white/10 border-white/20 text-white placeholder-white/50"
                            data-testid="input-cultural-elements"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription className="text-white/60">
                          Include holidays, traditions, or cultural background
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Character Customization */}
              <CharacterCustomizationComponent
                value={characterCustomization}
                onChange={handleCharacterCustomizationChange}
                childName={form.watch('childName')}
              />

              {/* Premium Features Notice */}
              <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm rounded-2xl p-6 border border-purple-500/30">
                <div className="flex items-center gap-3 mb-4">
                  <Heart className="w-6 h-6 text-pink-400" />
                  <h3 className="text-xl font-semibold text-white">Premium Story Features</h3>
                </div>
                <ul className="space-y-2 text-white/90">
                  <li>✨ <strong>Multi-Page Illustrations:</strong> Beautiful artwork every 2 pages, just like real picture books</li>
                  <li>🎨 <strong>Consistent Characters:</strong> Your child appears the same throughout the story</li>
                  <li>📖 <strong>Customizable Length:</strong> Choose from 2-20 pages based on your preference</li>
                  <li>📄 <strong>Print-Ready PDF:</strong> Professional quality for home printing or screen reading</li>
                  <li>🌟 <strong>Personalized Content:</strong> Tailored adventures featuring your child's interests</li>
                </ul>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full btn-primary text-lg py-6 disabled:opacity-50 disabled:cursor-not-allowed"
                data-testid="button-generate-story"
              >
                {isSubmitting ? (
                  <>
                    <SparklesIcon className="w-5 h-5 mr-2 animate-spin" />
                    Creating Your Magical Story...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="w-5 h-5 mr-2" />
                    Generate My Story
                  </>
                )}
              </Button>
            </form>
          </Form>
        </div>
      </section>
    </div>
  );
}