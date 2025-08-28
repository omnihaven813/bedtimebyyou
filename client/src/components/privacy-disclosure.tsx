import React from 'react';
import { Shield, Lock, Trash2, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Link } from 'wouter';

interface PrivacyDisclosureProps {
  onConsent?: (retained: boolean) => void;
  showRetentionOption?: boolean;
  compact?: boolean;
}

export default function PrivacyDisclosure({ 
  onConsent, 
  showRetentionOption = true,
  compact = false 
}: PrivacyDisclosureProps) {
  const [retainForSeries, setRetainForSeries] = React.useState(false);
  const retentionDays = import.meta.env.VITE_RAW_RETENTION_DAYS || 30;

  const handleConsent = () => {
    if (onConsent) {
      onConsent(retainForSeries);
    }
  };

  if (compact) {
    return (
      <Alert className="border-blue-200 bg-blue-50/50">
        <Shield className="h-4 w-4 text-blue-600" />
        <AlertDescription className="text-sm">
          <div className="space-y-2">
            <p>Your photo is used only to create a character illustration and is handled with care:</p>
            <ul className="text-xs space-y-1 ml-2">
              <li>• Processed securely and never shared</li>
              <li>• Automatically deleted after {retentionDays} days</li>
              <li>• You can delete it anytime from your <Link href="/account" className="underline">account</Link></li>
            </ul>
            {showRetentionOption && (
              <div className="flex items-center space-x-2 mt-2">
                <Checkbox 
                  id="retain-series" 
                  checked={retainForSeries}
                  onCheckedChange={(checked) => setRetainForSeries(checked as boolean)}
                />
                <label htmlFor="retain-series" className="text-xs">
                  Keep my photo for consistent character appearance in future stories
                </label>
              </div>
            )}
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Info className="h-4 w-4" />
          Privacy & Data Usage
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            How We Handle Your Photos
          </DialogTitle>
          <DialogDescription>
            Your privacy is our priority. Here's what happens with your uploaded photos:
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Lock className="h-5 w-5 text-green-600 mt-0.5" />
              <div>
                <h4 className="font-medium mb-1">Secure Processing</h4>
                <p className="text-sm text-muted-foreground">
                  Your photo is analyzed locally to extract character features, then used to generate 
                  a Pixar-style illustration. The original photo is never displayed in stories.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <Trash2 className="h-5 w-5 text-orange-600 mt-0.5" />
              <div>
                <h4 className="font-medium mb-1">Automatic Deletion</h4>
                <p className="text-sm text-muted-foreground">
                  Unless you choose otherwise, uploaded photos are automatically deleted after {retentionDays} days. 
                  You can also manually delete them anytime from your account settings.
                </p>
              </div>
            </div>
          </div>

          {showRetentionOption && (
            <div className="border rounded-lg p-3 bg-muted/50">
              <div className="flex items-start space-x-2">
                <Checkbox 
                  id="retain-dialog" 
                  checked={retainForSeries}
                  onCheckedChange={(checked) => setRetainForSeries(checked as boolean)}
                />
                <div className="space-y-1">
                  <label htmlFor="retain-dialog" className="text-sm font-medium cursor-pointer">
                    Keep for Series Continuity
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Optional: Retain character reference for consistent appearance across multiple stories 
                    in a series. You can change this preference anytime.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between items-center pt-2">
            <Link href="/privacy">
              <Button variant="link" size="sm" className="px-0">
                Read Full Privacy Policy
              </Button>
            </Link>
            <Button onClick={handleConsent} className="gap-2">
              <Shield className="h-4 w-4" />
              I Understand
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}