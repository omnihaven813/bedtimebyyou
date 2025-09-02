import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import SEOHead from "@/components/seo-head";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Mic, MicOff, Play, Pause, Upload, Check, Crown, Heart, ArrowRight, Volume2, Sparkles } from "lucide-react";

const voiceCloneSchema = z.object({
  voiceName: z.string().min(1, "Voice name is required"),
  voiceDescription: z.string().optional(),
  parentName: z.string().min(1, "Parent name is required"),
  email: z.string().email("Valid email required"),
  recordingMethod: z.enum(["browser", "upload"]),
  audioFile: z.any().optional(),
});

type VoiceCloneData = z.infer<typeof voiceCloneSchema>;

export default function VoiceCloning() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [step, setStep] = useState<"setup" | "record" | "upload" | "processing" | "complete" | "ai-preview">("setup");
  const [hasVoiceCloning, setHasVoiceCloning] = useState(false);
  const [isCheckingPurchase, setIsCheckingPurchase] = useState(false);
  const [aiVoiceUrl, setAiVoiceUrl] = useState<string | null>(null);
  const [isPlayingAi, setIsPlayingAi] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const form = useForm<VoiceCloneData>({
    resolver: zodResolver(voiceCloneSchema),
    defaultValues: {
      voiceName: "",
      voiceDescription: "",
      parentName: "",
      email: "",
      recordingMethod: "browser",
    },
  });

  const createVoiceCloneMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/voice-clone/create", data);
      return response.json();
    },
    onSuccess: () => {
      setStep("complete");
      toast({
        title: "Voice Clone Created!",
        description: "Your personalized voice is being processed. You'll receive an email when it's ready.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error Creating Voice Clone",
        description: error.message || "Something went wrong",
        variant: "destructive",
      });
    },
  });

  // Cleanup timer on component unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach(track => track.stop());
      };

      setMediaRecorder(recorder);
      setAudioChunks(chunks);
      setIsRecording(true);
      setRecordingTime(0);
      recorder.start();

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          if (prev >= 300) { // Auto-stop at 5 minutes
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);

    } catch (error) {
      toast({
        title: "Recording Error",
        description: "Could not access microphone. Please check permissions.",
        variant: "destructive",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const playRecording = () => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      setIsPlaying(true);
      audio.play();
      audio.onended = () => setIsPlaying(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        toast({
          title: "File Too Large",
          description: "Please upload a file smaller than 50MB",
          variant: "destructive",
        });
        return;
      }
      
      setAudioBlob(file);
      setAudioUrl(URL.createObjectURL(file));
      form.setValue("audioFile", file);
    }
  };

  const onSubmit = async (data: VoiceCloneData) => {
    if (!audioBlob) {
      toast({
        title: "No Audio Recording",
        description: "Please record or upload an audio sample",
        variant: "destructive",
      });
      return;
    }

    setStep("processing");
    setUploadProgress(0);

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + Math.random() * 15;
      });
    }, 500);

    try {
      const formData = new FormData();
      formData.append("voiceName", data.voiceName);
      formData.append("voiceDescription", data.voiceDescription || "");
      formData.append("parentName", data.parentName);
      formData.append("email", data.email);
      formData.append("audioFile", audioBlob);
      
      await createVoiceCloneMutation.mutateAsync(formData);
      setUploadProgress(100);
      clearInterval(progressInterval);
    } catch (error) {
      clearInterval(progressInterval);
      setStep("upload");
    }
  };

  const proceedToCheckout = () => {
    setLocation("/checkout?upgrade=voice-clone&voiceName=" + encodeURIComponent(form.getValues("voiceName")));
  };

  if (step === "complete") {
    return (
      <div className="min-h-screen pt-20 pb-12" data-testid="voice-clone-complete">
        <div className="container mx-auto px-4 max-w-2xl">
          <Card className="bg-white/5 backdrop-blur-sm border-white/20">
            <CardHeader className="text-center pb-8">
              <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-teal-500 rounded-full mx-auto mb-6 flex items-center justify-center">
                <Check className="w-10 h-10 text-white" />
              </div>
              <CardTitle className="text-3xl text-white mb-4">
                Voice Clone Created Successfully! 
              </CardTitle>
              <CardDescription className="text-white/70 text-lg">
                Your personalized AI voice is being processed and will be ready within 24 hours.
                We'll send you an email notification when it's ready to use in your stories.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center space-y-6">
              <div className="bg-white/5 rounded-lg p-6">
                <h3 className="text-xl font-semibold text-white mb-3">What's Next?</h3>
                <div className="space-y-3 text-white/80">
                  <p>✨ Your voice sample is being processed by our AI</p>
                  <p>📧 You'll receive an email when it's ready (usually within 24 hours)</p>
                  <p>🎯 Use your cloned voice in any future stories</p>
                  <p>❤️ Create magical bedtime experiences with your own voice</p>
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  onClick={() => setLocation("/story-form")}
                  className="btn-primary"
                  data-testid="create-story-button"
                >
                  Create Your First Story
                </Button>
                <Button
                  onClick={() => setLocation("/collections")}
                  variant="outline"
                  className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                  data-testid="browse-collections-button"
                >
                  Browse Collections
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 pb-12" data-testid="voice-cloning-page">
      <SEOHead 
        title="AI Voice Cloning - Create Custom Parent Voice for Bedtime Stories | Bedtime by You"
        description="Clone your voice with AI for personalized bedtime story narration. Record once, use forever in all your child's custom stories. Professional voice cloning technology for magical storytelling."
        keywords="AI voice cloning, parent voice bedtime stories, custom voice narration, personalized story reading, voice clone technology, bedtime story voice, AI voice generator"
        canonical="https://bedtimebyyou.com/voice-cloning"
        structuredData={{
          "@context": "https://schema.org",
          "@type": "Service",
          "name": "AI Voice Cloning for Bedtime Stories",
          "description": "Professional AI voice cloning service for personalized bedtime story narration",
          "provider": {
            "@type": "Organization",
            "name": "Bedtime by You"
          },
          "offers": {
            "@type": "Offer",
            "name": "AI Voice Cloning",
            "price": "4.99",
            "priceCurrency": "USD",
            "availability": "https://schema.org/InStock"
          }
        }}
      />
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 px-4 py-2 rounded-full border border-blue-500/30 backdrop-blur-sm mb-6">
            <Mic className="w-4 h-4 text-blue-400" />
            <span className="text-sm text-blue-200 font-medium">AI Voice Cloning Technology</span>
          </div>
          
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-white">
            Create Your <span className="gradient-text">AI Voice Clone</span>
          </h1>
          <p className="text-white/80 text-lg max-w-2xl mx-auto">
            Record your voice and we'll create a personalized AI narrator that sounds just like you. 
            Perfect for reading bedtime stories when you can't be there.
          </p>
        </div>

        {/* Pricing Banner */}
        <div className="mb-12">
          <Card className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-400/30">
            <CardContent className="flex items-center justify-between p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                  <Crown className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">Premium Voice Cloning</h3>
                  <p className="text-white/70">One-time setup • Unlimited stories</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-purple-400 mb-1">$4.99</div>
                <Badge className="bg-purple-500/20 text-purple-300">One-time fee</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Step 1: Voice Information */}
            {step === "setup" && (
              <Card className="bg-white/5 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-2xl text-white flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-sm font-bold">1</div>
                    Voice Setup Information
                  </CardTitle>
                  <CardDescription className="text-white/70">
                    Tell us about your voice clone to create the perfect storytelling experience
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="voiceName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white">Voice Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Mom's Voice, Dad's Voice, etc."
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                              {...field}
                              data-testid="input-voice-name"
                            />
                          </FormControl>
                          <FormDescription className="text-white/60">
                            What should we call this voice?
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="parentName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-white">Your Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Your full name"
                              className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                              {...field}
                              data-testid="input-parent-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white">Email Address</FormLabel>
                        <FormControl>
                          <Input 
                            type="email"
                            placeholder="your.email@example.com"
                            className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                            {...field}
                            data-testid="input-email"
                          />
                        </FormControl>
                        <FormDescription className="text-white/60">
                          We'll notify you when your voice clone is ready
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="voiceDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white">Voice Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Warm, gentle voice perfect for bedtime stories..."
                            className="bg-white/10 border-white/20 text-white placeholder:text-white/50"
                            {...field}
                            data-testid="textarea-voice-description"
                          />
                        </FormControl>
                        <FormDescription className="text-white/60">
                          Describe the tone and characteristics of your voice
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="button"
                    onClick={() => setStep("record")}
                    className="w-full btn-primary"
                    data-testid="button-continue-to-recording"
                  >
                    Continue to Recording
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Step 2: Voice Recording */}
            {step === "record" && (
              <Card className="bg-white/5 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-2xl text-white flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-sm font-bold">2</div>
                    Record Your Voice Sample
                  </CardTitle>
                  <CardDescription className="text-white/70">
                    Record at least 30 seconds of clear speech for the best voice clone quality
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Recording Method Selection */}
                  <FormField
                    control={form.control}
                    name="recordingMethod"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white">Recording Method</FormLabel>
                        <div className="grid grid-cols-2 gap-4 mt-2">
                          <Button
                            type="button"
                            variant={field.value === "browser" ? "default" : "outline"}
                            onClick={() => field.onChange("browser")}
                            className="h-auto p-4 flex flex-col items-center gap-2"
                            data-testid="button-browser-recording"
                          >
                            <Mic className="w-6 h-6" />
                            <span>Record Now</span>
                          </Button>
                          <Button
                            type="button"
                            variant={field.value === "upload" ? "default" : "outline"}
                            onClick={() => field.onChange("upload")}
                            className="h-auto p-4 flex flex-col items-center gap-2"
                            data-testid="button-upload-recording"
                          >
                            <Upload className="w-6 h-6" />
                            <span>Upload File</span>
                          </Button>
                        </div>
                      </FormItem>
                    )}
                  />

                  {/* Sample Script */}
                  <div className="bg-white/5 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-3">Sample Script (Optional)</h3>
                    <p className="text-white/80 leading-relaxed">
                      "Hello, my dear child. Tonight, I have a very special bedtime story just for you. 
                      It's about a brave little adventurer who discovers that the greatest magic comes from 
                      believing in yourself. So get comfortable, close your eyes, and let's begin this 
                      magical journey together. Once upon a time, in a land filled with wonder and dreams..."
                    </p>
                    <p className="text-white/60 text-sm mt-3">
                      Feel free to read this script or speak naturally about anything for 30-60 seconds
                    </p>
                  </div>

                  {/* Browser Recording */}
                  {form.watch("recordingMethod") === "browser" && (
                    <div className="space-y-4">
                      <div className="bg-white/5 rounded-lg p-6 text-center">
                        <div className="w-24 h-24 bg-gradient-to-r from-red-500 to-pink-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                          {isRecording ? (
                            <div className="w-6 h-6 bg-white rounded-full animate-pulse" />
                          ) : (
                            <Mic className="w-12 h-12 text-white" />
                          )}
                        </div>
                        
                        <div className="text-2xl font-bold text-white mb-2">
                          {formatTime(recordingTime)}
                        </div>
                        
                        <div className="flex justify-center gap-4 mb-4">
                          {!isRecording ? (
                            <Button
                              type="button"
                              onClick={startRecording}
                              className="bg-red-500 hover:bg-red-600 text-white"
                              data-testid="button-start-recording"
                            >
                              <Mic className="w-5 h-5 mr-2" />
                              Start Recording
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              onClick={stopRecording}
                              className="bg-gray-500 hover:bg-gray-600 text-white"
                              data-testid="button-stop-recording"
                            >
                              <MicOff className="w-5 h-5 mr-2" />
                              Stop Recording
                            </Button>
                          )}
                          
                          {audioUrl && (
                            <Button
                              type="button"
                              onClick={playRecording}
                              variant="outline"
                              className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                              disabled={isPlaying}
                              data-testid="button-play-recording"
                            >
                              {isPlaying ? (
                                <Pause className="w-5 h-5 mr-2" />
                              ) : (
                                <Play className="w-5 h-5 mr-2" />
                              )}
                              {isPlaying ? "Playing..." : "Play Recording"}
                            </Button>
                          )}
                        </div>
                        
                        {recordingTime < 30 && recordingTime > 0 && (
                          <p className="text-orange-400 text-sm">
                            Please record for at least 30 seconds for best quality
                          </p>
                        )}
                        
                        {recordingTime >= 30 && (
                          <p className="text-green-400 text-sm">
                            Great! You have enough audio for a high-quality voice clone
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* File Upload */}
                  {form.watch("recordingMethod") === "upload" && (
                    <div className="space-y-4">
                      <div className="border-2 border-dashed border-white/30 rounded-lg p-8 text-center">
                        <Upload className="w-12 h-12 text-white/60 mx-auto mb-4" />
                        <h3 className="text-lg font-semibold text-white mb-2">Upload Audio File</h3>
                        <p className="text-white/60 mb-4">
                          Upload an MP3, WAV, or M4A file (max 50MB, 30 seconds minimum)
                        </p>
                        <Input
                          type="file"
                          accept="audio/*"
                          onChange={handleFileUpload}
                          className="bg-white/10 border-white/20 text-white file:bg-white/20 file:border-0 file:text-white"
                          data-testid="input-audio-file"
                        />
                      </div>
                      
                      {audioUrl && (
                        <div className="bg-white/5 rounded-lg p-4 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Volume2 className="w-5 h-5 text-white" />
                            <span className="text-white">Audio uploaded successfully</span>
                          </div>
                          <Button
                            type="button"
                            onClick={playRecording}
                            variant="outline"
                            size="sm"
                            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                            disabled={isPlaying}
                            data-testid="button-play-uploaded"
                          >
                            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex gap-4">
                    <Button
                      type="button"
                      onClick={() => setStep("setup")}
                      variant="outline"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                      data-testid="button-back-to-setup"
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      onClick={async () => {
                        // Check if user has already purchased voice cloning
                        setIsCheckingPurchase(true);
                        try {
                          const response = await fetch('/api/voice-clone/check-purchase');
                          const data = await response.json();
                          
                          if (data.hasPurchased) {
                            // User has purchased - show AI preview
                            setHasVoiceCloning(true);
                            setStep("ai-preview");
                            
                            // Generate AI voice preview
                            const formData = new FormData();
                            formData.append("audioFile", audioBlob!);
                            formData.append("text", "This is how your AI voice will sound when narrating bedtime stories for your child.");
                            
                            const aiResponse = await fetch('/api/voice-clone/generate-preview', {
                              method: 'POST',
                              body: formData
                            });
                            
                            if (aiResponse.ok) {
                              const aiBlob = await aiResponse.blob();
                              setAiVoiceUrl(URL.createObjectURL(aiBlob));
                            }
                          } else {
                            // User hasn't purchased - continue to payment
                            setStep("upload");
                          }
                        } catch (error) {
                          console.error('Error checking purchase status:', error);
                          // Default to payment flow if check fails
                          setStep("upload");
                        } finally {
                          setIsCheckingPurchase(false);
                        }
                      }}
                      className="btn-primary flex-1"
                      disabled={!audioUrl || (form.watch("recordingMethod") === "browser" && recordingTime < 30) || isCheckingPurchase}
                      data-testid="button-continue-to-payment"
                    >
                      {isCheckingPurchase ? (
                        <>Processing...</>
                      ) : (
                        <>
                          Continue
                          <ArrowRight className="w-5 h-5 ml-2" />
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Step 3: Payment & Upload */}
            {step === "upload" && (
              <Card className="bg-white/5 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-2xl text-white flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center text-sm font-bold">3</div>
                    Complete Your Voice Clone
                  </CardTitle>
                  <CardDescription className="text-white/70">
                    Review your voice clone details and proceed with payment
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Summary */}
                  <div className="bg-white/5 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Voice Clone Summary</h3>
                    <div className="space-y-3 text-white/80">
                      <div className="flex justify-between">
                        <span>Voice Name:</span>
                        <span className="font-medium">{form.getValues("voiceName")}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Parent Name:</span>
                        <span className="font-medium">{form.getValues("parentName")}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Recording Method:</span>
                        <span className="font-medium capitalize">{form.getValues("recordingMethod")}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Audio Duration:</span>
                        <span className="font-medium">{form.getValues("recordingMethod") === "browser" ? formatTime(recordingTime) : "Uploaded"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Pricing */}
                  <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-lg p-6 border border-purple-400/30">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-semibold text-white">Voice Clone Setup</h3>
                        <p className="text-white/70">One-time fee • Unlimited usage</p>
                      </div>
                      <div className="text-right">
                        <div className="text-3xl font-bold text-purple-400">$19</div>
                        <Badge className="bg-purple-500/20 text-purple-300 mt-1">Premium Feature</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Button
                      type="button"
                      onClick={() => setStep("record")}
                      variant="outline"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                      data-testid="button-back-to-recording"
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      onClick={proceedToCheckout}
                      className="btn-primary flex-1"
                      data-testid="button-proceed-to-checkout"
                    >
                      <Heart className="w-5 h-5 mr-2" />
                      Proceed to Checkout
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* AI Voice Preview Step (for users who already purchased) */}
            {step === "ai-preview" && (
              <Card className="bg-white/5 backdrop-blur-sm border-white/20">
                <CardHeader>
                  <CardTitle className="text-2xl text-white flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-sm font-bold">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    Your AI Voice Preview
                  </CardTitle>
                  <CardDescription className="text-white/70">
                    Since you've already purchased voice cloning, here's how your AI voice will sound
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Your Voice Recording */}
                  <div className="bg-white/5 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-3">Your Original Voice</h3>
                    <div className="flex items-center gap-4">
                      <Button
                        type="button"
                        onClick={playRecording}
                        variant="outline"
                        className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                        disabled={isPlaying}
                        data-testid="button-play-original-voice"
                      >
                        {isPlaying ? <Pause className="w-5 h-5 mr-2" /> : <Play className="w-5 h-5 mr-2" />}
                        {isPlaying ? "Playing..." : "Play Your Voice"}
                      </Button>
                    </div>
                  </div>

                  {/* AI Voice Preview */}
                  <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-lg p-6 border border-purple-400/30">
                    <h3 className="text-lg font-semibold text-white mb-3">AI Voice Preview</h3>
                    <p className="text-white/70 mb-4">
                      This is how your voice will sound when narrating bedtime stories
                    </p>
                    {aiVoiceUrl ? (
                      <div className="flex items-center gap-4">
                        <Button
                          type="button"
                          onClick={() => {
                            if (aiVoiceUrl) {
                              const audio = new Audio(aiVoiceUrl);
                              setIsPlayingAi(true);
                              audio.play();
                              audio.onended = () => setIsPlayingAi(false);
                            }
                          }}
                          className="bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90"
                          disabled={isPlayingAi}
                          data-testid="button-play-ai-voice"
                        >
                          {isPlayingAi ? <Pause className="w-5 h-5 mr-2" /> : <Play className="w-5 h-5 mr-2" />}
                          {isPlayingAi ? "Playing AI Voice..." : "Play AI Voice"}
                        </Button>
                      </div>
                    ) : (
                      <div className="text-center py-4">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400 mx-auto mb-2"></div>
                        <p className="text-white/60">Generating AI voice preview...</p>
                      </div>
                    )}
                  </div>

                  {/* Voice Settings Summary */}
                  <div className="bg-white/5 rounded-lg p-6">
                    <h3 className="text-lg font-semibold text-white mb-3">Voice Settings</h3>
                    <div className="space-y-2 text-white/80">
                      <div className="flex justify-between">
                        <span>Voice Name:</span>
                        <span className="font-medium">{form.getValues("voiceName")}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Status:</span>
                        <Badge className="bg-green-500/20 text-green-300">Ready to Use</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Button
                      type="button"
                      onClick={() => setStep("record")}
                      variant="outline"
                      className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                      data-testid="button-rerecord"
                    >
                      Re-record Voice
                    </Button>
                    <Button
                      type="submit"
                      className="btn-primary flex-1"
                      data-testid="button-save-voice"
                    >
                      Save Voice Clone
                      <Check className="w-5 h-5 ml-2" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Processing State */}
            {step === "processing" && (
              <Card className="bg-white/5 backdrop-blur-sm border-white/20">
                <CardContent className="py-12 text-center">
                  <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mx-auto mb-6 flex items-center justify-center animate-pulse">
                    <Mic className="w-10 h-10 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-white mb-4">Processing Your Voice Clone</h2>
                  <p className="text-white/70 mb-6">Please wait while we upload and process your audio...</p>
                  <div className="max-w-md mx-auto">
                    <Progress value={uploadProgress} className="mb-4" />
                    <p className="text-white/60 text-sm">{Math.round(uploadProgress)}% Complete</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </form>
        </Form>
      </div>
    </div>
  );
}