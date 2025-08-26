import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Users, GraduationCap, Zap, Star, Play, Download, Heart } from "lucide-react";

interface StoryCollection {
  id: string;
  title: string;
  description: string;
  type: 'series' | 'educational' | 'interactive' | 'family';
  stories: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  ageRange: string;
  theme: string;
  coverImage: string;
  previewStory?: string;
  isUnlocked: boolean;
}

export default function StoryCollections() {
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleCollectionAction = (collectionId: string, action: string) => {
    if (action === 'preview') {
      toast({
        title: "Preview Coming Soon",
        description: "Collection previews will be available in the next update!",
      });
    } else if (action === 'unlock') {
      setLocation('/checkout');
    } else if (action === 'read') {
      toast({
        title: "Feature Coming Soon",
        description: "Collection reading experience is being developed!",
      });
    } else if (action === 'download') {
      toast({
        title: "Download Ready",
        description: "Your collection stories are ready for download!",
      });
    }
  };

  // Fetch available story collections
  const { data: collections, isLoading } = useQuery<StoryCollection[]>({
    queryKey: ['/api/story-collections'],
    initialData: [
      {
        id: 'adventure-series',
        title: 'Adventure Explorer Series',
        description: 'Join your child on epic adventures across magical lands, discovering new worlds and making friends.',
        type: 'series',
        stories: 8,
        difficulty: 'beginner',
        ageRange: '4-8 years',
        theme: 'Courage & Exploration',
        coverImage: '/api/collections/adventure-series/cover',
        isUnlocked: true
      },
      {
        id: 'math-magic',
        title: 'Math Magic Academy',
        description: 'Learn numbers, counting, and problem-solving through enchanting mathematical adventures.',
        type: 'educational',
        stories: 12,
        difficulty: 'intermediate',
        ageRange: '5-9 years',
        theme: 'Mathematics',
        coverImage: '/api/collections/math-magic/cover',
        isUnlocked: false
      },
      {
        id: 'science-explorers',
        title: 'Little Science Explorers',
        description: 'Discover the wonders of science through fun experiments and nature adventures.',
        type: 'educational',
        stories: 10,
        difficulty: 'intermediate',
        ageRange: '6-10 years',
        theme: 'Science & Nature',
        coverImage: '/api/collections/science-explorers/cover',
        isUnlocked: false
      },
      {
        id: 'family-adventures',
        title: 'Family Adventure Pack',
        description: 'Stories featuring siblings, pets, and family members working together on fun quests.',
        type: 'family',
        stories: 15,
        difficulty: 'beginner',
        ageRange: '3-8 years',
        theme: 'Family & Friendship',
        coverImage: '/api/collections/family-adventures/cover',
        isUnlocked: false
      },
      {
        id: 'interactive-quests',
        title: 'Choose Your Own Adventure',
        description: 'Interactive stories where your child makes choices that shape the adventure outcome.',
        type: 'interactive',
        stories: 6,
        difficulty: 'advanced',
        ageRange: '7-12 years',
        theme: 'Decision Making',
        coverImage: '/api/collections/interactive-quests/cover',
        isUnlocked: false
      }
    ]
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'series': return <BookOpen className="w-5 h-5" />;
      case 'educational': return <GraduationCap className="w-5 h-5" />;
      case 'interactive': return <Zap className="w-5 h-5" />;
      case 'family': return <Users className="w-5 h-5" />;
      default: return <Star className="w-5 h-5" />;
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

  return (
    <div className="min-h-screen py-8" data-testid="story-collections-page">
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold mb-4" data-testid="collections-title">
              📚 Story Collections & Series
            </h1>
            <p className="text-white/80 text-lg max-w-3xl mx-auto" data-testid="collections-subtitle">
              Discover curated story collections featuring educational themes, family adventures, 
              and interactive experiences designed to grow with your child.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {collections?.map((collection) => (
              <Card 
                key={collection.id} 
                className="bg-white/10 backdrop-blur-sm border-white/20 hover:border-purple-400/50 transition-all duration-300 hover:scale-105 card-glow"
                data-testid={`collection-card-${collection.id}`}
              >
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2 text-purple-400">
                      {getTypeIcon(collection.type)}
                      <Badge variant="outline" className="text-xs">
                        {collection.type.charAt(0).toUpperCase() + collection.type.slice(1)}
                      </Badge>
                    </div>
                    {collection.isUnlocked ? (
                      <Badge className="bg-green-500/20 text-green-300 border-green-500/30">
                        <Star className="w-3 h-3 mr-1" />
                        Unlocked
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-orange-500/50 text-orange-300">
                        Premium
                      </Badge>
                    )}
                  </div>
                  
                  <CardTitle className="text-xl text-white">
                    {collection.title}
                  </CardTitle>
                  <CardDescription className="text-white/70">
                    {collection.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-white/5 rounded-lg p-3 text-center">
                      <div className="font-semibold text-white">{collection.stories}</div>
                      <div className="text-white/60">Stories</div>
                    </div>
                    <div className="bg-white/5 rounded-lg p-3 text-center">
                      <div className="font-semibold text-white">{collection.ageRange}</div>
                      <div className="text-white/60">Ages</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Badge className={getDifficultyColor(collection.difficulty)}>
                      {collection.difficulty.charAt(0).toUpperCase() + collection.difficulty.slice(1)}
                    </Badge>
                    <div className="text-sm text-white/70">{collection.theme}</div>
                  </div>

                  <div className="flex gap-2">
                    {collection.isUnlocked ? (
                      <>
                        <Button 
                          size="sm" 
                          onClick={() => handleCollectionAction(collection.id, 'read')}
                          className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                          data-testid={`button-read-${collection.id}`}
                        >
                          <Play className="w-4 h-4 mr-2" />
                          Start Reading
                        </Button>
                        <Button 
                          size="sm" 
                          onClick={() => handleCollectionAction(collection.id, 'download')}
                          variant="outline" 
                          className="border-white/20 hover:bg-white/10"
                          data-testid={`button-download-${collection.id}`}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button 
                          size="sm" 
                          onClick={() => handleCollectionAction(collection.id, 'preview')}
                          variant="outline" 
                          className="flex-1 border-orange-500/50 text-orange-300 hover:bg-orange-500/10"
                          data-testid={`button-preview-${collection.id}`}
                        >
                          <Play className="w-4 h-4 mr-2" />
                          Preview
                        </Button>
                        <Button 
                          size="sm" 
                          onClick={() => handleCollectionAction(collection.id, 'unlock')}
                          className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700"
                          data-testid={`button-unlock-${collection.id}`}
                        >
                          <Heart className="w-4 h-4 mr-2" />
                          Unlock
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Coming Soon Section */}
          <div className="mt-16 text-center">
            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 backdrop-blur-sm rounded-2xl p-8 border border-purple-500/20">
              <h3 className="text-2xl font-bold mb-4 text-white">🚀 Coming Soon</h3>
              <p className="text-white/80 mb-6 max-w-2xl mx-auto">
                We're working on even more amazing features including seasonal holiday collections, 
                multilingual stories, and parent-child reading sessions with voice cloning technology.
              </p>
              <div className="flex flex-wrap justify-center gap-4 text-sm text-white/70">
                <span className="bg-white/10 px-3 py-1 rounded-full">🎄 Holiday Specials</span>
                <span className="bg-white/10 px-3 py-1 rounded-full">🌍 Multilingual Stories</span>
                <span className="bg-white/10 px-3 py-1 rounded-full">🎤 Voice Cloning</span>
                <span className="bg-white/10 px-3 py-1 rounded-full">👨‍👩‍👧‍👦 Family Reading</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}