import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, DollarSign, TrendingUp, TrendingDown, Calendar } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

interface CostReport {
  today: number;
  yesterday: number;
  last7Days: number;
  last30Days: number;
  topUsers: Array<{ userId: string; cost: number }>;
  costBreakdown: Record<string, number>;
  weekly: {
    total: number;
    byOperation: Record<string, number>;
    daily: Array<{ date: string; cost: number }>;
  };
  monthly: {
    total: number;
    byOperation: Record<string, number>;
    daily: Array<{ date: string; cost: number }>;
  };
  estimates: {
    single: number;
    pack: number;
    monthly: number;
  };
}

export default function AdminCosts() {
  const [costReport, setCostReport] = useState<CostReport | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchCostData();
  }, []);

  const fetchCostData = async () => {
    try {
      const adminToken = localStorage.getItem("adminToken") || process.env.ADMIN_TOKEN;
      const response = await fetch("/api/admin/costs", {
        headers: {
          "x-admin-token": adminToken || ""
        }
      });

      if (!response.ok) {
        throw new Error("Failed to fetch cost data");
      }

      const data = await response.json();
      setCostReport(data);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const formatCost = (cost: number) => {
    return `$${cost.toFixed(4)}`;
  };

  const calculateChange = (current: number, previous: number) => {
    if (previous === 0) return { percent: 0, trend: 'neutral' };
    const change = ((current - previous) / previous) * 100;
    return {
      percent: Math.abs(change).toFixed(1),
      trend: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral'
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!costReport) {
    return (
      <div className="container mx-auto max-w-7xl py-8 px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">No cost data available</h2>
          <Link href="/admin">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Admin
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const todayChange = calculateChange(costReport.today, costReport.yesterday);
  const weekChange = calculateChange(costReport.last7Days, costReport.last30Days / 4);

  return (
    <div className="container mx-auto max-w-7xl py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Cost Analytics</h1>
        <Link href="/admin">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Admin
          </Button>
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Today's Costs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCost(costReport.today)}</div>
            <div className="flex items-center gap-2 mt-2">
              {todayChange.trend === 'up' ? (
                <TrendingUp className="w-4 h-4 text-red-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-green-500" />
              )}
              <span className={`text-sm ${todayChange.trend === 'up' ? 'text-red-500' : 'text-green-500'}`}>
                {todayChange.percent}% vs yesterday
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Yesterday
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCost(costReport.yesterday)}</div>
            <Badge variant="secondary" className="mt-2">Complete Day</Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Last 7 Days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCost(costReport.last7Days)}</div>
            <div className="text-sm text-muted-foreground mt-2">
              Avg: {formatCost(costReport.last7Days / 7)}/day
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Last 30 Days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCost(costReport.last30Days)}</div>
            <div className="text-sm text-muted-foreground mt-2">
              Avg: {formatCost(costReport.last30Days / 30)}/day
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Cost Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Cost Breakdown by Operation</CardTitle>
            <CardDescription>Last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(costReport.costBreakdown).map(([operation, cost]) => (
                <div key={operation} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-muted-foreground" />
                    <span className="capitalize">{operation.replace(/_/g, ' ')}</span>
                  </div>
                  <Badge variant="outline">{formatCost(cost)}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Users */}
        <Card>
          <CardHeader>
            <CardTitle>Top Users by Cost</CardTitle>
            <CardDescription>Last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {costReport.topUsers.slice(0, 5).map((user, index) => (
                <div key={user.userId} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">#{index + 1}</span>
                    <span className="text-sm truncate max-w-[200px]">{user.userId}</span>
                  </div>
                  <Badge variant={index === 0 ? "destructive" : "secondary"}>
                    {formatCost(user.cost)}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Story Cost Estimates */}
        <Card>
          <CardHeader>
            <CardTitle>Story Type Cost Estimates</CardTitle>
            <CardDescription>Estimated OpenAI API costs per story type</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium">Single Story</span>
                  <Badge>{formatCost(costReport.estimates.single)}</Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  1 story + 1 HD image
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium">3-Story Pack</span>
                  <Badge>{formatCost(costReport.estimates.pack)}</Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  3 stories + 3 HD images
                </div>
              </div>
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium">Monthly Unlimited</span>
                  <Badge variant="destructive">{formatCost(costReport.estimates.monthly)}</Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  ~30 episodes + 30 HD images
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Daily Trend */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Cost Trend</CardTitle>
            <CardDescription>Last 7 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {costReport.weekly.daily.map((day) => {
                const maxCost = Math.max(...costReport.weekly.daily.map(d => d.cost));
                const barWidth = maxCost > 0 ? (day.cost / maxCost) * 100 : 0;
                return (
                  <div key={day.date} className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-20">
                      {new Date(day.date).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                    <div className="flex-1 bg-muted rounded-full h-4 relative">
                      <div 
                        className="absolute inset-y-0 left-0 bg-primary rounded-full"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium w-16 text-right">
                      {formatCost(day.cost)}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cost Optimization Tips */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Cost Optimization Tips</CardTitle>
          <CardDescription>Recommendations to reduce API costs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold">1</span>
              </div>
              <div>
                <p className="font-medium mb-1">Enable Image Queueing</p>
                <p className="text-sm text-muted-foreground">
                  Set ENABLE_IMAGE_QUEUE=true to batch process images during off-peak hours
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold">2</span>
              </div>
              <div>
                <p className="font-medium mb-1">Adjust Rate Limits</p>
                <p className="text-sm text-muted-foreground">
                  Configure RL_MAX and RL_WINDOW_MS to prevent abuse
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold">3</span>
              </div>
              <div>
                <p className="font-medium mb-1">Use WebP Compression</p>
                <p className="text-sm text-muted-foreground">
                  WebP images reduce storage and bandwidth costs by ~30%
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold">4</span>
              </div>
              <div>
                <p className="font-medium mb-1">Cache Generated Content</p>
                <p className="text-sm text-muted-foreground">
                  Store and reuse character descriptors to avoid duplicate API calls
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}