import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { storyFormSchema, type StoryFormData } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import CharacterCustomizationComponent from "@/components/character-customization";
import { SparklesIcon, BookOpen, Heart } from "lucide-react";

export default function StoryForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<StoryFormData>({
    resolver: zodResolver(storyFormSchema),
    defaultValues: {
      childName: "",
      age: 6,
      interests: "",
      occasion: "",
      tone: "gentle",
      storyLength: "medium",
      skinTone: undefined,
      hairColor: undefined,
      eyeColor: undefined,
      characterImage: undefined,
    },
  });

  const [characterCustomization, setCharacterCustomization] = useState({
    skinTone: form.watch('skinTone'),
    hairColor: form.watch('hairColor'),
    eyeColor: form.watch('eyeColor'),
    characterImage: form.watch('characterImage'),
  });

  // Get session ID from URL parameters
  const sessionId = new URLSearchParams(window.location.search).get("session_id");

  useEffect(() => {
    if (!sessionId) {
      toast({
        title: "Missing Session",
        description: "Please complete checkout first",
        variant: "destructive",
      });
      setLocation("/checkout");
    }
  }, [sessionId, setLocation, toast]);

  const handleCharacterCustomizationChange = (newCustomization: any) => {
    setCharacterCustomization(newCustomization);
    form.setValue('skinTone', newCustomization.skinTone);
    form.setValue('hairColor', newCustomization.hairColor);
    form.setValue('eyeColor', newCustomization.eyeColor);
    form.setValue('characterImage', newCustomization.characterImage);
  };

  const onSubmit = async (data: StoryFormData) => {
    if (!sessionId) return;
    
    setIsSubmitting(true);
    try {
      const response = await apiRequest("POST", "/api/submit-story-form", {
        sessionId,
        ...data
      });
      
      const result = await response.json();
      
      if (result.success) {
        setLocation(`/download?orderId=${result.orderId}`);
      } else {
        throw new Error("Failed to submit story form");
      }
    } catch (error: any) {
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
    return null;
  }

  return (
    <div className="min-h-screen py-8" data-testid="story-form-page">
      <section>
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold mb-4" data-testid="story-form-title">
              <SparklesIcon className="inline w-8 h-8 mr-2 text-purple-400" />
              Create Your Magical Story
            </h2>
            <p className="text-white/80 text-lg" data-testid="story-form-subtitle">
              Tell us about your child and we'll craft a personalized adventure with beautiful illustrations!
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              {/* Basic Story Information */}
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 card-glow">
                <h3 className="text-2xl font-semibold mb-6 flex items-center gap-2 text-white">
                  <BookOpen className="w-6 h-6" />
                  Story Details
                </h3>
                <div className="grid gap-6 md:grid-cols-2">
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