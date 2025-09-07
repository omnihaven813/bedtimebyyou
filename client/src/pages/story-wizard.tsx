import { useState, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { storyFormSchema, type StoryFormData } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import CharacterCustomizationComponent from "@/components/character-customization";
import VoiceSelection from "@/components/voice-selection";
import SEOHead from "@/components/seo-head";
import { SparklesIcon, BookOpen, Heart, Mic, Users } from "lucide-react";

const WIZARD_STEPS = [
  { id: 'basics', title: 'Story Basics', icon: BookOpen },
  { id: 'character', title: 'Character Design', icon: Users },
  { id: 'preferences', title: 'Story Preferences', icon: Heart },
  { id: 'voice', title: 'Voice & Audio', icon: Mic }
];


export default function StoryWizard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // On mount, read session_id from URL and store in localStorage
  useEffect(() => {
    const sid = new URLSearchParams(location.search).get("session_id");
    if (sid) localStorage.setItem("last_session_id", sid);
  }, [location.search]);

  const form = useForm<StoryFormData>({
    resolver: zodResolver(storyFormSchema),
    defaultValues: {
      childName: "",
      age: 6,
      interests: "",
      occasion: "",
      tone: "gentle",
      storyLength: "medium",
      storyType: "single",
      educationalTheme: "none",
      includeAudio: false,
      voiceType: "professional", // Default voice type
      skinTone: undefined,
      hairColor: undefined,
      eyeColor: undefined,
      characterImage: undefined,
      familyMembers: [],
      culturalElements: "",
      childGender: undefined,
    },
    mode: "onChange"
  });

  const watchedValues = form.watch();


  const nextStep = () => {
    if (currentStep < WIZARD_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const getProgressPercentage = () => {
    return ((currentStep + 1) / WIZARD_STEPS.length) * 100;
  };

  const onSubmit = async (data: StoryFormData) => {
    console.log('onSubmit started with data:', data);
    
    // Ensure all required fields have values
    const completeData = {
      ...data,
      childName: data.childName || "Your Child",
      age: data.age || 6,
      interests: data.interests || "adventures and magic",
      tone: data.tone || "gentle",
      storyLength: data.storyLength || "medium",
      storyType: data.storyType || "single",
      occasion: data.occasion || "bedtime"
    };
    
    // Get sessionId from URL or localStorage
    const sid =
      new URLSearchParams(location.search).get("session_id") ||
      localStorage.getItem("last_session_id") || "";

    const { data: { session }, error: sessionError } = await supabase!.auth.getSession();
    console.log("Session check:", { 
      hasSession: !!session, 
      sessionError,
      userId: session?.user?.id,
      email: session?.user?.email
    });

    // try a refresh, helps on mobile if token rotated
    let token = session?.access_token;
    if (!token) {
      console.log("No token, attempting refresh...");
      const { data: r, error: refreshError } = await supabase!.auth.refreshSession();
      console.log("Refresh result:", { 
        hasNewSession: !!r?.session,
        refreshError,
        newUserId: r?.session?.user?.id
      });
      token = r?.session?.access_token ?? "";
    }

    if (!token) {
      console.error("Authentication failed - no token available");
      toast({
        title: "Sign In Required",
        description: "Tap your purchase email magic link, then try again.",
        variant: "destructive",
      });
      return;
    }
    
    console.log("Authentication successful, proceeding with token");

    // Validate age before building payload
    let ageNum = Number.parseInt(String(completeData.age), 10);
    if (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 18) {
      toast({
        title: "Check age",
        description: "Please enter an age between 0 and 18.",
        variant: "destructive",
      });
      return;
    }
    const payload = { ...completeData, age: ageNum, sessionId: sid };

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/story/start", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`${res.status}: ${errorText}`);
      }
      
      const response = await res.json();
      console.log('Response received:', response);

      toast({
        title: "Story Creation Started!",
        description: "Your personalized story is being created. You'll see the progress shortly.",
      });

      // Handle success - navigate to story output page if orderId provided, otherwise stay on current page
      const orderId = (response as any).orderId;
      if (orderId) {
        console.log('Navigating to story output page:', orderId);
        setLocation(`/story-output/${orderId}`);
      } else {
        console.log('Story creation successful - no orderId provided in response');
        // Success without orderId - story creation has started successfully
      }
    } catch (error: any) {
      console.error("Story submission error:", error);

      // Try to extract a JSON payload from the error (e.g., "401: {json_response}")
      let code: string | undefined;
      let message: string | undefined;
      let correlationId: string | undefined;

      // 1) If the error already has a response payload (some libs do this)
      if (error?.responseJSON) {
        code = error.responseJSON.code;
        message = error.responseJSON.message;
        correlationId = error.responseJSON.correlationId;
      } else {
        // 2) Try to parse a JSON object embedded in the error message string
        try {
          const msg = String(error?.message ?? "");
          const match = msg.match(/\{[\s\S]*\}$/); // grabs last {...} JSON blob
          if (match) {
            const parsed = JSON.parse(match[0]);
            code = parsed?.code;
            message = parsed?.message;
            correlationId = parsed?.correlationId;
          }
        } catch {
          /* ignore parse failures */
        }
      }

      // Map codes to friendlier titles + hints
      const titleMap: Record<string, string> = {
        AUTH_MISSING: "Sign In Required",
        ORDER_NOT_ATTACHED: "Purchase Not Linked",
        CREATE_FAILED: "Story Creation Failed",
      };

      const hintMap: Record<string, string> = {
        AUTH_MISSING: "Tap the email magic link to sign in, then try again.",
        ORDER_NOT_ATTACHED:
          "Tap your purchase email link again or visit /attach with your purchase link, then try again.",
          
        CREATE_FAILED: correlationId ? `Reference: ${correlationId}` : "",
      };

      const title = (code && titleMap[code]) || "Story Creation Failed";
      const description =
        message ||
        (code && hintMap[code]) ||
        "Failed to start story creation";

      toast({
        title,
        description,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStepContent = () => {
    const currentStepData = WIZARD_STEPS[currentStep];
    
    switch (currentStepData.id) {
      case 'basics':
        return (
          <div className="space-y-6" data-testid="wizard-basics-step">
            <div className="text-center">
              <BookOpen className="h-12 w-12 text-purple-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">Tell us about your child</h2>
              <p className="text-gray-300">Let's create a magical story just for them</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="childName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white">Child's Name</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter their name" 
                        {...field} 
                        className="bg-gray-800 border-gray-600 text-white"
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
                    <FormLabel className="text-white">Age</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        min="2" 
                        max="12" 
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value))}
                        className="bg-gray-800 border-gray-600 text-white"
                        data-testid="input-age"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="childGender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Gender</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || "prefer-not-to-say"}>
                    <FormControl>
                      <SelectTrigger className="bg-gray-800 border-gray-600 text-white" data-testid="select-gender">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      <SelectItem value="girl">Girl</SelectItem>
                      <SelectItem value="boy">Boy</SelectItem>
                      <SelectItem value="non-binary">Non-binary / Another</SelectItem>
                      <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormDescription className="text-gray-400 text-sm">
                    This helps with pronouns and outfit style (optional)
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
                  <FormLabel className="text-white">What do they love?</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Dragons, unicorns, space adventures, princess castles..."
                      className="bg-gray-800 border-gray-600 text-white min-h-[100px]"
                      {...field}
                      data-testid="textarea-interests"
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
                  <FormLabel className="text-white">Special Occasion (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Birthday, Christmas, first day of school..." 
                      {...field} 
                      className="bg-gray-800 border-gray-600 text-white"
                      data-testid="input-occasion"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 'character':
        return (
          <div className="space-y-6" data-testid="wizard-character-step">
            <div className="text-center">
              <Users className="h-12 w-12 text-purple-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">Design Your Character</h2>
              <p className="text-gray-300">Customize how {watchedValues.childName || 'your child'} looks in the story</p>
            </div>

            <CharacterCustomizationComponent
              onChange={(customization) => {
                form.setValue('skinTone', customization.skinTone as any);
                form.setValue('hairColor', customization.hairColor as any);
                form.setValue('eyeColor', customization.eyeColor as any);
                form.setValue('characterImage', customization.characterImage);
              }}
              onCustomizationChange={(customization) => {
                form.setValue('skinTone', customization.skinTone as any);
                form.setValue('hairColor', customization.hairColor as any);
                form.setValue('eyeColor', customization.eyeColor as any);
                form.setValue('characterImage', customization.characterImage);
              }}
              initialCustomization={{
                skinTone: watchedValues.skinTone,
                hairColor: watchedValues.hairColor,
                eyeColor: watchedValues.eyeColor,
                characterImage: watchedValues.characterImage,
              }}
            />

            <FormField
              control={form.control}
              name="culturalElements"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Cultural Elements (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Any cultural traditions, clothing, or customs to include..."
                      className="bg-gray-800 border-gray-600 text-white"
                      {...field}
                      data-testid="textarea-cultural-elements"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 'preferences':
        return (
          <div className="space-y-6" data-testid="wizard-preferences-step">
            <div className="text-center">
              <Heart className="h-12 w-12 text-purple-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">Story Preferences</h2>
              <p className="text-gray-300">Choose the perfect tone and style for your story</p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="tone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white">Story Tone</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-gray-800 border-gray-600 text-white" data-testid="select-tone">
                          <SelectValue placeholder="Choose tone" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        <SelectItem value="gentle">Gentle & Calm</SelectItem>
                        <SelectItem value="adventurous">Adventurous & Exciting</SelectItem>
                        <SelectItem value="funny">Funny & Playful</SelectItem>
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
                    <FormLabel className="text-white">Story Length</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-gray-800 border-gray-600 text-white" data-testid="select-length">
                          <SelectValue placeholder="Choose length" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        <SelectItem value="short">Short (5-7 minutes)</SelectItem>
                        <SelectItem value="medium">Medium (8-12 minutes)</SelectItem>
                        <SelectItem value="long">Long (13-18 minutes)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="educationalTheme"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Educational Theme (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-gray-800 border-gray-600 text-white" data-testid="select-educational-theme">
                        <SelectValue placeholder="Choose educational focus" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-gray-800 border-gray-600">
                      <SelectItem value="none">No specific theme</SelectItem>
                      <SelectItem value="kindness">Kindness & Empathy</SelectItem>
                      <SelectItem value="courage">Courage & Bravery</SelectItem>
                      <SelectItem value="friendship">Friendship & Sharing</SelectItem>
                      <SelectItem value="nature">Nature & Environment</SelectItem>
                      <SelectItem value="creativity">Creativity & Imagination</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 'voice':
        return (
          <div className="space-y-6" data-testid="wizard-voice-step">
            <div className="text-center">
              <Mic className="h-12 w-12 text-purple-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-white mb-2">Voice & Audio</h2>
              <p className="text-gray-300">Add magical narration to bring the story to life</p>
            </div>

            <VoiceSelection
              value={{
                includeAudio: watchedValues.includeAudio,
                voiceType: watchedValues.voiceType
              }}
              onChange={(voiceData: { includeAudio: boolean; voiceType: string }) => {
                form.setValue('voiceType', voiceData.voiceType as any);
                form.setValue('includeAudio', voiceData.includeAudio);
              }}
            />

            {/* Create Story Button */}
            <div className="mt-8 text-center">
              <Button
                type="button"
                onClick={async () => {
                  setIsSubmitting(true);
                  try {
                    // Get sessionId from URL or localStorage  
                    const sessionId = new URLSearchParams(location.search).get("session_id") ||
                      localStorage.getItem("last_session_id") || "";
                    
                    // Get all form values with defaults
                    const formData = {
                      childName: form.getValues('childName') || 'Alex',
                      age: form.getValues('age') || 6,
                      interests: form.getValues('interests') || 'adventures and magic',
                      occasion: form.getValues('occasion') || 'bedtime',
                      tone: form.getValues('tone') || 'gentle',
                      storyLength: form.getValues('storyLength') || 'medium',
                      storyType: form.getValues('storyType') || 'single',
                      educationalTheme: form.getValues('educationalTheme') || 'none',
                      includeAudio: form.getValues('includeAudio') || false,
                      voiceType: form.getValues('voiceType') || 'professional',
                      skinTone: form.getValues('skinTone'),
                      hairColor: form.getValues('hairColor'),
                      hairStyle: form.getValues('hairStyle'),
                      eyeColor: form.getValues('eyeColor'),
                      gender: form.getValues('gender'),
                      childGender: form.getValues('childGender') || form.getValues('gender'),
                      familyMembers: form.getValues('familyMembers') || [],
                      culturalElements: form.getValues('culturalElements'),
                      characterImage: form.getValues('characterImage'),
                      characterAnalysis: form.getValues('characterAnalysis'),
                      sessionId // Include sessionId in request body
                    };
                    console.log('Creating story with data:', formData);
                    await onSubmit(formData as any);
                  } catch (error) {
                    console.error('Error submitting:', error);
                    setIsSubmitting(false);
                  }
                }}
                disabled={isSubmitting}
                size="lg"
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3"
                data-testid="button-create-story"
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
                    Creating Your Story...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <SparklesIcon className="h-5 w-5" />
                    Create My Story
                  </div>
                )}
              </Button>
            </div>
          </div>
        );


      default:
        return null;
    }
  };

  return (
    <>
      <SEOHead 
        title="Story Creation Wizard - Bedtime by You"
        description="Create a personalized bedtime story for your child with our interactive wizard. Customize characters, choose themes, and see a live preview."
      />

      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            {/* Progress Header */}
            <div className="mb-8">
              <div className="text-center mb-6">
                <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
                  Story Creation Wizard
                </h1>
                <p className="text-gray-300">
                  Step {currentStep + 1} of {WIZARD_STEPS.length}: {WIZARD_STEPS[currentStep].title}
                </p>
              </div>
              
              <Progress 
                value={getProgressPercentage()} 
                className="w-full h-3 bg-gray-700"
                data-testid="wizard-progress"
              />
              
              {/* Step Navigation */}
              <div className="flex justify-between mt-4">
                {WIZARD_STEPS.map((step, index) => {
                  const StepIcon = step.icon;
                  const isActive = index === currentStep;
                  const isCompleted = index < currentStep;
                  
                  return (
                    <div
                      key={step.id}
                      className={`flex flex-col items-center space-y-2 ${
                        isActive ? 'text-purple-400' : isCompleted ? 'text-green-400' : 'text-gray-500'
                      }`}
                      data-testid={`wizard-step-${step.id}`}
                    >
                      <div
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center ${
                          isActive
                            ? 'border-purple-400 bg-purple-400/20'
                            : isCompleted
                            ? 'border-green-400 bg-green-400/20'
                            : 'border-gray-500'
                        }`}
                      >
                        <StepIcon className="h-5 w-5" />
                      </div>
                      <span className="text-xs text-center hidden sm:block">{step.title}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step Content */}
            <Form {...form}>
              <Card className="bg-gray-900/50 backdrop-blur-sm border-gray-700">
                <CardContent className="p-8">
                  {renderStepContent()}
                  
                  {/* Navigation Buttons */}
                  <div className="flex justify-between mt-8">
                    <Button
                      type="button"
                      onClick={prevStep}
                      disabled={currentStep === 0}
                      variant="outline"
                      className="border-gray-600 text-gray-300 hover:bg-gray-800"
                      data-testid="button-previous"
                    >
                      Previous
                    </Button>
                    
                    {currentStep < WIZARD_STEPS.length - 1 && (
                      <Button
                        type="button"
                        onClick={nextStep}
                        className="bg-purple-600 hover:bg-purple-700 text-white"
                        data-testid="button-next"
                      >
                        Next
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Form>
          </div>
        </div>
      </div>
    </>
  );
}