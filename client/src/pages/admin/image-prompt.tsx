import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Info } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';

export default function AdminImagePrompt() {
  const { toast } = useToast();
  const [adminToken, setAdminToken] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  
  const [seriesId, setSeriesId] = useState('');
  const [sceneText, setSceneText] = useState('The child discovers a magical hidden door in the ancient library, golden light spilling through as they peek inside with wonder');
  const [promptData, setPromptData] = useState<any>(null);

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

  const fetchPromptMutation = useMutation({
    mutationFn: async () => {
      if (!seriesId) {
        throw new Error('Please enter a series ID');
      }

      const response = await fetch('/api/admin/episode-prompt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': localStorage.getItem('x-admin-token') || ''
        },
        body: JSON.stringify({
          seriesId,
          sceneText
        })
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || 'Failed to fetch prompt data');
      }

      return response.json();
    },
    onSuccess: (data) => {
      setPromptData(data);
      toast({
        title: "Prompt Generated",
        description: "Episode image prompt composed successfully"
      });
    },
    onError: (error) => {
      toast({
        title: "Fetch Failed",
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
            <CardDescription>Enter admin token to access prompt preview tools</CardDescription>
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
    <div className="container max-w-5xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Episode Image Prompt Inspector</h1>
        <p className="text-muted-foreground">Preview the exact prompt that will be used for episode illustrations</p>
      </div>

      <div className="space-y-6">
        {/* Input Section */}
        <Card>
          <CardHeader>
            <CardTitle>Series & Scene Configuration</CardTitle>
            <CardDescription>Enter series details to preview the episode image generation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="series-id">Series ID</Label>
              <Input
                id="series-id"
                value={seriesId}
                onChange={(e) => setSeriesId(e.target.value)}
                placeholder="e.g., 550e8400-e29b-41d4-a716-446655440000"
                data-testid="input-series-id"
              />
              <p className="text-xs text-muted-foreground">
                Enter the UUID of an existing series with a series bible
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="scene-text">Scene Description</Label>
              <Textarea
                id="scene-text"
                value={sceneText}
                onChange={(e) => setSceneText(e.target.value)}
                rows={3}
                placeholder="Describe the scene to illustrate..."
                data-testid="textarea-scene"
              />
              <p className="text-xs text-muted-foreground">
                This is the story moment that needs to be illustrated
              </p>
            </div>

            <Button 
              onClick={() => fetchPromptMutation.mutate()}
              disabled={fetchPromptMutation.isPending || !seriesId}
              className="w-full"
              data-testid="button-fetch-prompt"
            >
              {fetchPromptMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Fetching Prompt Data...
                </>
              ) : (
                'Generate Episode Prompt'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Results */}
        {promptData && (
          <>
            {/* Character Info */}
            <Card>
              <CardHeader>
                <CardTitle>Character Configuration</CardTitle>
                <CardDescription>Data from series bible and character descriptors</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label>Character Name</Label>
                    <div className="mt-1 p-2 bg-muted rounded-md">
                      {promptData.characterName || 'Not specified'}
                    </div>
                  </div>
                  <div>
                    <Label>Character Seed</Label>
                    <div className="mt-1 p-2 bg-muted rounded-md font-mono text-sm">
                      {promptData.characterSeed || 'Not generated'}
                    </div>
                  </div>
                </div>

                <div>
                  <Label>Character Descriptor</Label>
                  <div className="mt-1 p-3 bg-muted rounded-md">
                    <code className="text-sm">{promptData.characterDescriptor || 'No descriptor found'}</code>
                  </div>
                </div>

                {promptData.characterSheet && (
                  <div>
                    <Label>Series Bible Character Sheet</Label>
                    <div className="mt-1 p-3 bg-muted rounded-md">
                      <pre className="text-xs overflow-x-auto">
                        {JSON.stringify(promptData.characterSheet, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Style Configuration */}
            <Card>
              <CardHeader>
                <CardTitle>Style Configuration</CardTitle>
                <CardDescription>Current style seed and visual guidelines</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Style Seed Version</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant="outline">{promptData.styleSeedVersion || 'Default'}</Badge>
                    <span className="text-xs text-muted-foreground">
                      Last updated: {promptData.styleSeedUpdated || 'N/A'}
                    </span>
                  </div>
                </div>

                <div>
                  <Label>Style Guidelines</Label>
                  <Textarea
                    value={promptData.styleGuidelines || 'Default Pixar style guidelines'}
                    readOnly
                    rows={6}
                    className="font-mono text-sm"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Final Prompt */}
            <Card>
              <CardHeader>
                <CardTitle>Final Episode Image Prompt</CardTitle>
                <CardDescription>This is the exact prompt that will be sent to DALL-E 3</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-md">
                  <Info className="h-4 w-4 mt-1 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    This prompt combines the style seed, character descriptor, and scene context to ensure consistent character appearance across all episodes.
                  </p>
                </div>

                <Textarea
                  value={promptData.finalPrompt}
                  readOnly
                  rows={12}
                  className="font-mono text-sm bg-slate-50 dark:bg-slate-900"
                  data-testid="textarea-final-prompt"
                />

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Orientation</p>
                    <Badge variant="secondary">{promptData.orientation || 'landscape'}</Badge>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Quality</p>
                    <Badge variant="secondary">{promptData.quality || 'hd'}</Badge>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Style</p>
                    <Badge variant="secondary">{promptData.style || 'vivid'}</Badge>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Model</p>
                    <Badge variant="secondary">{promptData.model || 'dall-e-3'}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Debug Info */}
            {promptData.debug && (
              <Card>
                <CardHeader>
                  <CardTitle>Debug Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="text-xs overflow-x-auto p-3 bg-muted rounded-md">
                    {JSON.stringify(promptData.debug, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}