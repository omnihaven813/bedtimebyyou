import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { freeTrialSchema, type FreeTrialData } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SparklesIcon, GiftIcon } from "lucide-react";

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
    },
  });

  const onSubmit = async (data: FreeTrialData) => {
    setIsSubmitting(true);
    try {
      const response = await apiRequest("POST", "/api/generate-free-trial", data);
      const result = await response.json();
      
      if (result.success) {
        setLocation(`/trial-preview?storyId=${result.storyId}`);
      } else {
        throw new Error("Failed to generate free trial story");
      }
    } catch (error: any) {
      toast({
        title: "Generation Error",
        description: error.message || "Failed to generate free trial story",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen magic-bg" data-testid="free-trial-page">
      <section className="py-20">
        <div className="container mx-auto px-4 max-w-2xl">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 card-glow">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-r from-accent/20 to-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <GiftIcon className="w-8 h-8 text-accent" />
              </div>
              <h2 className="text-3xl font-bold mb-4" data-testid="trial-title">
                Try a Free Sample Story!
              </h2>
              <p className="text-white/80" data-testid="trial-subtitle">
                Experience the magic with a personalized 200-word preview story featuring your child. No payment required!
              </p>
            </div>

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
                  name="interests"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel data-testid="label-interests">What does your child love? *</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., unicorns, soccer, art"
                          className="bg-white/10 border-white/20 text-white placeholder-white/50"
                          data-testid="input-interests"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="button-generate-trial"
                >
                  {isSubmitting ? "Creating Magic..." : "Generate Free Sample"}
                  <SparklesIcon className="w-5 h-5 ml-2" />
                </button>
              </form>
            </Form>

            <div className="mt-8 p-4 bg-accent/10 rounded-xl border border-accent/20">
              <p className="text-center text-sm text-white/80" data-testid="trial-benefits">
                ✨ Your free sample includes personalized storytelling<br/>
                📖 See your child as the main character<br/>
                🎁 No credit card required
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}