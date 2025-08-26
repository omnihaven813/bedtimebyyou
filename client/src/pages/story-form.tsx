import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { storyFormSchema, type StoryFormData } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SparklesIcon } from "lucide-react";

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
    },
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
    <div className="pt-20 min-h-screen" data-testid="story-form-page">
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 card-glow">
            <h2 className="text-3xl font-bold text-center mb-8" data-testid="story-form-title">
              Tell Us About Your Child
            </h2>
            <p className="text-center text-white/80 mb-8" data-testid="story-form-subtitle">
              Help us create the perfect story just for them!
            </p>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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

                <FormField
                  control={form.control}
                  name="interests"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="label-interests">Interests & Hobbies *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., unicorns, soccer, art, dinosaurs"
                          className="bg-white/10 border-white/20 text-white placeholder-white/50"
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
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-occasion">
                            <SelectValue placeholder="Just because" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="">Just because</SelectItem>
                          <SelectItem value="birthday">Birthday</SelectItem>
                          <SelectItem value="first-day-school">First day of school</SelectItem>
                          <SelectItem value="moving">Moving to new home</SelectItem>
                          <SelectItem value="new-sibling">New baby sibling</SelectItem>
                          <SelectItem value="graduation">Graduation</SelectItem>
                          <SelectItem value="holiday">Holiday celebration</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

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

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="button-generate-story"
                >
                  {isSubmitting ? "Generating..." : "Generate My Story"}
                  <SparklesIcon className="w-5 h-5 ml-2" />
                </button>
              </form>
            </Form>
          </div>
        </div>
      </section>
    </div>
  );
}
