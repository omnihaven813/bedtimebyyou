import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import SEOHead from "@/components/seo-head";
import { 
  BookOpen, 
  Download, 
  RefreshCw, 
  Edit3, 
  Calendar,
  Star,
  Clock,
  User,
  Palette,
  Volume2,
  FileImage,
  ArrowLeft,
  Sparkles,
  Wand2,
  Zap,
  AlertCircle,
  X,
  RotateCcw,
  HelpCircle,
  Edit,
  Play
} from "lucide-react";
import { Link } from "wouter";
import { ShareStoryDialog } from "@/components/share-story-dialog";
import AudioPlayer from "@/components/audio-player";
import { AnimatedText, RevealText, StaggeredText } from "@/components/ui/animated-text";
import { AnimatedImage, FloatingImage } from "@/components/ui/animated-image";
import { InteractiveStoryCard, PulsingHeart } from "@/components/ui/interactive-story-card";
import { motion } from "framer-motion";

interface StoryOrder {
  id: string;
  childName: string;
  age: number;
  interests: string;
  storyType: string;
  storyContent: string;
  illustrationUrl?: string;
  illustrationPages?: string[];
  characterDescription?: string;
  characterIntro?: string;
  storyJson?: string;
  audioUrl?: string;
  canRewrite: boolean;
  seriesId?: string;
  seriesDay?: number;
  status: string;
  createdAt: string;
  revisionsUsed?: number;
  maxRevisions?: number;
  originalStoryContent?: string;
  revisionHistory?: Array<{
    date: string;
    instruction: string;
    content: string;
  }>;
}

