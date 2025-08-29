import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { freeTrialSchema, type FreeTrialData } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import CharacterCustomizationComponent from "@/components/character-customization";
import { SparklesIcon, GiftIcon, Star, Heart, ArrowRight } from "lucide-react";
import SEOHead from "@/components/seo-head";

export default function FreeTrial() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FreeTrialData>({
    resolver: zodResolver(freeTrialSchema),
    defaultValues: {
      childName: "",
      age: 6,
      interests: "",
      email: "",
      childGender: "prefer-not-to-say",
      skinTone: undefined,
      hairColor: undefined,
      eyeColor: undefined,
      characterImage: undefined,
    },
  });

  const [characterCustomization, setCharacterCustomization] = useState({
    skinTone: form.watch('skinTone'),
    hairColor: form.watch('hairColor'),
    hairStyle: form.watch('hairStyle'),
    eyeColor: form.watch('eyeColor'),
    characterImage: form.watch('characterImage'),
    visualDescriptor: form.watch('visualDescriptor'),
    characterSeed: form.watch('characterSeed'),
    descriptorJson: form.watch('descriptorJson'),
  });

  const handleCharacterCustomizationChange = (newCustomization: any) => {
    setCharacterCustomization(newCustomization);
    form.setValue('skinTone', newCustomization.skinTone);
    form.setValue('hairColor', newCustomization.hairColor);
    form.setValue('hairStyle', newCustomization.hairStyle);
    form.setValue('eyeColor', newCustomization.eyeColor);
    form.setValue('characterImage', newCustomization.characterImage);
    form.setValue('visualDescriptor', newCustomization.visualDescriptor);
    form.setValue('characterSeed', newCustomization.characterSeed);
    form.setValue('descriptorJson', newCustomization.descriptorJson);
  };

  const onSubmit = async (data: FreeTrialData) => {
    setIsSubmitting(true);
    try {
      // First check if user can create a free trial
      const eligibilityResponse = await apiRequest("GET", `/api/check-trial-eligibility/${encodeURIComponent(data.email)}`);
      const eligibility = await eligibilityResponse.json();
      
      if (!eligibility.canCreate) {
        toast({
          title: "Trial Limit Reached",
          description: `You've used all ${eligibility.maxAttempts} free trials. Please purchase a full story to continue enjoying personalized bedtime tales!`,
          variant: "destructive",
        });
        // Redirect to purchase page after showing message
        setTimeout(() => {
          setLocation('/');
        }, 3000);
        return;
      }
      
      const response = await apiRequest("POST", "/api/generate-free-trial", data);
      const result = await response.json();
      
      if (result.success) {
        setLocation(`/trial-preview?storyId=${result.storyId}`);
      } else {
        throw new Error(result.message || "Failed to generate free trial story");
      }
    } catch (error: any) {
      // Handle specific trial limit error
      if (error.message.includes("maximum of 3 free trials")) {
        toast({
          title: "Trial Limit Reached",
          description: "You've reached the maximum of 3 free trials. Please purchase a story to continue enjoying personalized bedtime tales!",
          variant: "destructive",
        });
        setTimeout(() => {
          setLocation('/');
        }, 3000);
      } else {
        toast({
          title: "Generation Error",
          description: error.message || "Failed to generate free trial story",
          variant: "destructive",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <SEOHead 
        title="Free Trial - Try a Personalized Bedtime Story Sample | Bedtime by You"
        description="Create a free personalized bedtime story sample for your child. Experience our AI-powered storytelling with custom characters and illustrations."
        keywords="free bedtime story trial, personalized story sample, AI story generator trial, custom bedtime story preview"
        canonical="https://bedtimebyyou.com/free-trial"
      />
      <div className="min-h-screen py-6 md:py-8" data-testid="free-trial-page">
      <section>
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-8 md:mb-12">
            <div className="w-16 h-16 md:w-20 md:h-20 bg-gradient-to-r from-accent/20 to-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 md:mb-6">
              <GiftIcon className="w-8 h-8 md:w-10 md:h-10 text-accent" />
            </div>
            <h2 className="text-3xl md:text-4xl font-bold mb-3 md:mb-4 px-2" data-testid="trial-title">
              <Star className="inline w-6 h-6 md:w-8 md:h-8 mr-2 text-yellow-400" />
              Try a Free Sample Story!
            </h2>
            <p className="text-white/80 text-base md:text-lg max-w-2xl mx-auto mb-3 md:mb-4 px-2" data-testid="trial-subtitle">
              Experience the magic with a personalized 200-word preview story featuring your child's customized character.
            </p>
            <p className="text-yellow-300 text-sm md:text-base max-w-xl mx-auto font-medium px-2" data-testid="email-requirement">
              📧 Just enter your email to unlock your free sample story!
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              {/* Mobile-Optimized Story Information */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 md:p-8 card-glow">
                <h3 className="text-xl md:text-2xl font-semibold mb-4 md:mb-6 flex items-center gap-2 text-white">
                  <SparklesIcon className="w-5 h-5 md:w-6 md:h-6" />
                  Your Child's Details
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
                            placeholder="e.g., Emma"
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

                  <FormField
                    control={form.control}
                    name="childGender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-gender">Gender</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value || "prefer-not-to-say"}
                        >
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
                        <FormDescription className="text-white/60 text-sm">
                          This helps with pronouns and outfit style (optional)
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel data-testid="label-email">Email Address *</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="parent@email.com"
                            type="email"
                            className="bg-white/10 border-white/20 text-white placeholder-white/50"
                            data-testid="input-email"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription className="text-white/60 text-sm">
                          We'll use this to send you the story and updates about new features.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="interests"
                  render={({ field }) => (
                    <FormItem className="mt-6">
                      <FormLabel data-testid="label-interests">What does your child love? *</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="e.g., unicorns, soccer, art, dinosaurs"
                          className="bg-white/10 border-white/20 text-white placeholder-white/50 min-h-[100px]"
                          data-testid="input-interests"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Character Customization */}
              <CharacterCustomizationComponent
                value={characterCustomization}
                onChange={handleCharacterCustomizationChange}
                childName={form.watch('childName')}
              />

              {/* Free Trial Features */}
              <div className="bg-gradient-to-r from-green-500/20 to-blue-500/20 backdrop-blur-sm rounded-2xl p-6 border border-green-500/30">
                <div className="flex items-center gap-3 mb-4">
                  <Heart className="w-6 h-6 text-green-400" />
                  <h3 className="text-xl font-semibold text-white">Free Trial Features</h3>
                </div>
                <ul className="space-y-2 text-white/90">
                  <li>✨ <strong>Personalized Story:</strong> 150-200 word preview tailored to your child</li>
                  <li>🎨 <strong>Custom Character:</strong> Story features your child's appearance</li>
                  <li>📖 <strong>Age-Appropriate:</strong> Content perfectly suited for your child's age</li>
                  <li>🚀 <strong>Instant Generation:</strong> Story ready in seconds</li>
                </ul>
                <div className="mt-4 p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                  <p className="text-white/90 text-sm">
                    <strong>Love it?</strong> Upgrade to get full-length stories with multi-page illustrations!
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <SparklesIcon className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-yellow-200 font-medium text-sm mb-1">Ready to Generate Your Story?</p>
                      <p className="text-yellow-300/80 text-xs">
                        Make sure you've filled in your child's name, age, interests, and email address. 
                        {characterCustomization.characterImage ? ' Your character is ready!' : ' Optionally, create a custom character above.'}
                      </p>
                    </div>
                  </div>
                </div>
                
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full btn-primary text-lg py-6 disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="button-generate-trial"
                >
                  {isSubmitting ? (
                    <>
                      <SparklesIcon className="w-5 h-5 mr-2 animate-spin" />
                      Creating Your Free Story...
                    </>
                  ) : (
                    <>
                      <GiftIcon className="w-5 h-5 mr-2" />
                      Generate Free Story
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </section>
      </div>
    </>
  );
}