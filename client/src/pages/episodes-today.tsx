import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  BookOpen, 
  Calendar, 
  Clock, 
  ArrowLeft, 
  Download,
  Play,
  Pause,
  Volume2
} from "lucide-react";

interface EpisodeData {
  day: number;
  episodeId: string;
  available: boolean;
  nextEta?: string;
  title?: string;
  content?: string;
  illustration?: string;
}

interface SeriesStatus {
  hasActiveSeries: boolean;
  currentDay: number;
  totalDays: number;
  nextEpisodeEta: string;
  isActive: boolean;
  seriesId: string;
}

export default function EpisodesToday() {
  const [, setLocation] = useLocation();
  const [isPlaying, setIsPlaying] = useState(false);

  // Get access token from session storage
  const accessToken = sessionStorage.getItem('story_access_token');
  
  // Get today's episode
  const { data: episode, isLoading: episodeLoading, error: episodeError } = useQuery<EpisodeData>({
    queryKey: ['/api/episodes/today'],
    enabled: !!accessToken,
    retry: false,
    queryFn: async () => {
      const response = await fetch('/api/episodes/today', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch episode');
      }
      
      return response.json();
    }
  });

  // Get series status
  const { data: seriesStatus } = useQuery<SeriesStatus>({
    queryKey: ['/api/series/status'],
    enabled: !!accessToken,
    retry: false,
    queryFn: async () => {
      const response = await fetch('/api/series/status', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch series status');
      }
      
      return response.json();
    }
  });

  // Handle audio playback simulation
  const togglePlayback = () => {
    setIsPlaying(!isPlaying);
    // In real app, this would control actual audio playback
    if (!isPlaying) {
      setTimeout(() => setIsPlaying(false), 30000); // Auto-stop after 30 seconds for demo
    }
  };

  // Redirect to account if no access token
  if (!accessToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <BookOpen className="h-12 w-12 text-blue-600 mx-auto mb-4" />
            <CardTitle>Access Required</CardTitle>
            <CardDescription>
              Please sign in to access your daily episodes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={() => setLocation('/account')}
              className="w-full"
              data-testid="button-sign-in"
            >
              Sign In to Account
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (episodeLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-center text-gray-600">Loading today's episode...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (episodeError || !episode) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Calendar className="h-12 w-12 text-yellow-600 mx-auto mb-4" />
            <CardTitle>No Episode Today</CardTitle>
            <CardDescription>
              Your next episode will be available soon. Check back tomorrow!
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {seriesStatus?.nextEpisodeEta && (
              <div className="bg-blue-50 p-4 rounded-lg text-center">
                <Clock className="h-6 w-6 text-blue-600 mx-auto mb-2" />
                <p className="text-sm text-gray-600">
                  Next episode: {seriesStatus.nextEpisodeEta}
                </p>
              </div>
            )}
            <Button 
              onClick={() => setLocation('/account')}
              className="w-full"
              data-testid="button-back-account"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Account
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto space-y-6">
          
          {/* Header */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setLocation('/account')}
                  className="mb-2"
                  data-testid="button-back"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Account
                </Button>
              </div>
              <CardTitle className="text-3xl flex items-center gap-3">
                <BookOpen className="h-8 w-8 text-blue-600" />
                Day {episode.day} Episode
                <Badge className="bg-green-100 text-green-700">
                  Available Now
                </Badge>
              </CardTitle>
              <CardDescription>
                {episode.title || `Today's Adventure - Day ${episode.day}`}
              </CardDescription>
            </CardHeader>
          </Card>

          {/* Series Progress */}
          {seriesStatus && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">30-Day Adventure Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>Progress</span>
                  <span>Day {seriesStatus.currentDay} of {seriesStatus.totalDays}</span>
                </div>
                <Progress 
                  value={(seriesStatus.currentDay / seriesStatus.totalDays) * 100} 
                  className="h-3 mb-4"
                />
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Clock className="h-4 w-4" />
                  Next episode: {seriesStatus.nextEpisodeEta}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Episode Content */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5" />
                Episode Content
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Illustration placeholder */}
              {episode.illustration ? (
                <div className="aspect-video bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center">
                  <img 
                    src={episode.illustration} 
                    alt={`Episode ${episode.day} illustration`}
                    className="max-w-full max-h-full object-contain rounded-lg"
                  />
                </div>
              ) : (
                <div className="aspect-video bg-gradient-to-br from-blue-100 to-purple-100 rounded-lg flex items-center justify-center">
                  <div className="text-center space-y-2">
                    <BookOpen className="h-16 w-16 text-blue-600 mx-auto" />
                    <p className="text-lg font-medium text-gray-700">Episode {episode.day}</p>
                    <p className="text-sm text-gray-600">Generating your personalized illustration...</p>
                  </div>
                </div>
              )}

              {/* Audio Controls */}
              <div className="flex items-center justify-center space-x-4 p-4 bg-gray-50 rounded-lg">
                <Button
                  onClick={togglePlayback}
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700"
                  data-testid="button-play-pause"
                >
                  {isPlaying ? (
                    <Pause className="h-5 w-5 mr-2" />
                  ) : (
                    <Play className="h-5 w-5 mr-2" />
                  )}
                  {isPlaying ? 'Pause' : 'Play'} Episode
                </Button>
                
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Volume2 className="h-4 w-4" />
                  <span>{isPlaying ? 'Playing...' : '~3 minutes'}</span>
                </div>
              </div>

              {/* Story Text Preview */}
              <div className="prose prose-sm max-w-none">
                <div className="bg-white p-6 rounded-lg border shadow-sm">
                  <h3 className="text-lg font-medium mb-3">Today's Story</h3>
                  <div className="text-gray-700 leading-relaxed">
                    {episode.content ? (
                      <p>{episode.content}</p>
                    ) : (
                      <>
                        <p className="mb-4">
                          Welcome to Day {episode.day} of your magical adventure! Today's episode is being 
                          personalized just for you with exciting new challenges and discoveries.
                        </p>
                        <p className="mb-4">
                          This episode continues your journey through the enchanted realm, where courage, 
                          friendship, and kindness guide every step of your adventure.
                        </p>
                        <p className="text-sm text-gray-500 italic">
                          Full story content will be generated and available for playback above.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4">
                <Button 
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    // Generate and download enhanced PDF
                    if (episode.episodeId) {
                      window.open(`/api/story-orders/${episode.episodeId}/download`, '_blank');
                    } else {
                      alert('Episode not yet available for download');
                    }
                  }}
                  data-testid="button-download-pdf"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download PDF
                </Button>
                
                <Button 
                  variant="outline"
                  className="flex-1"
                  onClick={() => setLocation('/account')}
                  data-testid="button-view-all-episodes"
                >
                  View All Episodes
                </Button>
              </div>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}