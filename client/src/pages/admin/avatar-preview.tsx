import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Upload, RefreshCw, Download } from 'lucide-react';

export default function AdminAvatarPreview() {
  const { toast } = useToast();
  const [adminToken, setAdminToken] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [metrics, setMetrics] = useState<any>(null);

  const authenticate = () => {
    // Simple token check - in production this would verify against backend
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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image under 10MB",
          variant: "destructive"
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const uploadAndProcess = async (newSeed = false) => {
    if (!selectedFile) {
      toast({
        title: "No file selected",
        description: "Please select an image to process",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    const startTime = Date.now();

    try {
      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(selectedFile);
      });
      const imageData = await base64Promise;

      // Call the convert-to-pixar endpoint
      const response = await fetch('/api/convert-to-pixar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': localStorage.getItem('x-admin-token') || ''
        },
        body: JSON.stringify({
          imageData,
          childName: 'admin-test',
          userId: 'admin',
          forceNewSeed: newSeed,
          includeDebugInfo: true // Request additional debug info
        })
      });

      const endTime = Date.now();
      const latency = ((endTime - startTime) / 1000).toFixed(2);

      if (!response.ok) {
        throw new Error(`Failed to process image: ${response.statusText}`);
      }

      const data = await response.json();
      
      setPreviewData({
        originalImage: imageData,
        pixarImage: data.pixarImageUrl,
        characterDescriptor: data.characterDescriptor,
        characterAnalysis: data.characterAnalysis,
        characterSeed: data.characterSeed,
        enhancedPrompt: data.debugInfo?.enhancedPrompt || 'Not available',
        processing: data.processing
      });

      setMetrics({
        latency: `${latency}s`,
        retryAttempts: data.debugInfo?.retryAttempts || 0,
        seed: data.characterSeed,
        qualityScore: data.quality?.confidence || 'N/A',
        imageSize: data.debugInfo?.imageSize || 'N/A',
        webpSavings: data.processing?.webpConverted ? '~35%' : 'N/A'
      });

      toast({
        title: "Avatar generated successfully",
        description: `Processed in ${latency} seconds`
      });
    } catch (error) {
      console.error('Error processing image:', error);
      toast({
        title: "Processing failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      toast({
        title: "Download failed",
        description: "Could not download the image",
        variant: "destructive"
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container max-w-md mx-auto py-20">
        <Card>
          <CardHeader>
            <CardTitle>Admin Authentication</CardTitle>
            <CardDescription>Enter admin token to access avatar preview tools</CardDescription>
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
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Avatar Pipeline Preview</h1>
        <p className="text-muted-foreground">Admin tool for testing photo-to-Pixar conversion</p>
      </div>

      <div className="grid gap-8">
        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle>Upload Test Photo</CardTitle>
            <CardDescription>Select an image to test the avatar generation pipeline</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="photo-upload">Select Image (Max 10MB)</Label>
              <Input
                id="photo-upload"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                disabled={isLoading}
                data-testid="input-photo-upload"
              />
            </div>
            
            {selectedFile && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Upload className="w-4 h-4" />
                <span>{selectedFile.name}</span>
                <span>({(selectedFile.size / 1024).toFixed(1)} KB)</span>
              </div>
            )}

            <div className="flex gap-3">
              <Button 
                onClick={() => uploadAndProcess(false)}
                disabled={!selectedFile || isLoading}
                data-testid="button-process"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Process Image'
                )}
              </Button>
              
              {previewData && (
                <>
                  <Button 
                    onClick={() => uploadAndProcess(false)}
                    variant="outline"
                    disabled={isLoading}
                    data-testid="button-regenerate-same"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Regenerate (Same Seed)
                  </Button>
                  
                  <Button 
                    onClick={() => uploadAndProcess(true)}
                    variant="outline"
                    disabled={isLoading}
                    data-testid="button-regenerate-new"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Regenerate (New Seed)
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        {previewData && (
          <>
            {/* Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Generation Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Latency</p>
                    <Badge variant="secondary" className="mt-1">
                      {metrics.latency}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Retries</p>
                    <Badge variant="secondary" className="mt-1">
                      {metrics.retryAttempts}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Seed</p>
                    <Badge variant="secondary" className="mt-1 font-mono text-xs">
                      {metrics.seed?.substring(0, 8)}...
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Quality</p>
                    <Badge variant="secondary" className="mt-1">
                      {metrics.qualityScore}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Size</p>
                    <Badge variant="secondary" className="mt-1">
                      {metrics.imageSize}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">WebP Savings</p>
                    <Badge variant="secondary" className="mt-1">
                      {metrics.webpSavings}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Images Comparison */}
            <Card>
              <CardHeader>
                <CardTitle>Image Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-2">Original Photo</h3>
                    <img 
                      src={previewData.originalImage} 
                      alt="Original" 
                      className="w-full rounded-lg border"
                      data-testid="img-original"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold">Generated Pixar Avatar</h3>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadImage(previewData.pixarImage, 'pixar-avatar.png')}
                        data-testid="button-download"
                      >
                        <Download className="mr-2 h-4 w-4" />
                        Download
                      </Button>
                    </div>
                    <img 
                      src={previewData.pixarImage} 
                      alt="Pixar Avatar" 
                      className="w-full rounded-lg border"
                      data-testid="img-pixar"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Character Descriptor */}
            <Card>
              <CardHeader>
                <CardTitle>Character Descriptor</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label>Structured Descriptor</Label>
                    <div className="mt-1 p-3 bg-muted rounded-md font-mono text-sm">
                      {previewData.characterDescriptor}
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div>
                    <Label>Character Analysis</Label>
                    <div className="mt-1 p-3 bg-muted rounded-md text-sm">
                      {previewData.characterAnalysis}
                    </div>
                  </div>

                  <Separator />
                  
                  <div>
                    <Label>Processing Info</Label>
                    <div className="mt-1 p-3 bg-muted rounded-md">
                      <pre className="text-xs overflow-x-auto">
                        {JSON.stringify(previewData.processing, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Composed Prompt */}
            <Card>
              <CardHeader>
                <CardTitle>Composed Prompt</CardTitle>
                <CardDescription>Final prompt sent to DALL-E 3</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={previewData.enhancedPrompt}
                  readOnly
                  rows={8}
                  className="font-mono text-sm"
                  data-testid="textarea-prompt"
                />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}