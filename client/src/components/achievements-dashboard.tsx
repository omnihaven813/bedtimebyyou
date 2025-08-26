import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import AchievementBadge from "./achievement-badge";
import { 
  BookOpen, 
  Crown, 
  Target, 
  TrendingUp, 
  Calendar,
  Sparkles,
  Award,
  RefreshCw
} from "lucide-react";

interface AchievementsDashboardProps {
  userId: string;
}

export default function AchievementsDashboard({ userId }: AchievementsDashboardProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch user achievement dashboard data
  const { data: dashboardData, isLoading, error } = useQuery({
    queryKey: ['/api/achievements/dashboard', userId],
    enabled: !!userId,
  });

  // Check for new achievements mutation
  const checkAchievementsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/achievements/check/${userId}`);
      return response.json();
    },
    onSuccess: (data) => {
      if (data.newAchievements && data.newAchievements.length > 0) {
        toast({
          title: "Achievement Unlocked!",
          description: `You unlocked ${data.newAchievements.length} new badge${data.newAchievements.length > 1 ? 's' : ''}!`,
        });
        
        // Show individual achievement notifications
        data.newAchievements.forEach((achievement: any, index: number) => {
          setTimeout(() => {
            const badge = dashboardData?.achievements?.find((b: any) => b.id === achievement.badgeId);
            if (badge) {
              toast({
                title: `${badge.icon} ${badge.name}`,
                description: badge.description,
                duration: 3000,
              });
            }
          }, index * 1000);
        });
      }
      
      // Refresh dashboard data
      queryClient.invalidateQueries({ queryKey: ['/api/achievements/dashboard', userId] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: "Failed to check achievements",
        variant: "destructive",
      });
    },
  });

  const categories = [
    { id: "all", label: "All Badges", icon: <Target className="w-4 h-4" /> },
    { id: "reading", label: "Reading", icon: <BookOpen className="w-4 h-4" /> },
    { id: "creativity", label: "Creativity", icon: <Sparkles className="w-4 h-4" /> },
    { id: "milestone", label: "Milestones", icon: <Award className="w-4 h-4" /> },
  ];

  const filteredAchievements = dashboardData?.achievements.filter((achievement: any) => 
    selectedCategory === "all" || achievement.category === selectedCategory
  ) || [];

  if (isLoading) {
    return (
      <div className="min-h-screen pt-20 pb-12" data-testid="achievements-loading">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-white/80">Loading your achievements...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="min-h-screen pt-20 pb-12" data-testid="achievements-error">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <p className="text-red-400">Failed to load achievements data</p>
            <Button 
              variant="outline" 
              onClick={() => window.location.reload()}
              className="mt-4"
            >
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { stats = {}, achievements = [], completedCount = 0, totalBadges = 0 } = dashboardData || {};

  return (
    <div className="min-h-screen pt-20 pb-12" data-testid="achievements-dashboard">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4" data-testid="achievements-title">
            <span className="gradient-text">Achievement Badges</span>
          </h1>
          <p className="text-xl text-white/80 max-w-2xl mx-auto" data-testid="achievements-subtitle">
            Track your reading journey and unlock magical rewards as you explore more personalized stories!
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-400" />
                <CardDescription className="text-white/70">Stories Read</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white" data-testid="stats-stories-read">
                {stats.storiesRead || 0}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-green-400" />
                <CardDescription className="text-white/70">Reading Streak</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white" data-testid="stats-reading-streak">
                {stats.readingStreak || 0} days
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-yellow-400" />
                <CardDescription className="text-white/70">Badges Earned</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white" data-testid="stats-badges-completed">
                {completedCount} / {totalBadges}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/10 backdrop-blur-sm border-white/20">
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-purple-400" />
                <CardDescription className="text-white/70">Progress</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white" data-testid="stats-completion-rate">
                {Math.round((completedCount / totalBadges) * 100)}%
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Check Achievements Button */}
        <div className="text-center mb-6">
          <Button 
            onClick={() => checkAchievementsMutation.mutate()}
            disabled={checkAchievementsMutation.isPending}
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
            data-testid="check-achievements-button"
          >
            {checkAchievementsMutation.isPending ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            Check for New Achievements
          </Button>
        </div>

        <Separator className="mb-8 bg-white/20" />

        {/* Category Filter */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-8 bg-white/10 border-white/20">
            {categories.map((category) => (
              <TabsTrigger 
                key={category.id} 
                value={category.id}
                className="flex items-center gap-2 data-[state=active]:bg-white/20"
                data-testid={`category-tab-${category.id}`}
              >
                {category.icon}
                <span className="hidden sm:inline">{category.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value={selectedCategory} className="mt-0">
            {/* Achievements Grid */}
            {filteredAchievements.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="achievements-grid">
                {filteredAchievements.map((achievement: any) => (
                  <AchievementBadge
                    key={achievement.id}
                    name={achievement.name}
                    description={achievement.description}
                    icon={achievement.icon}
                    category={achievement.category}
                    requirement={achievement.requirement}
                    progress={achievement.progress}
                    progressPercentage={achievement.progressPercentage}
                    isCompleted={achievement.isCompleted}
                    rarity={achievement.rarity}
                    unlockedAt={achievement.unlockedAt}
                  />
                ))}
              </div>
            ) : (
              <Card className="bg-white/10 backdrop-blur-sm border-white/20">
                <CardContent className="text-center py-8">
                  <p className="text-white/70">No achievements found in this category.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}