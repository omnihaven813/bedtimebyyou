import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { 
  BookOpen, 
  Download, 
  Calendar, 
  Clock,
  Star,
  Plus,
  LogIn,
  Mail
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import SEOHead from "@/components/seo-head";

interface StoryOrder {
  id: string;
  childName: string;
  age: number;
  interests: string;
  tone: string;
  storyLength: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  illustrationUrl?: string;
  pdfUrl?: string;
  storyContent?: string;
}

interface LibraryResponse {
  stories: StoryOrder[];
}

export default function Library() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated, signIn, isLoading: authLoading, authEnabled } = useAuth();
  const [email, setEmail] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const { toast } = useToast();

  // Fetch user's stories
  const { data: library, isLoading, error, refetch } = useQuery<LibraryResponse>({
    queryKey: ['/api/library'],
    enabled: isAuthenticated,
  });

  const handleMagicLinkSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    
    setIsSigningIn(true);
    try {
      const result = await signIn(email);
      if (result.error) {
        toast({
          title: "Sign in failed",
          description: result.error,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Magic link sent!",
          description: "Check your email for the sign-in link.",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to send magic link. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  // Show auth required message if not enabled
  if (!authEnabled) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <SEOHead 
          title="My Library - Bedtime by You"
          description="Access your personalized bedtime story collection"
        />
        
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-md mx-auto text-center">
            <Card className="bg-white/10 backdrop-blur-sm border-white/20">
              <CardHeader>
                <CardTitle className="text-white">Library Not Available</CardTitle>
                <CardDescription className="text-gray-300">
                  User authentication is not currently enabled. Stories can be accessed using the links from your confirmation emails.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={() => setLocation("/")} className="w-full">
                  Go Home
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Show loading state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  // Show sign-in form if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
        <SEOHead 
          title="Sign In - My Library | Bedtime by You"
          description="Sign in to access your personalized bedtime story collection"
        />
        
        <div className="container mx-auto px-4 py-16">
          <div className="max-w-md mx-auto">
            <Card className="bg-white/10 backdrop-blur-sm border-white/20">
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="text-white text-2xl">Access Your Library</CardTitle>
                <CardDescription className="text-gray-300">
                  Sign in to view all your personalized bedtime stories
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <form onSubmit={handleMagicLinkSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="email" className="text-sm font-medium text-white">
                      Email Address
                    </label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                      required
                      data-testid="input-email"
                    />
                  </div>
                  <Button 
                    type="submit" 
                    disabled={isSigningIn || !email.trim()}
                    className="w-full bg-purple-600 hover:bg-purple-700"
                    data-testid="button-signin"
                  >
                    {isSigningIn ? (
                      <>
                        <Mail className="w-4 h-4 mr-2 animate-spin" />
                        Sending Magic Link...
                      </>
                    ) : (
                      <>
                        <LogIn className="w-4 h-4 mr-2" />
                        Sign In with Magic Link
                      </>
                    )}
                  </Button>
                </form>
                
                <div className="text-center">
                  <p className="text-sm text-gray-400">
                    We'll send you a secure link to access your stories
                  </p>
                </div>
                
                <Separator className="bg-white/20" />
                
                <Button 
                  variant="outline" 
                  onClick={() => setLocation("/")}
                  className="w-full border-white/20 text-white hover:bg-white/10"
                  data-testid="button-home"
                >
                  Back to Home
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Main library view for authenticated users
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <SEOHead 
        title="My Library - Bedtime by You"
        description="Your personalized bedtime story collection with custom illustrations"
      />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">My Library</h1>
            <p className="text-gray-300">Your personalized bedtime story collection</p>
          </div>
          <div className="flex gap-4">
            <Button 
              onClick={() => setLocation("/create-story-onetime")}
              className="bg-purple-600 hover:bg-purple-700"
              data-testid="button-create-story"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create New Story
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setLocation("/")}
              className="border-white/20 text-white hover:bg-white/10"
              data-testid="button-home"
            >
              Home
            </Button>
          </div>
        </div>

        {/* Stories Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="bg-white/10 backdrop-blur-sm border-white/20 animate-pulse">
                <CardHeader>
                  <div className="h-4 bg-white/20 rounded w-3/4"></div>
                  <div className="h-3 bg-white/10 rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-32 bg-white/10 rounded mb-4"></div>
                  <div className="h-3 bg-white/10 rounded w-full mb-2"></div>
                  <div className="h-3 bg-white/10 rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardContent className="text-center py-8">
              <p className="text-white mb-4">Failed to load your stories</p>
              <Button onClick={() => refetch()} variant="outline" className="border-white/20 text-white">
                Try Again
              </Button>
            </CardContent>
          </Card>
        ) : !library?.stories?.length ? (
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardContent className="text-center py-12">
              <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">No Stories Yet</h3>
              <p className="text-gray-300 mb-6">
                Create your first personalized bedtime story to get started
              </p>
              <Button 
                onClick={() => setLocation("/free-trial")}
                className="bg-purple-600 hover:bg-purple-700"
                data-testid="button-start-trial"
              >
                <Star className="w-4 h-4 mr-2" />
                Start with Free Trial
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {library.stories.map((story) => (
              <Card key={story.id} className="bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/15 transition-colors" data-testid={`card-story-${story.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-white text-lg">{story.childName}'s Adventure</CardTitle>
                      <CardDescription className="text-gray-300">
                        {story.interests} • Age {story.age}
                      </CardDescription>
                    </div>
                    <Badge 
                      variant={story.status === 'completed' ? 'default' : 'secondary'}
                      className={story.status === 'completed' ? 'bg-green-600' : 'bg-yellow-600'}
                    >
                      {story.status === 'completed' ? 'Ready' : 'Generating'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {story.illustrationUrl && (
                    <div className="aspect-video bg-white/5 rounded-lg overflow-hidden">
                      <img 
                        src={story.illustrationUrl} 
                        alt={`Illustration for ${story.childName}'s story`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  
                  <div className="flex items-center gap-4 text-sm text-gray-300">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {new Date(story.createdAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {story.storyLength}
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      onClick={() => setLocation(`/story/${story.id}`)}
                      className="flex-1 bg-purple-600 hover:bg-purple-700"
                      disabled={story.status !== 'completed'}
                      data-testid={`button-view-story-${story.id}`}
                    >
                      <BookOpen className="w-4 h-4 mr-2" />
                      {story.status === 'completed' ? 'View Story' : 'Generating...'}
                    </Button>
                    
                    {story.status === 'completed' && story.pdfUrl && (
                      <Button 
                        variant="outline"
                        onClick={() => window.open(story.pdfUrl, '_blank')}
                        className="border-white/20 text-white hover:bg-white/10"
                        data-testid={`button-download-${story.id}`}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}