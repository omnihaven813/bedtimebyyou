import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Copy, Gift, Share2, Users, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface ReferralData {
  refCode: string;
  totalReferrals: number;
  pendingRewards: number;
  issuedRewards: number;
  recentReferrals: Array<{
    id: string;
    createdAt: string;
    rewardIssued: boolean;
    rewardType?: string;
    rewardValue?: string;
  }>;
}

export default function Referrals() {
  const { toast } = useToast();
  const [shareUrl, setShareUrl] = useState("");

  const { data: referralData, isLoading } = useQuery<ReferralData>({
    queryKey: ['/api/user/referrals'],
    retry: false,
  });

  const generateShareUrl = () => {
    if (!referralData?.refCode) return;
    
    const url = `${window.location.origin}?ref=${referralData.refCode}`;
    setShareUrl(url);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Copied!",
        description: "Referral link copied to clipboard",
      });
    });
  };

  const shareNative = () => {
    if (navigator.share && shareUrl) {
      navigator.share({
        title: 'Create magical bedtime stories for your kids!',
        text: 'I found this amazing app that creates personalized bedtime stories. Your kids will love it!',
        url: shareUrl,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto max-w-4xl py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-48 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Share the Magic, Earn Rewards
        </h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Invite friends to create magical bedtime stories and get rewarded when they make their first purchase.
          You'll both get special bonuses!
        </p>
      </div>

      {/* Referral Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="p-6 text-center">
            <Users className="w-8 h-8 text-blue-500 mx-auto mb-2" />
            <div className="text-2xl font-bold">{referralData?.totalReferrals || 0}</div>
            <div className="text-sm text-muted-foreground">Friends Referred</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <Gift className="w-8 h-8 text-green-500 mx-auto mb-2" />
            <div className="text-2xl font-bold">{referralData?.issuedRewards || 0}</div>
            <div className="text-sm text-muted-foreground">Rewards Earned</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6 text-center">
            <Star className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
            <div className="text-2xl font-bold">{referralData?.pendingRewards || 0}</div>
            <div className="text-sm text-muted-foreground">Pending Rewards</div>
          </CardContent>
        </Card>
      </div>

      {/* Share Your Link */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="w-5 h-5" />
            Your Referral Link
          </CardTitle>
          <CardDescription>
            Share this link with friends to start earning rewards
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!shareUrl ? (
            <Button 
              onClick={generateShareUrl}
              data-testid="button-generate-link"
              className="w-full"
            >
              Generate My Referral Link
            </Button>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input 
                  value={shareUrl} 
                  readOnly 
                  className="flex-1"
                  data-testid="input-share-url"
                />
                <Button 
                  variant="outline" 
                  onClick={() => copyToClipboard(shareUrl)}
                  data-testid="button-copy-link"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={shareNative}
                  className="flex-1"
                  data-testid="button-share-native"
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share Link
                </Button>
                
                <Button 
                  variant="outline"
                  onClick={() => copyToClipboard(`Use my code: ${referralData?.refCode}`)}
                  data-testid="button-share-code"
                >
                  Share Code: {referralData?.refCode}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* How It Works */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>How It Works</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <Share2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold mb-2">1. Share Your Link</h3>
              <p className="text-sm text-muted-foreground">
                Send your unique referral link to friends and family
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="font-semibold mb-2">2. They Create Stories</h3>
              <p className="text-sm text-muted-foreground">
                Your friends get 20% off their first purchase
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center mx-auto mb-3">
                <Gift className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <h3 className="font-semibold mb-2">3. You Get Rewards</h3>
              <p className="text-sm text-muted-foreground">
                Receive a free illustration upgrade code
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      {referralData?.recentReferrals && referralData.recentReferrals.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Referrals</CardTitle>
            <CardDescription>Track your referral success</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {referralData.recentReferrals.map((referral) => (
                <div key={referral.id} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <div className="text-sm font-medium">
                      Referral from {new Date(referral.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Badge 
                    variant={referral.rewardIssued ? "default" : "secondary"}
                    data-testid={`badge-referral-${referral.id}`}
                  >
                    {referral.rewardIssued ? "Rewarded" : "Pending"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}