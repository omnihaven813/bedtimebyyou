import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { BookOpen, Users, GraduationCap, Zap, Star, Play, Download, Heart, Eye, Sparkles, Crown, Clock, Award, Wand2, Globe, Brain, Rocket, Music, Palette, Mountain } from "lucide-react";
import SEOHead from "@/components/seo-head";

interface StoryCollection {
  id: string;
  title: string;
  description: string;
  type: 'series' | 'educational' | 'interactive' | 'family' | 'adventure' | 'magical';
  stories: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  ageRange: string;
  theme: string;
  coverImage: string;
  previewStory?: string;
  fullPreview?: string;
  samplePrompts?: string[];
  characterSuggestions?: string[];
  learningObjectives?: string[];
  seriesArc?: string;
  estimatedDuration: string;
  popularity: number;
  isUnlocked: boolean;
  requiresSubscription: boolean;
  price?: number;
}

interface StoryCreationForm {
  collectionId: string;
  childName: string;
  age: number;
  selectedPrompt: string;
  customization: string;
  characterPreferences: string;
  storyLength: 'short' | 'medium' | 'long';
}

export default function StoryCollections() {
  const [selectedCollection, setSelectedCollection] = useState<StoryCollection | null>(null);
  const [showPreview, setShowPreview] = useState<string | null>(null);
  const [showCreateStory, setShowCreateStory] = useState<StoryCollection | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<string>("");
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const createCollectionStoryMutation = useMutation({
    mutationFn: async (data: StoryCreationForm) => {
      const response = await apiRequest("POST", "/api/story-orders/collection", data);
      return response.json();
    },
    onSuccess: (result) => {
      toast({
        title: "Story Generation Started! ✨",
        description: "Your collection story is being created with premium features!",
      });
      setLocation(`/story-output/${result.orderId}`);
      setShowCreateStory(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error Creating Story",
        description: error.message || "Failed to create collection story",
        variant: "destructive",
      });
    }
  });

  const handleCollectionAction = (collection: StoryCollection, action: string) => {
    if (action === 'preview') {
      setShowPreview(collection.id);
    } else if (action === 'unlock') {
      if (collection.requiresSubscription) {
        setLocation('/unlimited-stories');
      } else {
        setLocation('/checkout?collection=' + collection.id);
      }
    } else if (action === 'create') {
      setShowCreateStory(collection);
      setSelectedPrompt(collection.samplePrompts?.[0] || "");
    }
  };

  // Enhanced story collections with detailed previews and prompts
  const { data: collections, isLoading } = useQuery<StoryCollection[]>({
    queryKey: ['/api/story-collections'],
    initialData: [
      {
        id: 'adventure-series',
        title: 'Epic Adventure Explorer Series',
        description: 'Join your child on thrilling adventures across enchanted kingdoms, mystical forests, and hidden treasure islands.',
        type: 'adventure',
        stories: 12,
        difficulty: 'beginner',
        ageRange: '4-8 years',
        theme: 'Courage & Exploration',
        coverImage: '/api/collections/adventure-series/cover',
        estimatedDuration: '8-12 minutes per story',
        popularity: 95,
        isUnlocked: false,
        requiresSubscription: false,
        price: 12,
        previewStory: 'Maya discovers a magical map that leads to the Crystal Caves...',
        fullPreview: 'In the first adventure, Maya finds herself in the Whispering Woods where she meets Finn, a friendly fox who becomes her guide. Together, they must solve three riddles to unlock the secret passage to the Crystal Caves, where a magnificent treasure awaits brave explorers.',
        samplePrompts: [
          'Your child discovers a magical map that leads to hidden treasure in the Crystal Caves',
          'A friendly dragon needs help finding its lost golden egg in the Enchanted Forest',
          'Your child becomes the captain of a sky ship sailing through rainbow clouds',
          'An underwater kingdom needs a brave hero to restore the lost Pearl of Wisdom'
        ],
        characterSuggestions: ['Brave explorer', 'Magical creature companion', 'Wise mentor', 'Fellow adventurer'],
        learningObjectives: ['Problem-solving skills', 'Courage and perseverance', 'Friendship and teamwork', 'Environmental awareness'],
        seriesArc: 'Each adventure builds upon the last, creating an epic journey of personal growth and discovery'
      },
      {
        id: 'math-magic',
        title: 'Math Magic Academy',
        description: 'Transform math into magical adventures where numbers come alive and mathematical concepts become exciting quests.',
        type: 'educational',
        stories: 15,
        difficulty: 'intermediate',
        ageRange: '5-9 years',
        theme: 'Mathematics & Logic',
        coverImage: '/api/collections/math-magic/cover',
        estimatedDuration: '10-15 minutes per story',
        popularity: 88,
        isUnlocked: false,
        requiresSubscription: true,
        previewStory: 'Welcome to the Numberland Kingdom where addition and subtraction spells await...',
        fullPreview: 'In the Math Magic Academy, your child becomes a young wizard learning powerful number spells. Professor Calc, a wise owl, teaches them how addition creates bridges, subtraction opens secret doors, and multiplication makes magic carpets fly faster!',
        samplePrompts: [
          'Your child joins the Number Knights to solve the Great Equation Mystery',
          'A magical calculator has broken - help restore balance to Numberland',
          'Your child discovers they can multiply treats at the Enchanted Bakery',
          'The Shape-Shifting Castle needs a mathematician to unlock its rooms'
        ],
        characterSuggestions: ['Math wizard', 'Number fairy', 'Geometry dragon', 'Calculator companion'],
        learningObjectives: ['Basic arithmetic', 'Pattern recognition', 'Logical thinking', 'Problem-solving confidence'],
        seriesArc: 'Progressive mathematical concepts woven into increasingly complex magical adventures'
      },
      {
        id: 'science-explorers',
        title: 'Amazing Science Explorers',
        description: 'Discover the wonders of the natural world through hands-on experiments, nature adventures, and scientific mysteries.',
        type: 'educational',
        stories: 18,
        difficulty: 'intermediate',
        ageRange: '6-10 years',
        theme: 'Science & Discovery',
        coverImage: '/api/collections/science-explorers/cover',
        estimatedDuration: '12-18 minutes per story',
        popularity: 92,
        isUnlocked: false,
        requiresSubscription: true,
        previewStory: 'Dr. Curious needs help solving the mystery of the disappearing rainbows...',
        fullPreview: 'Join the Science Squad as they explore everything from underwater ecosystems to space adventures. Each story combines real scientific concepts with exciting adventures, teaching kids about physics, biology, chemistry, and earth science through engaging narratives.',
        samplePrompts: [
          'Your child helps marine biologist save a coral reef using underwater science',
          'A time machine takes your child to meet dinosaurs and learn about evolution',
          'Your child becomes a weather detective solving climate mysteries',
          'The Space Station needs a junior scientist to help grow plants in zero gravity'
        ],
        characterSuggestions: ['Young scientist', 'Robot lab assistant', 'Nature guide', 'Space explorer'],
        learningObjectives: ['Scientific method', 'Environmental awareness', 'Critical thinking', 'Natural phenomena'],
        seriesArc: 'Scientific adventures that build understanding from simple observations to complex theories'
      },
      {
        id: 'family-adventures',
        title: 'Heartwarming Family Adventures',
        description: 'Beautiful stories celebrating family bonds, featuring siblings, grandparents, pets, and extended family in meaningful adventures.',
        type: 'family',
        stories: 20,
        difficulty: 'beginner',
        ageRange: '3-8 years',
        theme: 'Family & Love',
        coverImage: '/api/collections/family-adventures/cover',
        estimatedDuration: '6-10 minutes per story',
        popularity: 94,
        isUnlocked: false,
        requiresSubscription: false,
        price: 8,
        previewStory: 'Grandma\'s attic holds magical treasures that bring the whole family together...',
        fullPreview: 'These heartwarming tales celebrate the special bonds between family members. From cooking adventures with grandparents to backyard camping with siblings, each story reinforces the importance of family love, cooperation, and making memories together.',
        samplePrompts: [
          'Your child and their sibling discover a secret garden behind Grandma\'s house',
          'The family pet leads everyone on a treasure hunt through the neighborhood',
          'Your child teaches their baby brother about sharing through a magical toy adventure',
          'A family camping trip becomes an adventure when they help lost forest animals'
        ],
        characterSuggestions: ['Loving sibling', 'Wise grandparent', 'Playful pet', 'Caring parent'],
        learningObjectives: ['Family values', 'Sharing and caring', 'Emotional intelligence', 'Cooperation'],
        seriesArc: 'Stories that strengthen family bonds while teaching important life lessons'
      },
      {
        id: 'interactive-quests',
        title: 'Interactive Story Quests',
        description: 'Branching adventures where your child\'s choices shape the story, teaching decision-making and consequence awareness.',
        type: 'interactive',
        stories: 12,
        difficulty: 'advanced',
        ageRange: '7-12 years',
        theme: 'Choice & Consequence',
        coverImage: '/api/collections/interactive-quests/cover',
        estimatedDuration: '15-25 minutes per story',
        popularity: 87,
        isUnlocked: false,
        requiresSubscription: true,
        previewStory: 'At the crossroads of the Mystic Forest, your child must choose their path...',
        fullPreview: 'These interactive adventures put your child in control of the story\'s direction. Each choice leads to different outcomes, teaching critical thinking, decision-making, and the importance of considering consequences. Multiple endings encourage re-reading and exploration.',
        samplePrompts: [
          'Your child finds a magical compass - which direction will they choose first?',
          'A friendly monster asks for help, but taking a detour might delay the main quest',
          'Your child can either use magic or cleverness to solve the puzzle ahead',
          'Two paths diverge: the sunny meadow or the mysterious cave - what will your child choose?'
        ],
        characterSuggestions: ['Wise guide', 'Mysterious oracle', 'Fellow adventurer', 'Magical creature'],
        learningObjectives: ['Critical thinking', 'Decision making', 'Understanding consequences', 'Problem analysis'],
        seriesArc: 'Interconnected choices that build advanced reasoning skills through narrative exploration'
      },
      {
        id: 'magical-kingdoms',
        title: 'Enchanted Magical Kingdoms',
        description: 'Step into worlds of wonder where magic is real, fairies grant wishes, and every child has special powers waiting to be discovered.',
        type: 'magical',
        stories: 16,
        difficulty: 'beginner',
        ageRange: '4-9 years',
        theme: 'Magic & Wonder',
        coverImage: '/api/collections/magical-kingdoms/cover',
        estimatedDuration: '8-12 minutes per story',
        popularity: 96,
        isUnlocked: false,
        requiresSubscription: true,
        previewStory: 'A shimmering portal opens in your child\'s bedroom, leading to the Realm of Endless Magic...',
        fullPreview: 'Welcome to magical kingdoms where unicorns roam free, castles float in clouds, and every child discovers they have a special magical gift. These enchanting tales spark imagination while teaching kindness, bravery, and the magic of believing in yourself.',
        samplePrompts: [
          'Your child receives an invitation to the Annual Fairy Ball in the Moonlight Palace',
          'A baby dragon has lost its way - your child must help it find its family',
          'Your child discovers they can talk to magical creatures in the Enchanted Garden',
          'The Magic Mirror shows your child they\'re needed to save the Crystal Kingdom'
        ],
        characterSuggestions: ['Fairy godmother', 'Wise wizard', 'Magical pet', 'Unicorn friend'],
        learningObjectives: ['Imagination', 'Self-confidence', 'Kindness', 'Problem solving'],
        seriesArc: 'Magical adventures that grow more wondrous as your child\'s powers develop'
      }
    ]
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'adventure': return <Mountain className="w-5 h-5 text-orange-400" />;
      case 'educational': return <Brain className="w-5 h-5 text-blue-400" />;
      case 'interactive': return <Zap className="w-5 h-5 text-purple-400" />;
      case 'family': return <Heart className="w-5 h-5 text-pink-400" />;
      case 'magical': return <Wand2 className="w-5 h-5 text-yellow-400" />;
      case 'series': return <BookOpen className="w-5 h-5 text-green-400" />;
      default: return <Star className="w-5 h-5 text-white" />;
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'intermediate': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'advanced': return 'bg-red-500/20 text-red-300 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Find the collection to show preview for
  const previewCollection = collections?.find(c => c.id === showPreview);

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-900 via-blue-900 to-indigo-900" data-testid="story-collections-page">
      <SEOHead 
        title="Story Collections & Series - Curated Adventures | Starlight Stories"
        description="Explore premium story collections including educational adventures, family tales, interactive quests, and magical kingdoms. See previews and create personalized stories."
        keywords="story collections, educational stories, interactive adventures, family stories, magical tales"
        canonical="https://starlightstories.com/story-collections"
      />
      
      <section className="py-8 md:py-16">
        <div className="container mx-auto px-4 max-w-7xl">
          {/* Mobile-Optimized Header */}
          <div className="text-center mb-8 md:mb-16">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 px-3 py-2 rounded-full border border-purple-500/30 backdrop-blur-sm mb-4 md:mb-6">
              <BookOpen className="w-3 h-3 md:w-4 md:h-4 text-purple-400" />
              <span className="text-xs md:text-sm text-purple-200 font-medium">Premium Collections</span>
            </div>
            
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-bold mb-4 md:mb-6 text-white px-2" data-testid="collections-title">
              Story <span className="gradient-text">Collections</span>
            </h1>
            <p className="text-white/80 text-base md:text-xl max-w-4xl mx-auto leading-relaxed px-4" data-testid="collections-subtitle">
              Discover carefully crafted story collections featuring educational adventures, heartwarming family tales, 
              interactive quests, and magical kingdoms. Each collection offers rich previews and instant story creation.
            </p>
            
            <div className="flex flex-wrap justify-center gap-2 md:gap-4 mt-6 md:mt-8 px-4">
              <Badge variant="outline" className="border-blue-500/50 text-blue-300 px-2 md:px-4 py-1 md:py-2 text-xs md:text-sm">
                <Globe className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                6+ Collections
              </Badge>
              <Badge variant="outline" className="border-green-500/50 text-green-300 px-2 md:px-4 py-1 md:py-2 text-xs md:text-sm">
                <Award className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                90+ Stories
              </Badge>
              <Badge variant="outline" className="border-purple-500/50 text-purple-300 px-2 md:px-4 py-1 md:py-2 text-xs md:text-sm">
                <Sparkles className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                Premium Quality
              </Badge>
            </div>
          </div>

          {/* Mobile-Optimized Collection Grid */}
          <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
            {collections?.map((collection) => (
              <Card 
                key={collection.id} 
                className="group bg-white/5 backdrop-blur-sm border-white/20 hover:border-purple-400/50 transition-all duration-500 hover:scale-[1.02] hover:shadow-2xl overflow-hidden"
                data-testid={`collection-card-${collection.id}`}
              >
                {/* Popularity & Gradient Header */}
                <div className="h-2 bg-gradient-to-r from-purple-500 to-pink-500 opacity-80 group-hover:opacity-100 transition-opacity" />
                
                <CardHeader className="pb-3 md:pb-4">
                  <div className="flex flex-col sm:flex-row items-start justify-between gap-3 mb-3 md:mb-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      {getTypeIcon(collection.type)}
                      <Badge variant="outline" className="text-xs border-white/30">
                        {collection.type.charAt(0).toUpperCase() + collection.type.slice(1)}
                      </Badge>
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                        <span className="text-xs text-yellow-400 font-semibold">{collection.popularity}%</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1 sm:flex-col sm:items-end sm:gap-1">
                      {collection.requiresSubscription ? (
                        <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-xs">
                          <Crown className="w-3 h-3 mr-1" />
                          <span className="hidden sm:inline">Unlimited</span>
                          <span className="sm:hidden">Sub</span>
                        </Badge>
                      ) : collection.price ? (
                        <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-xs">
                          ${collection.price}
                        </Badge>
                      ) : (
                        <Badge className="bg-green-500/20 text-green-300 border-green-500/30 text-xs">
                          <Star className="w-3 h-3 mr-1" />
                          Free
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <CardTitle className="text-lg sm:text-xl text-white mb-2 md:mb-3 group-hover:text-purple-200 transition-colors line-clamp-2">
                    {collection.title}
                  </CardTitle>
                  <CardDescription className="text-white/70 text-xs sm:text-sm leading-relaxed line-clamp-3 mb-3">
                    {collection.description}
                  </CardDescription>
                  
                  {/* Mobile-Optimized Preview Snippet */}
                  {collection.previewStory && (
                    <div className="mt-2 md:mt-3 p-2 md:p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
                      <p className="text-purple-200 text-xs sm:text-sm italic line-clamp-2">
                        "{collection.previewStory}"
                      </p>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="space-y-3 md:space-y-4">
                  {/* Mobile-Optimized Stats Grid */}
                  <div className="grid grid-cols-2 gap-2 md:gap-3 text-sm">
                    <div className="bg-white/5 rounded-lg p-2 md:p-3 text-center border border-white/10">
                      <div className="font-semibold text-white text-base md:text-lg">{collection.stories}</div>
                      <div className="text-white/60 text-xs">Stories</div>
                    </div>
                    <div className="bg-white/5 rounded-lg p-2 md:p-3 text-center border border-white/10">
                      <div className="font-semibold text-white text-base md:text-lg">{collection.ageRange}</div>
                      <div className="text-white/60 text-xs">Ages</div>
                    </div>
                  </div>

                  {/* Mobile-Optimized Duration & Theme */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-white/70">
                      <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                      <span className="line-clamp-1">{collection.estimatedDuration}</span>
                    </div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <Badge className={getDifficultyColor(collection.difficulty)} size="sm">
                        {collection.difficulty.charAt(0).toUpperCase() + collection.difficulty.slice(1)}
                      </Badge>
                      <div className="text-xs sm:text-sm text-white/70 font-medium line-clamp-1">{collection.theme}</div>
                    </div>
                  </div>

                  {/* Mobile-Optimized Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <Button 
                      size="sm" 
                      onClick={() => handleCollectionAction(collection, 'preview')}
                      variant="outline" 
                      className="flex-1 border-purple-500/50 text-purple-300 hover:bg-purple-500/10 h-9"
                      data-testid={`button-preview-${collection.id}`}
                    >
                      <Eye className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                      <span className="text-xs sm:text-sm">Full Preview</span>
                    </Button>
                    
                    {collection.isUnlocked ? (
                      <Button 
                        size="sm" 
                        onClick={() => handleCollectionAction(collection, 'create')}
                        className="flex-1 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 h-9"
                        data-testid={`button-create-${collection.id}`}
                      >
                        <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                        <span className="text-xs sm:text-sm">Create Story</span>
                      </Button>
                    ) : (
                      <Button 
                        size="sm" 
                        onClick={() => handleCollectionAction(collection, 'unlock')}
                        className="flex-1 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 h-9"
                        data-testid={`button-unlock-${collection.id}`}
                      >
                        {collection.requiresSubscription ? (
                          <>
                            <Crown className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                            <span className="text-xs sm:text-sm">Subscribe</span>
                          </>
                        ) : (
                          <>
                            <Heart className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                            <span className="text-xs sm:text-sm">Buy ${collection.price}</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Coming Soon Section */}
          <div className="mt-20 text-center">
            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 backdrop-blur-sm rounded-2xl p-12 border border-purple-500/20">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 px-4 py-2 rounded-full border border-yellow-500/30 backdrop-blur-sm mb-6">
                <Rocket className="w-4 h-4 text-yellow-400" />
                <span className="text-sm text-yellow-200 font-medium">Coming Soon</span>
              </div>
              
              <h3 className="text-3xl font-bold mb-4 text-white">More Magic Awaits</h3>
              <p className="text-white/80 mb-8 max-w-3xl mx-auto text-lg">
                We're crafting even more incredible features including seasonal holiday collections, 
                multilingual stories, and immersive parent-child reading experiences with voice cloning technology.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
                <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                  <Music className="w-8 h-8 text-red-400 mx-auto mb-2" />
                  <div className="text-white font-semibold text-sm">Holiday Specials</div>
                </div>
                <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                  <Globe className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                  <div className="text-white font-semibold text-sm">Multilingual Stories</div>
                </div>
                <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                  <Palette className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                  <div className="text-white font-semibold text-sm">Voice Cloning</div>
                </div>
                <div className="bg-white/5 p-4 rounded-lg border border-white/10">
                  <Users className="w-8 h-8 text-green-400 mx-auto mb-2" />
                  <div className="text-white font-semibold text-sm">Family Reading</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile-Optimized Preview Dialog */}
      <Dialog open={!!showPreview} onOpenChange={() => setShowPreview(null)}>
        <DialogContent className="max-w-4xl w-[95%] max-h-[85vh] bg-gray-900/95 backdrop-blur-sm border-white/20 overflow-y-auto">
          {previewCollection && (
            <>
              <DialogHeader className="text-left">
                <div className="flex items-center gap-3 mb-2">
                  {getTypeIcon(previewCollection.type)}
                  <DialogTitle className="text-2xl text-white">{previewCollection.title}</DialogTitle>
                </div>
                <DialogDescription className="text-white/70 text-base">
                  {previewCollection.description}
                </DialogDescription>
              </DialogHeader>

              <div className="max-h-[60vh] overflow-y-auto">
                <div className="space-y-4 md:space-y-6 p-1">
                  {/* Full Preview */}
                  <div>
                    <h4 className="text-base md:text-lg font-semibold text-white mb-2 md:mb-3 flex items-center gap-2">
                      <BookOpen className="w-4 h-4 md:w-5 md:h-5" />
                      Story Preview
                    </h4>
                    <div className="p-3 md:p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
                      <p className="text-white/90 leading-relaxed text-sm md:text-base">{previewCollection.fullPreview}</p>
                    </div>
                  </div>

                  {/* Sample Prompts */}
                  <div>
                    <h4 className="text-base md:text-lg font-semibold text-white mb-2 md:mb-3 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 md:w-5 md:h-5" />
                      Adventure Examples
                    </h4>
                    <div className="grid gap-2 md:gap-3">
                      {previewCollection.samplePrompts?.map((prompt, index) => (
                        <div key={index} className="p-2 md:p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                          <p className="text-blue-200 text-xs md:text-sm">"{prompt}"</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Learning Objectives */}
                  {previewCollection.learningObjectives && (
                    <div>
                      <h4 className="text-base md:text-lg font-semibold text-white mb-2 md:mb-3 flex items-center gap-2">
                        <Award className="w-4 h-4 md:w-5 md:h-5" />
                        Learning Benefits
                      </h4>
                      <div className="flex flex-wrap gap-1 md:gap-2">
                        {previewCollection.learningObjectives.map((objective, index) => (
                          <Badge key={index} variant="outline" className="border-green-500/50 text-green-300 text-xs">
                            {objective}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/10">
                <Button 
                  onClick={() => setShowPreview(null)}
                  variant="outline"
                  className="flex-1 border-white/20 hover:bg-white/10"
                  size="sm"
                >
                  Close Preview
                </Button>
                <Button 
                  onClick={() => {
                    setShowPreview(null);
                    handleCollectionAction(previewCollection, previewCollection.isUnlocked ? 'create' : 'unlock');
                  }}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                  size="sm"
                >
                  {previewCollection.isUnlocked ? (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      <span className="text-sm">Create Story</span>
                    </>
                  ) : (
                    <>
                      <Crown className="w-4 h-4 mr-2" />
                      <span className="text-sm">Get Access</span>
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Mobile-Optimized Story Creation Dialog */}
      <Dialog open={!!showCreateStory} onOpenChange={() => setShowCreateStory(null)}>
        <DialogContent className="max-w-2xl w-[95%] max-h-[90vh] bg-gray-900/95 backdrop-blur-sm border-white/20 overflow-y-auto">
          {showCreateStory && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl text-white flex items-center gap-2">
                  <Wand2 className="w-6 h-6" />
                  Create Your {showCreateStory.title} Story
                </DialogTitle>
                <DialogDescription className="text-white/70">
                  Customize your adventure and bring it to life instantly
                </DialogDescription>
              </DialogHeader>

              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.target as HTMLFormElement);
                  const data: StoryCreationForm = {
                    collectionId: showCreateStory.id,
                    childName: formData.get('childName') as string,
                    age: parseInt(formData.get('age') as string),
                    selectedPrompt: selectedPrompt,
                    customization: formData.get('customization') as string,
                    characterPreferences: formData.get('characterPreferences') as string,
                    storyLength: formData.get('storyLength') as 'short' | 'medium' | 'long',
                  };
                  createCollectionStoryMutation.mutate(data);
                }}
                className="space-y-4 p-1"
              >
                {/* Mobile-Optimized Child Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div>
                    <Label htmlFor="childName" className="text-white text-sm">Child's Name</Label>
                    <Input 
                      name="childName" 
                      required 
                      className="bg-white/5 border-white/20 text-white h-10"
                      placeholder="Emma"
                    />
                  </div>
                  <div>
                    <Label htmlFor="age" className="text-white text-sm">Age</Label>
                    <Input 
                      name="age" 
                      type="number" 
                      min="2" 
                      max="12" 
                      required 
                      className="bg-white/5 border-white/20 text-white h-10"
                      placeholder="5"
                    />
                  </div>
                </div>

                {/* Mobile-Optimized Prompt Selection */}
                <div>
                  <Label className="text-white text-sm">Choose Your Adventure</Label>
                  <Select value={selectedPrompt} onValueChange={setSelectedPrompt}>
                    <SelectTrigger className="bg-white/5 border-white/20 text-white h-10 mt-1">
                      <SelectValue placeholder="Select an adventure" />
                    </SelectTrigger>
                    <SelectContent>
                      {showCreateStory.samplePrompts?.map((prompt, index) => (
                        <SelectItem key={index} value={prompt} className="text-xs sm:text-sm">
                          {prompt.length > 50 ? prompt.slice(0, 50) + '...' : prompt}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Mobile-Optimized Story Length */}
                <div>
                  <Label className="text-white text-sm">Story Length</Label>
                  <Select name="storyLength" defaultValue="medium">
                    <SelectTrigger className="bg-white/5 border-white/20 text-white h-10 mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="short">Short (2-3 pages)</SelectItem>
                      <SelectItem value="medium">Medium (4-6 pages)</SelectItem>
                      <SelectItem value="long">Long (8-12 pages)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Mobile-Optimized Customizations */}
                <div>
                  <Label htmlFor="customization" className="text-white text-sm">Special Customizations (Optional)</Label>
                  <Textarea 
                    name="customization"
                    className="bg-white/5 border-white/20 text-white min-h-[60px] sm:min-h-[80px] text-sm mt-1"
                    placeholder="Any special details, favorite colors, pets, or family members to include..."
                  />
                </div>

                {/* Mobile-Optimized Character Preferences */}
                <div>
                  <Label htmlFor="characterPreferences" className="text-white text-sm">Character Preferences (Optional)</Label>
                  <Input 
                    name="characterPreferences"
                    className="bg-white/5 border-white/20 text-white h-10 text-sm mt-1"
                    placeholder="brave, kind, loves animals, has curly hair..."
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-4">
                  <Button 
                    type="button"
                    onClick={() => setShowCreateStory(null)}
                    variant="outline"
                    className="flex-1 border-white/20 hover:bg-white/10 h-10"
                    size="sm"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit"
                    disabled={createCollectionStoryMutation.isPending}
                    className="flex-1 bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 h-10"
                    size="sm"
                  >
                    {createCollectionStoryMutation.isPending ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                        <span className="text-sm">Creating...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
                        <span className="text-sm">Create Story</span>
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}