export default function StoryOutput() {
  const [, params] = useRoute("/story-output/:orderId");
  // Support both route params and query params for backward compatibility
  const orderId = params?.orderId || new URLSearchParams(window.location.search).get("storyId") || new URLSearchParams(window.location.search).get("orderId");
  const jobId = new URLSearchParams(window.location.search).get("jobId");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [rewriteDialogOpen, setRewriteDialogOpen] = useState(false);
  const [rewriteInstructions, setRewriteInstructions] = useState("");
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("Initializing story generation...");

  // Use new async status polling if jobId is available, otherwise fallback to old endpoint
  const { data: asyncStatus } = useQuery<{
    status: 'pending' | 'working' | 'completed' | 'failed';
    storyId: string;
    error?: string;
    jobProgress?: any;
  }>({
    queryKey: ['/api/story/status', { jobId, storyId: orderId }],
    enabled: !!(jobId && orderId),
    refetchInterval: (query) => {
      const data = query.state.data;
      return data?.status === 'completed' || data?.status === 'failed' ? false : 2000;
    },
    refetchIntervalInBackground: true,
  });

  // Fetch story order details with auto-refresh for generating stories
  const { data: order, isLoading, error } = useQuery<StoryOrder>({
    queryKey: ['/api/story-orders', orderId],
    enabled: !!orderId,
    refetchInterval: (query) => {
      // Use async status for polling control if available, otherwise use legacy logic
      if (jobId && asyncStatus) {
        return asyncStatus.status === 'completed' || asyncStatus.status === 'failed' ? false : 5000;
      }
      
      // Legacy polling logic
      const data = query.state.data as StoryOrder | undefined;
      const isGenerating = data?.status && !['completed', 'failed'].includes(data.status);
      return isGenerating ? 3000 : false;
    },
    refetchIntervalInBackground: true,
  });

  // Fetch status with progress info
  const { data: statusInfo } = useQuery<{
    stage: string;
    progress: number;
    isReady: boolean;
    isError: boolean;
    revision_count: number;
  }>({
    queryKey: ['/api/story-orders', orderId, 'status'],
    queryFn: async () => {
      const response = await fetch(`/api/story-orders/${orderId}/status`);
      if (!response.ok) throw new Error('Failed to fetch status');
      return response.json();
    },
    enabled: !!orderId,
    refetchInterval: (query) => {
      // Stop polling when story is ready or failed
      const data = query.state.data;
      return data?.isReady || data?.isError ? false : 2000;
    },
  });

  // Enhanced progress tracking based on async status or legacy status
  useEffect(() => {
    // Use async status if available (new system), otherwise fall back to legacy status
    const currentStatus = asyncStatus?.status || order?.status;
    const currentProgress = asyncStatus?.jobProgress || statusInfo?.progress;
    
    if (asyncStatus) {
      // New async status system
      const messages: Record<string, string> = {
        "pending": "🎭 Queuing your story...",
        "working": "✨ Crafting your personalized story...",
        "completed": "✅ Story complete!",
        "failed": "❌ Story generation encountered an issue"
      };
      
      setProgressMessage(messages[asyncStatus.status] || messages.pending);
      
      // Map status to progress percentage
      const progressMap: Record<string, number> = {
        "pending": 10,
        "working": 50,
        "completed": 100,
        "failed": 0
      };
      
      setProgress(progressMap[asyncStatus.status] || 10);
      
      // Auto-refresh order data when async status becomes completed
      if (asyncStatus.status === 'completed' && order?.status !== 'completed') {
        console.log('[Story Output] Async status completed, refreshing order data');
        queryClient.invalidateQueries({ queryKey: ['/api/story-orders', orderId] });
      }
    } else if (statusInfo) {
      // Legacy status system
      setProgress(statusInfo.progress || 0);
      
      const messages: Record<string, string> = {
        "generating": "🎭 Initializing story generation...",
        "generating_story": "✨ Crafting your personalized story...",
        "generating_images": "🎨 Creating beautiful illustrations...",
        "generating_audio": "🎵 Generating voice narration...",
        "polishing": "🌟 Adding final touches...",
        "completed": "✅ Story complete!",
        "failed": "❌ Story generation encountered an issue"
      };
      
      setProgressMessage(messages[statusInfo.stage] || messages.generating);
      
      if (statusInfo.isReady && order?.status !== 'completed') {
        queryClient.invalidateQueries({ queryKey: ['/api/story-orders', orderId] });
      }
    } else if (order?.status === 'completed') {
      setProgress(100);
      setProgressMessage("✅ Story complete!");
    }
  }, [asyncStatus, statusInfo, order?.status, queryClient, orderId]);

  // Fetch revision status
  const { data: revisionStatus = {} } = useQuery({
    queryKey: ['/api/revision-status', orderId],
    enabled: !!orderId,
  });

  // Rewrite story mutation using new revision system
  const rewriteMutation = useMutation({
    mutationFn: async (instructions: string) => {
      const response = await apiRequest("POST", `/api/request-revision/${orderId}`, {
        instruction: instructions
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Story Revision Started",
        description: "Your story is being revised with your instructions. This may take a few moments.",
      });
      setRewriteDialogOpen(false);
      setRewriteInstructions("");
      queryClient.invalidateQueries({ queryKey: ['/api/story-orders', orderId] });
      queryClient.invalidateQueries({ queryKey: ['/api/revision-status', orderId] });
    },
    onError: (error: any) => {
      console.error('Revision error:', error);
      const errorMessage = error.message || error.toString();
      
      if (errorMessage.includes("Maximum revisions reached") || errorMessage.includes("REVISION_LIMIT_REACHED")) {
        toast({
          title: "Revision Limit Reached",
          description: "You've used all 3 free revisions for this story. Each story package includes 3 complimentary revisions.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Revision Failed",
          description: "Failed to start story revision. Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  // Audio generation mutation
  const audioMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/story/generate-audio`, {
        storyId: orderId,
        voiceType: (order as any)?.voiceType || "professional",
        childGender: (order as any)?.childGender || "child"
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Audio Generated",
        description: "Your story narration is ready to play!",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/story-orders', orderId] });
    },
    onError: (error: any) => {
      console.error('Audio generation error:', error);
      const errorMessage = error.message || error.toString();
      
      let title = "Audio Generation Failed";
      let description = "Failed to generate audio narration. Please try again.";
      
      if (errorMessage.includes("Story content not available") || errorMessage.includes("content not available")) {
        title = "Story Not Ready";
        description = "Your story is still being created. Please wait for it to complete before generating audio.";
      } else if (errorMessage.includes("rate limit") || errorMessage.includes("quota")) {
        title = "Service Temporarily Unavailable";
        description = "Our audio service is experiencing high demand. Please try again in a few minutes.";
      }
      
      toast({
        title,
        description,
        variant: "destructive",
      });
    },
  });

  const handleRewrite = () => {
    if (!rewriteInstructions.trim()) {
      toast({
        title: "Instructions Required",
        description: "Please provide specific instructions for how you'd like the story changed.",
        variant: "destructive",
      });
      return;
    }
    rewriteMutation.mutate(rewriteInstructions);
  };

  const formatStoryContent = (content: string) => {
    if (!content) return [];
    
    // Handle markdown formatting and split by paragraphs
    return content
      .split('\n\n') // Split by double newlines (proper paragraph breaks)
      .filter(line => line.trim().length > 0)
      .map(line => line.trim()) // Clean up whitespace
      .map(line => {
        // Remove markdown headers but keep the text
        return line.replace(/^#+\s*/, '').replace(/^\*\*|\*\*$/g, '');
      });
  };

  const getSceneTitle = (index: number) => {
    const sceneTitles = ['Adventure Begins', 'Discovery', 'Challenge', 'Triumph'];
    return sceneTitles[index] || `Scene ${index + 1}`;
  };

  // Enhanced loading state with progress - check async status first, then fallback to order status
  const currentStatus = asyncStatus?.status || order?.status;
  const isGenerating = currentStatus && !['completed', 'failed'].includes(currentStatus);
  const showLoadingScreen = isLoading || isGenerating;
  const hasFailed = currentStatus === 'failed' || (asyncStatus?.error && asyncStatus.status === 'failed');
  
  // Show error state for failed stories
  if (hasFailed) {
    return (
      <>
        <SEOHead 
          title="Story Generation Issue - Bedtime by You"
          description="We encountered an issue generating your story"
        />
        <div className="min-h-screen pt-20 pb-12">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto">
              <Card className="bg-gradient-to-br from-red-900/30 to-orange-900/30 border-red-500/50 backdrop-blur-sm">
                <CardHeader className="text-center">
                  <div className="flex justify-center mb-4">
                    <div className="relative">
                      <AlertCircle className="w-12 h-12 text-red-400" />
                      <X className="w-6 h-6 text-red-600 absolute -top-2 -right-2" />
                    </div>
                  </div>
                  <CardTitle className="text-2xl text-white mb-2">
                    Story Generation Issue
                  </CardTitle>
                  <CardDescription className="text-red-200">
                    We encountered a temporary issue while creating {order?.childName || 'your child'}'s story
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
                    <p className="text-white/90 text-sm leading-relaxed">
                      Don't worry! This sometimes happens when our AI storytellers are experiencing high demand. 
                      Your story order is safe and we can try again.
                    </p>
                    {asyncStatus?.error && (
                      <p className="text-red-300 text-xs mt-2 font-mono">
                        Error details: {asyncStatus.error}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex flex-col gap-3">
                    <Button 
                      onClick={() => {
                        // Trigger a retry by invalidating queries
                        queryClient.invalidateQueries({ queryKey: ['/api/story-orders', orderId] });
                        window.location.reload();
                      }}
                      className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                      data-testid="button-retry-story"
                    >
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Try Again
                    </Button>
                    
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        toast({
                          title: "Support Contact",
                          description: "Please email support@bedtimebyyou.com with your story ID: " + orderId,
                        });
                      }}
                      className="w-full border-white/20 text-white hover:bg-white/10"
                    >
                      <HelpCircle className="w-4 h-4 mr-2" />
                      Contact Support
                    </Button>
                  </div>
                  
                  <div className="text-center text-sm text-white/60">
                    <p>Story ID: <span className="font-mono">{orderId}</span></p>
                    <p className="mt-2 text-xs">Keep this ID if you need to contact support</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </>
    );
  }
  
  if (showLoadingScreen) {
    return (
      <>
        <SEOHead 
          title="Creating Your Story - Bedtime by You"
          description="Your personalized bedtime story is being crafted with love"
        />
        <div className="min-h-screen pt-20 pb-12">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl mx-auto">
              <Card className="bg-gradient-to-br from-purple-900/30 to-pink-900/30 border-purple-500/50 backdrop-blur-sm">
                <CardHeader className="text-center">
                  <div className="flex justify-center mb-4">
                    <div className="relative">
                      <Wand2 className="w-12 h-12 text-purple-400 animate-pulse" />
                      <Sparkles className="w-6 h-6 text-yellow-400 absolute -top-2 -right-2 animate-bounce" />
                    </div>
                  </div>
                  <CardTitle className="text-2xl text-white mb-2">
                    Creating Your Magical Story
                  </CardTitle>
                  <CardDescription className="text-purple-200">
                    Our AI storytellers are crafting a personalized adventure just for {order?.childName || 'your child'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/80">{progressMessage}</span>
                      <span className="text-purple-300">{Math.round(progress)}%</span>
                    </div>
                    <Progress 
                      value={progress} 
                      className="w-full h-3 bg-white/10"
                      data-testid="story-progress"
                    />
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="space-y-2">
                      <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center transition-all duration-500 ${
                        progress > 0 ? 'bg-green-500 text-white' : 'bg-white/20 text-white/50'
                      }`}>
                        <Zap className="w-4 h-4" />
                      </div>
                      <p className="text-xs text-white/70">Story Creation</p>
                    </div>
                    <div className="space-y-2">
                      <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center transition-all duration-500 ${
                        progress > 60 ? 'bg-green-500 text-white' : 'bg-white/20 text-white/50'
                      }`}>
                        <Palette className="w-4 h-4" />
                      </div>
                      <p className="text-xs text-white/70">Illustrations</p>
                    </div>
                    <div className="space-y-2">
                      <div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center transition-all duration-500 ${
                        progress >= 100 ? 'bg-green-500 text-white' : 'bg-white/20 text-white/50'
                      }`}>
                        <BookOpen className="w-4 h-4" />
                      </div>
                      <p className="text-xs text-white/70">Final Polish</p>
                    </div>
                  </div>
                  
                  <div className="text-center text-sm text-white/60">
                    <p>This usually takes 1-2 minutes. Your story will appear automatically when ready!</p>
                    <p className="mt-2 text-xs">✨ Using our new Legendary Story Engine for premium quality</p>
                    {statusInfo?.stage === 'failed' && (
                      <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <p className="text-red-200 text-sm">
                          ⚠️ Generation is taking longer than expected. Please wait a moment longer or refresh the page.
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (error || (!order && !isLoading)) {
    return (
      <>
        <SEOHead 
          title="Story Not Found - Bedtime by You"
          description="The requested story could not be found"
        />
        <div className="min-h-screen pt-20 pb-12">
          <div className="container mx-auto px-4">
            <div className="text-center">
              <p className="text-red-400 mb-4">Story not found</p>
              <Link href="/">
                <Button variant="outline">Return Home</Button>
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (!order) {
    return <div className="min-h-screen pt-20 pb-12"><div className="container mx-auto px-4 text-center">Loading...</div></div>;
  }

  const storyLines = formatStoryContent(order.storyContent || "");
  const storyTitle = storyLines[0]?.replace(/^\*\*|\*\*$/g, '') || `${order.childName}'s Adventure`;
  const storyBody = storyLines.slice(1);

  return (
    <>
      <SEOHead 
        title={`${storyTitle} - Personalized Story | Bedtime by You`}
        description={`A personalized bedtime story for ${order.childName}, featuring their interests in ${order.interests}.`}
        keywords={`personalized story, ${order.childName}, bedtime story, ${order.interests}`}
      />
      
      <div className="min-h-screen pt-20 pb-12" data-testid="story-output">
        <div className="container mx-auto px-4">
          {/* Back Navigation */}
          <div className="mb-6">
            <Link href="/">
              <Button variant="ghost" className="text-white hover:bg-white/10">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>

          <div className="max-w-4xl mx-auto">
            {/* Story Header */}
            <motion.div 
              className="text-center mb-8"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <motion.h1 
                className="text-4xl font-bold mb-4" 
                data-testid="story-title"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.6, ease: "easeOut" }}
              >
                <AnimatedText 
                  text={storyTitle}
                  className="gradient-text"
                  duration={2}
                  delay={0.8}
                  showCursor={false}
                />
              </motion.h1>
              
              <motion.div 
                className="flex flex-wrap justify-center gap-4 mb-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.5, duration: 0.6 }}
              >
                {[
                  { icon: User, text: `${order.childName}, age ${order.age}`, delay: 1.7 },
                  { icon: Star, text: order.interests, delay: 1.9 },
                  ...(order.storyType === "monthly" ? [{ 
                    icon: Calendar, 
                    text: `Day ${order.seriesDay} Adventure`, 
                    delay: 2.1,
                    className: "bg-purple-500/20 border-purple-400 text-purple-300"
                  }] : []),
                  { icon: Clock, text: new Date(order.createdAt).toLocaleDateString(), delay: 2.3 }
                ].map((badge, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: badge.delay, duration: 0.4 }}
                  >
                    <Badge 
                      variant="outline" 
                      className={badge.className || "bg-white/10 border-white/20 text-white"}
                    >
                      <badge.icon className="w-3 h-3 mr-1" />
                      {badge.text}
                    </Badge>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>

            {/* Cover Image - Full Width Hero */}
            {order.illustrationUrl && (
              <InteractiveStoryCard 
                delay={2.8} 
                className="mb-8"
                glowOnHover={true}
                enableParallax={true}
              >
                <div className="p-0 overflow-hidden">
                  <div className="relative h-[42vw] max-h-[420px] rounded-2xl overflow-hidden">
                    <picture>
                      <source media="(min-width: 768px)" srcSet={order.illustrationUrl} />
                      <img
                        src={order.illustrationUrl}
                        alt={`Cover illustration for ${storyTitle}`}
                        style={{ objectFit: "cover", objectPosition: "center center" }}
                        className="w-full h-full"
                        data-testid="hero-cover-illustration"
                      />
                    </picture>
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/30 to-transparent" />
                  </div>
                </div>
              </InteractiveStoryCard>
            )}

            {/* Character Intro Card */}
            {order.characterIntro && (() => {
              try {
                const characterIntro = JSON.parse(order.characterIntro);
                return (
                  <InteractiveStoryCard 
                    delay={3.8} 
                    className="mb-8 bg-gradient-to-r from-purple-500/20 to-blue-500/20 border-white/20" 
                    data-testid="character-intro-card"
                    glowOnHover={true}
                  >
                    <div className="p-6">
                      <RevealText delay={4.2} className="text-white flex items-center gap-2 text-xl font-bold mb-4">
                        <motion.div
                          animate={{ rotate: [0, 10, -10, 0] }}
                          transition={{ duration: 2, repeat: Infinity, repeatType: "loop" }}
                        >
                          <Sparkles className="w-5 h-5" />
                        </motion.div>
                        <AnimatedText 
                          text={`Meet ${characterIntro.name}!`}
                          duration={1.5}
                          delay={4.5}
                          showCursor={false}
                        />
                        <PulsingHeart className="w-5 h-5" />
                      </RevealText>
                      
                      <motion.div 
                        className="text-white/90"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 6, duration: 0.8 }}
                      >
                        <div className="grid gap-3">
                          <RevealText delay={6.2} className="flex items-center gap-2">
                            <User className="w-4 h-4 text-blue-400" />
                            <span><strong>Age:</strong> {characterIntro.age}</span>
                          </RevealText>
                          
                          {characterIntro.traits && characterIntro.traits.length > 0 && (
                            <RevealText delay={6.5} className="flex items-start gap-2">
                              <Star className="w-4 h-4 text-yellow-400 mt-0.5" />
                              <span><strong>Traits:</strong> {characterIntro.traits.join(', ')}</span>
                            </RevealText>
                          )}
                          
                          {characterIntro.signature_outfit && (
                            <RevealText delay={6.8} className="flex items-start gap-2">
                              <Palette className="w-4 h-4 text-pink-400 mt-0.5" />
                              <span><strong>Signature outfit:</strong> {characterIntro.signature_outfit}</span>
                            </RevealText>
                          )}
                          
                          {characterIntro.favorite_items && characterIntro.favorite_items.length > 0 && (
                            <RevealText delay={7.1} className="flex items-start gap-2">
                              <Wand2 className="w-4 h-4 text-purple-400 mt-0.5" />
                              <span><strong>Favorite items:</strong> {characterIntro.favorite_items.join(', ')}</span>
                            </RevealText>
                          )}
                        </div>
                      </motion.div>
                    </div>
                  </InteractiveStoryCard>
                );
              } catch (error) {
                console.error('Failed to parse character intro:', error);
                return null;
              }
            })()}

            <div className="grid gap-8 lg:grid-cols-3">
              {/* Story Content */}
              <div className="lg:col-span-2">
                <InteractiveStoryCard 
                  delay={7.5} 
                  data-testid="story-content"
                  glowOnHover={true}
                  enableParallax={false}
                >
                  <div className="p-6">
                    <RevealText delay={7.8} className="text-white flex items-center gap-2 text-xl font-bold mb-6">
                      <motion.div
                        animate={{ rotateY: [0, 180, 360] }}
                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                      >
                        <BookOpen className="w-5 h-5" />
                      </motion.div>
                      Story Content
                    </RevealText>
                    
                    <div className="prose prose-invert max-w-none">
                      {storyBody.map((paragraph, index) => {
                        // Show page illustration every 2 paragraphs if available
                        const illustrationIndex = Math.floor(index / 2);
                        const showIllustration = index > 0 && index % 2 === 1 && 
                          order?.illustrationPages && order.illustrationPages.length > 0 && order.illustrationPages[illustrationIndex];
                        
                        return (
                          <div key={index}>
                            <RevealText 
                              delay={8.2 + (index * 0.3)}
                              className="text-white/90 leading-relaxed mb-4 text-lg"
                            >
                              {paragraph}
                            </RevealText>
                            
                            {showIllustration && (
                              <motion.div 
                                className="my-6 flex justify-center"
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: 8.5 + (index * 0.3), duration: 0.8 }}
                              >
                                <FloatingImage
                                  src={order?.illustrationPages?.[illustrationIndex] || ''}
                                  alt={`Scene illustration ${illustrationIndex + 1}`}
                                  className="max-w-md w-full"
                                  floatIntensity={8}
                                  data-testid={`inline-illustration-${illustrationIndex}`}
                                />
                              </motion.div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </InteractiveStoryCard>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-4 mt-6">
                  <Button 
                    onClick={() => window.open(`/api/story-orders/${orderId}/download`, '_blank')}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="download-pdf-button"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download PDF
                  </Button>

                  <ShareStoryDialog 
                    orderId={orderId || ""}
                    storyTitle={storyTitle}
                    childName={order.childName}
                  />

                  <Button 
                    onClick={() => window.print()}
                    variant="outline"
                    className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                    data-testid="print-story-button"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Print Story
                  </Button>

                  {!order.audioUrl && (
                    <Button 
                      onClick={() => audioMutation.mutate()}
                      disabled={audioMutation.isPending}
                      className="bg-purple-600 hover:bg-purple-700"
                      data-testid="generate-audio-button"
                    >
                      {audioMutation.isPending ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Volume2 className="w-4 h-4 mr-2" />
                      )}
                      {audioMutation.isPending ? "Generating..." : "Generate Audio"}
                    </Button>
                  )}

                  {revisionStatus && (revisionStatus as any).canRevise && (
                    <Dialog open={rewriteDialogOpen} onOpenChange={setRewriteDialogOpen}>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
                          data-testid="rewrite-story-button"
                        >
                          <Edit3 className="w-4 h-4 mr-2" />
                          Revise Story ({(revisionStatus as any).revisionsRemaining} left)
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                          <DialogTitle>Revise Story</DialogTitle>
                          <DialogDescription>
                            Tell us how you'd like the story changed. You have {(revisionStatus as any).revisionsRemaining} revision{(revisionStatus as any).revisionsRemaining !== 1 ? 's' : ''} remaining.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="rewrite-instructions">Rewrite Instructions</Label>
                            <Textarea
                              id="rewrite-instructions"
                              placeholder="Example: Make it more adventurous, add a dragon character, change the setting to a forest, etc."
                              value={rewriteInstructions}
                              onChange={(e) => setRewriteInstructions(e.target.value)}
                              rows={4}
                              data-testid="rewrite-instructions-input"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button 
                              variant="outline" 
                              onClick={() => setRewriteDialogOpen(false)}
                            >
                              Cancel
                            </Button>
                            <Button 
                              onClick={handleRewrite}
                              disabled={rewriteMutation.isPending}
                              data-testid="confirm-rewrite-button"
                            >
                              {rewriteMutation.isPending ? (
                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                              ) : (
                                <Edit3 className="w-4 h-4 mr-2" />
                              )}
                              Rewrite Story
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}

                  {/* Revision limit indicator for users who can't revise */}
                  {revisionStatus && !(revisionStatus as any).canRevise && (
                    <div className="bg-amber-600/20 border border-amber-600/30 rounded-lg p-3 flex items-center gap-2">
                      <Edit3 className="w-4 h-4 text-amber-400" />
                      <span className="text-amber-200 text-sm">
                        You've used all {(revisionStatus as any).maxRevisions} free revisions for this story.
                      </span>
                    </div>
                  )}

                </div>

                {/* Audio Player */}
                {order.audioUrl && (
                  <div className="mt-8">
                    <AudioPlayer 
                      audioUrl={order.audioUrl}
                      title={`${storyTitle} - Audio Narration`}
                      className="bg-gradient-to-br from-purple-500/20 to-blue-500/20"
                    />
                  </div>
                )}
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Character Info */}
                {order.characterDescription && (
                  <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <Palette className="w-5 h-5" />
                        Character Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-white/90" data-testid="character-description">
                        {order.characterDescription}
                      </p>
                    </CardContent>
                  </Card>
                )}

                {/* Story Gallery - Thumbnail Overview */}
                {order.illustrationPages && order.illustrationPages.length > 0 && (
                  <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                    <CardHeader>
                      <CardTitle className="text-white flex items-center gap-2">
                        <FileImage className="w-5 h-5" />
                        Story Gallery
                      </CardTitle>
                      <CardDescription className="text-white/70">
                        {order.illustrationPages.length} beautiful scenes from your adventure
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-3">
                        {order.illustrationPages.map((imageUrl, index) => (
                          <div key={index} className="relative group">
                            <img 
                              src={imageUrl} 
                              alt={`Scene ${index + 1}: ${getSceneTitle(index)}`}
                              className="w-full aspect-square object-cover rounded-lg cursor-pointer hover:scale-105 transition-transform shadow-lg"
                              onClick={() => setCurrentImageIndex(index)}
                              data-testid={`gallery-illustration-${index}`}
                            />
                            <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-2 rounded-b-lg opacity-0 group-hover:opacity-100 transition-opacity">
                              Scene {index + 1}: {getSceneTitle(index)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Series Info */}
                {order.storyType === "monthly" && (
                  <Card className="bg-purple-500/20 backdrop-blur-sm border-purple-400/30">
                    <CardHeader>
                      <CardTitle className="text-purple-300 flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        Monthly Adventure
                      </CardTitle>
                      <CardDescription className="text-purple-200/80">
                        Part of a 30-day story series
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-purple-200">Current Day:</span>
                          <span className="text-purple-100 font-semibold">{order.seriesDay} / 30</span>
                        </div>
                        
                        <div className="w-full bg-purple-900/30 rounded-full h-2">
                          <div 
                            className="bg-purple-400 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${((order.seriesDay || 1) / 30) * 100}%` }}
                          />
                        </div>
                        
                        <p className="text-xs text-purple-200/80">
                          Each night continues {order.childName}'s magical journey with new adventures and cliffhangers!
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }