import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CreditCard, Loader2 } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';

export function BillingPortalButton() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const openPortal = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('/api/billing-portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to open billing portal');
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      // Redirect to Stripe billing portal
      if (data.url) {
        window.location.href = data.url;
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to open billing portal',
        variant: 'destructive'
      });
      setIsLoading(false);
    }
  });

  const handleOpenPortal = () => {
    setIsLoading(true);
    openPortal.mutate();
  };

  return (
    <Button 
      onClick={handleOpenPortal}
      disabled={isLoading}
      variant="outline"
      className="flex items-center gap-2"
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Opening portal...
        </>
      ) : (
        <>
          <CreditCard className="h-4 w-4" />
          Manage Subscription
        </>
      )}
    </Button>
  );
}