import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Crown, Star, Award, Trophy } from "lucide-react";

interface AchievementBadgeProps {
  name: string;
  description: string;
  icon: string;
  category: string;
  requirement: number;
  progress: number;
  progressPercentage: number;
  isCompleted: boolean;
  rarity: string;
  unlockedAt?: Date | null;
}

const getRarityColor = (rarity: string) => {
  switch (rarity) {
    case "legendary":
      return "bg-gradient-to-r from-yellow-400 via-yellow-500 to-orange-500";
    case "epic":
      return "bg-gradient-to-r from-purple-400 via-purple-500 to-purple-600";
    case "rare":
      return "bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600";
    default:
      return "bg-gradient-to-r from-gray-400 via-gray-500 to-gray-600";
  }
};

const getRarityIcon = (rarity: string) => {
  switch (rarity) {
    case "legendary":
      return <Crown className="w-4 h-4 text-yellow-300" />;
    case "epic":
      return <Trophy className="w-4 h-4 text-purple-300" />;
    case "rare":
      return <Award className="w-4 h-4 text-blue-300" />;
    default:
      return <Star className="w-4 h-4 text-gray-300" />;
  }
};

export default function AchievementBadge({
  name,
  description,
  icon,
  category,
  requirement,
  progress,
  progressPercentage,
  isCompleted,
  rarity,
  unlockedAt
}: AchievementBadgeProps) {
  return (
    <Card 
      className={`relative overflow-hidden transition-all duration-300 hover:scale-105 hover:shadow-lg ${
        isCompleted 
          ? "bg-gradient-to-br from-yellow-50/50 to-orange-50/50 border-yellow-200 dark:from-yellow-900/20 dark:to-orange-900/20 dark:border-yellow-800" 
          : "bg-white/5 backdrop-blur-sm border-white/10"
      }`}
      data-testid={`badge-${name.toLowerCase().replace(/\s+/g, '-')}`}
    >
      {/* Rarity border effect */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${getRarityColor(rarity)}`} />
      
      {/* Completion glow effect */}
      {isCompleted && (
        <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/10 to-orange-400/10 animate-pulse" />
      )}

      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`text-2xl p-2 rounded-full ${isCompleted ? 'bg-yellow-100 dark:bg-yellow-900/30' : 'bg-gray-100 dark:bg-gray-800'}`}>
              {icon}
            </div>
            <div>
              <CardTitle className={`text-lg ${isCompleted ? 'text-yellow-700 dark:text-yellow-300' : 'text-white'}`} data-testid={`badge-title-${name.toLowerCase().replace(/\s+/g, '-')}`}>
                {name}
                {isCompleted && <span className="ml-1 text-yellow-500">✓</span>}
              </CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className={`text-xs ${isCompleted ? 'border-yellow-300 text-yellow-600 dark:text-yellow-400' : 'border-white/20 text-white/70'}`}>
                  {category}
                </Badge>
                <div className="flex items-center gap-1">
                  {getRarityIcon(rarity)}
                  <span className="text-xs text-white/60 capitalize">{rarity}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <CardDescription className={`mb-3 ${isCompleted ? 'text-yellow-600 dark:text-yellow-400' : 'text-white/70'}`} data-testid={`badge-description-${name.toLowerCase().replace(/\s+/g, '-')}`}>
          {description}
        </CardDescription>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className={isCompleted ? 'text-yellow-700 dark:text-yellow-300' : 'text-white/80'} data-testid={`badge-progress-${name.toLowerCase().replace(/\s+/g, '-')}`}>
              Progress: {progress} / {requirement}
            </span>
            <span className={`font-semibold ${isCompleted ? 'text-yellow-600 dark:text-yellow-400' : 'text-white/90'}`} data-testid={`badge-percentage-${name.toLowerCase().replace(/\s+/g, '-')}`}>
              {Math.round(progressPercentage)}%
            </span>
          </div>
          
          <Progress 
            value={progressPercentage} 
            className={`h-2 ${isCompleted ? 'bg-yellow-100 dark:bg-yellow-900/30' : 'bg-white/10'}`}
            data-testid={`badge-progress-bar-${name.toLowerCase().replace(/\s+/g, '-')}`}
          />
          
          {isCompleted && unlockedAt && (
            <div className="text-xs text-yellow-600 dark:text-yellow-400 font-medium mt-2" data-testid={`badge-unlocked-date-${name.toLowerCase().replace(/\s+/g, '-')}`}>
              Unlocked {new Date(unlockedAt).toLocaleDateString()}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}