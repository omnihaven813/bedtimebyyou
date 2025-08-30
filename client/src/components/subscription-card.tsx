import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Sparkles } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

interface SubscriptionCardProps {
  monthlyPrice?: string;
  features?: string[];
}

export function SubscriptionCard({ 
  monthlyPrice = '$19.99',
  features = [
    'Unlimited personalized stories',
    'New story every night',
    '30-day adventure series',
    'Premium illustrations',
    'Character consistency',
    'Cancel anytime'
  ]
}: SubscriptionCardProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const subscriptionCheckout = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('/api/checkout/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create checkout session');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe checkout
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to start checkout',
        variant: 'destructive'
      });
      setIsLoading(false);
    }
  });

  const handleSubscribe = () => {
    setIsLoading(true);
    subscriptionCheckout.mutate();
  };

  return (
    <Card className="relative overflow-hidden border-2 border-purple-500">
      <Badge className="absolute top-4 right-4 bg-gradient-to-r from-purple-500 to-pink-500">
        Most Popular
      </Badge>
      
      <CardHeader>
        <CardTitle className="text-2xl flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-purple-500" />
          Unlimited Monthly
        </CardTitle>
        <CardDescription>
          Perfect for nightly bedtime stories
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="text-4xl font-bold">
          {monthlyPrice}
          <span className="text-lg font-normal text-muted-foreground">/month</span>
        </div>
        
        <ul className="space-y-2">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start gap-2">
              <Check className="h-5 w-5 text-green-500 mt-0.5" />
              <span className="text-sm">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      
      <CardFooter>
        <Button 
          onClick={handleSubscribe}
          disabled={isLoading}
          className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
          size="lg"
        >
          {isLoading ? 'Starting checkout...' : 'Subscribe Now'}
        </Button>
      </CardFooter>
    </Card>
  );
}