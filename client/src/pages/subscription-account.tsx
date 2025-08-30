import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BillingPortalButton } from '@/components/billing-portal-button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Clock, CreditCard } from 'lucide-react';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';

export default function SubscriptionAccount() {
  // Check if user has access to create stories (subscription check)
  const { data: accessData, isLoading } = useQuery({
    queryKey: ['/create-story'],
    refetchOnWindowFocus: false
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardContent className="py-12 text-center">
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200 rounded w-1/2 mx-auto mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const hasSubscription = accessData?.hasAccess;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Subscription Account</h1>
          <p className="text-muted-foreground mt-2">
            Manage your unlimited story subscription
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Subscription Status
              {hasSubscription ? (
                <Badge className="bg-green-500">
                  <CheckCircle className="h-4 w-4 mr-1" />
                  Active
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <XCircle className="h-4 w-4 mr-1" />
                  No Subscription
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              {hasSubscription 
                ? "Your subscription is active. Create unlimited stories!"
                : "Subscribe to create unlimited personalized stories"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {hasSubscription ? (
              <>
                <div className="flex items-center gap-3 p-4 bg-muted rounded-lg">
                  <CreditCard className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Unlimited Monthly Plan</p>
                    <p className="text-xs text-muted-foreground">
                      Create as many stories as you want
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Link href="/create-story">
                    <Button className="w-full sm:w-auto">
                      Create New Story
                    </Button>
                  </Link>
                  <BillingPortalButton />
                </div>

                <div className="pt-4 border-t">
                  <h3 className="text-sm font-medium mb-2">Subscription Benefits</h3>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>✓ Unlimited personalized stories</li>
                    <li>✓ New story every night</li>
                    <li>✓ 30-day adventure series</li>
                    <li>✓ Premium illustrations</li>
                    <li>✓ Character consistency</li>
                  </ul>
                </div>
              </>
            ) : (
              <>
                <div className="text-center py-8">
                  <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">
                    No Active Subscription
                  </h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    Subscribe to unlock unlimited bedtime stories for your child
                  </p>
                  <Link href="/checkout">
                    <Button size="lg" className="bg-gradient-to-r from-purple-500 to-pink-500">
                      View Subscription Plans
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {!hasSubscription && (
          <Card>
            <CardHeader>
              <CardTitle>Why Subscribe?</CardTitle>
              <CardDescription>
                Perfect for families who want nightly bedtime stories
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex gap-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Save Money</p>
                    <p className="text-xs text-muted-foreground">
                      Unlimited stories for less than the cost of 3 single stories
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Daily Adventures</p>
                    <p className="text-xs text-muted-foreground">
                      New episodes in ongoing story series
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Character Growth</p>
                    <p className="text-xs text-muted-foreground">
                      Your child's character evolves through adventures
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">Cancel Anytime</p>
                    <p className="text-xs text-muted-foreground">
                      No commitment, pause or cancel whenever
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}