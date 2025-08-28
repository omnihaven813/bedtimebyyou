import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Users, Gift, TrendingUp, Activity, ArrowLeft, Image, FlaskConical, Eye, DollarSign } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";

interface AdminReferralData {
  success: boolean;
  stats: {
    totalReferrals: number;
    successfulReferrals: number;
    conversionRate: number;
  };
  recentReferrals: Array<{
    id: string;
    refCode: string;
    referrerEmail?: string;
    rewardIssued: boolean;
    createdAt: string;
  }>;
  topReferrers: Array<{
    referrerUserId: string;
    referrerEmail: string;
    referralCount: number;
  }>;
}

interface AdminAnalyticsData {
  success: boolean;
  eventCount: number;
  events: Array<{
    event: string;
    source: string;
    data: any;
    timestamp: string;
  }>;
}

export default function AdminPanel() {
  const { toast } = useToast();
  const [adminToken, setAdminToken] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const { data: referralData, isLoading: referralsLoading, refetch: refetchReferrals } = useQuery<AdminReferralData>({
    queryKey: ['/api/admin/referrals'],
    enabled: isAuthenticated && !!adminToken,
    retry: false,
    queryFn: async () => {
      const response = await fetch(`/api/admin/referrals?token=${adminToken}`);
      if (!response.ok) {
        throw new Error('Failed to fetch referral data');
      }
      return response.json();
    },
  });

  const { data: analyticsData, isLoading: analyticsLoading, refetch: refetchAnalytics } = useQuery<AdminAnalyticsData>({
    queryKey: ['/api/admin/gtm-dump'],
    enabled: isAuthenticated && !!adminToken,
    retry: false,
    queryFn: async () => {
      const response = await fetch(`/api/admin/gtm-dump?token=${adminToken}`);
      if (!response.ok) {
        throw new Error('Failed to fetch analytics data');
      }
      return response.json();
    },
  });

  const handleLogin = () => {
    if (adminToken.trim()) {
      setIsAuthenticated(true);
      toast({
        title: "Admin Access",
        description: "Loading admin dashboard...",
      });
    } else {
      toast({
        title: "Error",
        description: "Please enter admin token",
        variant: "destructive",
      });
    }
  };

  const issueManualReward = async (referralId: string) => {
    try {
      const response = await fetch(`/api/admin/referrals/issue-reward?token=${adminToken}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ referralId }),
      });

      if (response.ok) {
        const result = await response.json();
        toast({
          title: "Reward Issued",
          description: `Promo code: ${result.promoCode}`,
        });
        refetchReferrals();
      } else {
        throw new Error('Failed to issue reward');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to issue manual reward",
        variant: "destructive",
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto max-w-md py-16 px-4">
        <Card>
          <CardHeader>
            <CardTitle>Admin Access</CardTitle>
            <CardDescription>Enter admin token to access dashboard</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              type="password"
              placeholder="Admin token"
              value={adminToken}
              onChange={(e) => setAdminToken(e.target.value)}
              data-testid="input-admin-token"
            />
            <Button 
              onClick={handleLogin} 
              className="w-full"
              data-testid="button-admin-login"
            >
              Access Dashboard
            </Button>
            <div className="text-center">
              <Link href="/">
                <Button variant="outline" size="sm">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-7xl py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <Link href="/">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>
      </div>

      <Tabs defaultValue="referrals" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="referrals">Referral Management</TabsTrigger>
          <TabsTrigger value="analytics">Analytics Debug</TabsTrigger>
          <TabsTrigger value="qa-tools">QA Tools</TabsTrigger>
          <TabsTrigger value="costs">Cost Tracking</TabsTrigger>
        </TabsList>

        <TabsContent value="referrals" className="space-y-6">
          {/* Referral Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6 text-center">
                <Users className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{referralData?.stats?.totalReferrals || 0}</div>
                <div className="text-sm text-muted-foreground">Total Referrals</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <Gift className="w-8 h-8 text-green-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{referralData?.stats?.successfulReferrals || 0}</div>
                <div className="text-sm text-muted-foreground">Successful Referrals</div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-6 text-center">
                <TrendingUp className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{referralData?.stats?.conversionRate || 0}%</div>
                <div className="text-sm text-muted-foreground">Conversion Rate</div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Referrals */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Referrals</CardTitle>
              <CardDescription>Manage referral tracking and rewards</CardDescription>
            </CardHeader>
            <CardContent>
              {referralsLoading ? (
                <div className="text-center py-8">Loading referral data...</div>
              ) : (
                <div className="space-y-3">
                  {referralData?.recentReferrals?.map((referral) => (
                    <div key={referral.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-1">
                        <div className="font-medium">
                          Code: {referral.refCode}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {referral.referrerEmail || 'Unknown referrer'} • {new Date(referral.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant={referral.rewardIssued ? "default" : "secondary"}>
                          {referral.rewardIssued ? "Rewarded" : "Pending"}
                        </Badge>
                        {!referral.rewardIssued && (
                          <Button
                            size="sm"
                            onClick={() => issueManualReward(referral.id)}
                            data-testid={`button-reward-${referral.id}`}
                          >
                            Issue Reward
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Referrers */}
          <Card>
            <CardHeader>
              <CardTitle>Top Referrers</CardTitle>
              <CardDescription>Users with most successful referrals</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {referralData?.topReferrers?.map((referrer, index) => (
                  <div key={referrer.referrerUserId} className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <div className="font-medium">{referrer.referrerEmail}</div>
                        <div className="text-sm text-muted-foreground">{referrer.referralCount} referrals</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          {/* Analytics Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Analytics Events Debug
              </CardTitle>
              <CardDescription>
                Real-time analytics events for debugging GA4 and Meta Pixel integration
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm text-muted-foreground">
                  Total Events: {analyticsData?.eventCount || 0}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetchAnalytics()}
                  data-testid="button-refresh-analytics"
                >
                  Refresh
                </Button>
              </div>
              
              {analyticsLoading ? (
                <div className="text-center py-8">Loading analytics data...</div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {analyticsData?.events?.slice(0, 20).map((event, index) => (
                    <div key={index} className="p-3 bg-muted rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{event.event}</Badge>
                          <span className="text-sm text-muted-foreground">{event.source}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(event.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <pre className="text-xs bg-background p-2 rounded overflow-x-auto">
                        {JSON.stringify(event.data, null, 2)}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qa-tools" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FlaskConical className="w-5 h-5" />
                Avatar Pipeline QA Tools
              </CardTitle>
              <CardDescription>
                Testing tools for the Photo→Pixar character conversion pipeline
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Avatar Preview Tool */}
              <div className="p-4 border rounded-lg hover:bg-muted transition-colors">
                <Link href="/admin/avatar-preview">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Image className="w-10 h-10 text-blue-500" />
                      <div>
                        <h3 className="font-semibold">Avatar Upload Test</h3>
                        <p className="text-sm text-muted-foreground">
                          Test photo upload and Pixar conversion with regeneration controls
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      Open Tool
                    </Button>
                  </div>
                </Link>
              </div>

              {/* A/B Testing Tool */}
              <div className="p-4 border rounded-lg hover:bg-muted transition-colors">
                <Link href="/admin/avatar-ab">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <FlaskConical className="w-10 h-10 text-purple-500" />
                      <div>
                        <h3 className="font-semibold">Style A/B Testing</h3>
                        <p className="text-sm text-muted-foreground">
                          Compare different style prompts and select winning variants
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      Open Tool
                    </Button>
                  </div>
                </Link>
              </div>

              {/* Episode Prompt Preview */}
              <div className="p-4 border rounded-lg hover:bg-muted transition-colors">
                <Link href="/admin/image-prompt">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Eye className="w-10 h-10 text-green-500" />
                      <div>
                        <h3 className="font-semibold">Episode Prompt Preview</h3>
                        <p className="text-sm text-muted-foreground">
                          Preview and test episode image prompts with series context
                        </p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      Open Tool
                    </Button>
                  </div>
                </Link>
              </div>

              {/* Information Card */}
              <Card className="bg-muted/50">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Activity className="w-5 h-5 text-amber-500 mt-1" />
                    <div className="text-sm">
                      <p className="font-medium mb-1">About QA Tools</p>
                      <p className="text-muted-foreground">
                        These tools are designed for internal testing only and require admin authentication. 
                        They do not affect customer flows and provide comprehensive debugging information 
                        for the avatar generation pipeline.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="costs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Cost Analytics Dashboard</CardTitle>
              <CardDescription>Track API usage costs and optimize spending</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/admin/costs">
                <Button className="w-full">
                  <DollarSign className="w-4 h-4 mr-2" />
                  Open Cost Analytics Dashboard
                </Button>
              </Link>
              <div className="mt-4 p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">
                  The cost tracking system monitors:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Real-time API usage costs (GPT-4, DALL-E 3, TTS)</li>
                  <li>• Daily, weekly, and monthly spending trends</li>
                  <li>• Per-user cost breakdown</li>
                  <li>• Cost estimates per story type</li>
                  <li>• Optimization recommendations</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}