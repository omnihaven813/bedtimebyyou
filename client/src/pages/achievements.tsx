import AchievementsDashboard from "@/components/achievements-dashboard";
import SEOHead from "@/components/seo-head";

export default function AchievementsPage() {
  // For demo purposes, using a static user ID
  // In a real app, this would come from authentication context
  const userId = "demo-user-123";

  return (
    <>
      <SEOHead 
        title="Reading Achievement Badges - Track Your Progress | Starlight Stories"
        description="Track your child's reading journey with personalized achievement badges. Unlock rewards for reading milestones, creativity, and consistency in bedtime stories."
        keywords="reading badges, achievement system, children reading tracker, bedtime story rewards, reading motivation"
        canonical="https://starlightstories.com/achievements"
      />
      <AchievementsDashboard userId={userId} />
    </>
  );
}