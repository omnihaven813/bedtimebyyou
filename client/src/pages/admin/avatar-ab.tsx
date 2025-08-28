import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

export default function AdminAvatarAB() {
  const { toast } = useToast();
  const [adminToken, setAdminToken] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  const [variantA, setVariantA] = useState(`Premium Pixar-Disney 3D animation style. Professional character design with:
- Soft, rounded features with perfect symmetry
- Luminous, expressive eyes with detailed irises
- Warm, inviting smile showing personality
- Volumetric lighting with soft rim lights
- Rich, saturated color palette
- Smooth, polished surfaces with subsurface scattering`);
  
  const [variantB, setVariantB] = useState(`Premium Pixar-Disney 3D animation style. Professional character design with:
- Soft, rounded features with perfect symmetry
- Luminous, expressive eyes with detailed irises
- Warm, inviting smile showing personality
- Volumetric lighting with soft rim lights
- VIBRANT, BOLD color palette with HIGH CONTRAST
- Smooth, polished surfaces with ENHANCED subsurface scattering
- THICKER line weights for definition`);

  const [testImage, setTestImage] = useState<File | null>(null);
  const [results, setResults] = useState<any>(null);
  const [winner, setWinner] = useState<'A' | 'B' | null>(null);

  const authenticate = () => {
    if (adminToken) {
      setIsAuthenticated(true);
      localStorage.setItem('x-admin-token', adminToken);
    } else {
      toast({
        title: "Authentication Failed",
        description: "Please enter a valid admin token",
        variant: "destructive"
      });
    }
  };

  const generateMutation = useMutation({
    mutationFn: async (variant: 'A' | 'B') => {
      if (!testImage) throw new Error('No test image selected');

      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(testImage);
      });
      const imageData = await base64Promise;

      const stylePrompt = variant === 'A' ? variantA : variantB;

      const response = await fetch('/api/admin/generate-with-style', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': localStorage.getItem('x-admin-token') || ''
        },
        body: JSON.stringify({
          imageData,
          stylePrompt,
          variant
        })
      });

      if (!response.ok) throw new Error('Generation failed');
      return response.json();
    }
  });

  const runABTest = async () => {
    if (!testImage) {
      toast({
        title: "No test image",
        description: "Please select an image to test",
        variant: "destructive"
      });
      return;
    }

    try {
      // Generate both variants in parallel
      const [resultA, resultB] = await Promise.all([
        generateMutation.mutateAsync('A'),
        generateMutation.mutateAsync('B')
      ]);

      setResults({
        A: {
          imageUrl: resultA.pixarImageUrl,
          prompt: variantA,
          metrics: resultA.metrics
        },
        B: {
          imageUrl: resultB.pixarImageUrl,
          prompt: variantB,
          metrics: resultB.metrics
        }
      });

      toast({
        title: "A/B Test Complete",
        description: "Both variants generated successfully"
      });
    } catch (error) {
      toast({
        title: "Test Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  };

  const saveWinner = useMutation({
    mutationFn: async () => {
      if (!winner) return;
      
      const winningPrompt = winner === 'A' ? variantA : variantB;
      
      return apiRequest('POST', '/api/admin/save-style-seed', {
        stylePrompt: winningPrompt,
        variant: winner,
        version: new Date().toISOString()
      });
    },
    onSuccess: () => {
      toast({
        title: "Style Saved",
        description: `Variant ${winner} saved as new default style seed`
      });
    },
    onError: (error) => {
      toast({
        title: "Save Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive"
      });
    }
  });

  if (!isAuthenticated) {
    return (
      <div className="container max-w-md mx-auto py-20">
        <Card>
          <CardHeader>
            <CardTitle>Admin Authentication</CardTitle>
            <CardDescription>Enter admin token to access A/B testing tools</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="admin-token">Admin Token</Label>
              <Input
                id="admin-token"
                type="password"
                value={adminToken}
                onChange={(e) => setAdminToken(e.target.value)}
                placeholder="Enter admin token"
                data-testid="input-admin-token"
              />
            </div>
            <Button 
              onClick={authenticate} 
              className="w-full"
              data-testid="button-authenticate"
            >
              Authenticate
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Avatar Style A/B Testing</h1>
        <p className="text-muted-foreground">Compare different style prompts side-by-side</p>
      </div>

      <div className="space-y-6">
        {/* Test Setup */}
        <Card>
          <CardHeader>
            <CardTitle>Test Configuration</CardTitle>
            <CardDescription>Define style variants and select test image</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="test-image">Test Image</Label>
              <Input
                id="test-image"
                type="file"
                accept="image/*"
                onChange={(e) => setTestImage(e.target.files?.[0] || null)}
                data-testid="input-test-image"
              />
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label>Variant A (Control)</Label>
                  <Badge variant="outline">Current Default</Badge>
                </div>
                <Textarea
                  value={variantA}
                  onChange={(e) => setVariantA(e.target.value)}
                  rows={8}
                  placeholder="Enter style prompt for Variant A"
                  className="font-mono text-sm"
                  data-testid="textarea-variant-a"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label>Variant B (Test)</Label>
                  <Badge variant="secondary">Modified</Badge>
                </div>
                <Textarea
                  value={variantB}
                  onChange={(e) => setVariantB(e.target.value)}
                  rows={8}
                  placeholder="Enter style prompt for Variant B"
                  className="font-mono text-sm"
                  data-testid="textarea-variant-b"
                />
              </div>
            </div>

            <Button 
              onClick={runABTest}
              disabled={!testImage || generateMutation.isPending}
              className="w-full"
              data-testid="button-run-test"
            >
              {generateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating Variants...
                </>
              ) : (
                'Run A/B Test'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        {results && (
          <Card>
            <CardHeader>
              <CardTitle>Test Results</CardTitle>
              <CardDescription>Click on the winning variant to save as new default</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid lg:grid-cols-2 gap-6">
                {/* Variant A */}
                <div 
                  className={`relative cursor-pointer rounded-lg border-2 transition-all ${
                    winner === 'A' ? 'border-green-500 ring-2 ring-green-200' : 'border-border hover:border-muted-foreground'
                  }`}
                  onClick={() => setWinner('A')}
                  data-testid="variant-a-result"
                >
                  {winner === 'A' && (
                    <Badge className="absolute top-2 right-2 z-10" variant="default">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Winner
                    </Badge>
                  )}
                  <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-lg">Variant A</h3>
                      <Badge variant="outline">Control</Badge>
                    </div>
                    <img 
                      src={results.A.imageUrl} 
                      alt="Variant A" 
                      className="w-full rounded-md"
                      data-testid="img-variant-a"
                    />
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <p className="text-muted-foreground">Latency</p>
                        <p className="font-medium">{results.A.metrics?.latency || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Quality</p>
                        <p className="font-medium">{results.A.metrics?.quality || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Size</p>
                        <p className="font-medium">{results.A.metrics?.size || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Variant B */}
                <div 
                  className={`relative cursor-pointer rounded-lg border-2 transition-all ${
                    winner === 'B' ? 'border-green-500 ring-2 ring-green-200' : 'border-border hover:border-muted-foreground'
                  }`}
                  onClick={() => setWinner('B')}
                  data-testid="variant-b-result"
                >
                  {winner === 'B' && (
                    <Badge className="absolute top-2 right-2 z-10" variant="default">
                      <CheckCircle2 className="mr-1 h-3 w-3" />
                      Winner
                    </Badge>
                  )}
                  <div className="p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-lg">Variant B</h3>
                      <Badge variant="secondary">Test</Badge>
                    </div>
                    <img 
                      src={results.B.imageUrl} 
                      alt="Variant B" 
                      className="w-full rounded-md"
                      data-testid="img-variant-b"
                    />
                    <div className="grid grid-cols-3 gap-2 text-sm">
                      <div>
                        <p className="text-muted-foreground">Latency</p>
                        <p className="font-medium">{results.B.metrics?.latency || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Quality</p>
                        <p className="font-medium">{results.B.metrics?.quality || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Size</p>
                        <p className="font-medium">{results.B.metrics?.size || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {winner && (
                <div className="mt-6 flex items-center justify-center gap-4">
                  <p className="text-sm text-muted-foreground">
                    Selected Variant {winner} as winner
                  </p>
                  <Button
                    onClick={() => saveWinner.mutate()}
                    disabled={saveWinner.isPending}
                    data-testid="button-save-winner"
                  >
                    {saveWinner.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save as Default Style'
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}