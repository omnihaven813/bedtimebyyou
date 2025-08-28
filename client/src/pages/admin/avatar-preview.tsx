import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Upload, RefreshCw, Download, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function AvatarPreview() {
  const [adminToken, setAdminToken] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<any>(null);
  const { toast } = useToast();

  const handleAuth = () => {
    if (!adminToken) {
      toast({
        title: "Error",
        description: "Please enter admin token",
        variant: "destructive"
      });
      return;
    }
    setIsAuthenticated(true);
    localStorage.setItem("adminToken", adminToken);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (forceNewSeed = false) => {
    if (!selectedFile || !imagePreview) {
      toast({
        title: "Error",
        description: "Please select an image first",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);
    const startTime = Date.now();

    try {
      const response = await fetch("/api/convert-to-pixar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": localStorage.getItem("adminToken") || adminToken
        },
        body: JSON.stringify({
          imageData: imagePreview,
          childName: "Test Child",
          userId: "admin-test",
          forceNewSeed,
          includeDebugInfo: true
        })
      });

      if (!response.ok) {
        throw new Error(`Failed: ${response.statusText}`);
      }

      const data = await response.json();
      const latency = ((Date.now() - startTime) / 1000).toFixed(2);
      
      setResults({
        ...data,
        metrics: {
          ...data.metrics,
          latency: `${latency}s`
        }
      });

      toast({
        title: "Success",
        description: "Avatar generated successfully"
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadImage = async () => {
    if (!results?.pixarImageUrl) return;
    
    try {
      const response = await fetch(results.pixarImageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pixar-avatar-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download image",
        variant: "destructive"
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto max-w-md py-16">
        <Card>
          <CardHeader>
            <CardTitle>Admin Authentication Required</CardTitle>
            <CardDescription>Enter admin token to access avatar preview tool</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="token">Admin Token</Label>
              <Input
                id="token"
                type="password"
                value={adminToken}
                onChange={(e) => setAdminToken(e.target.value)}
                placeholder="Enter x-admin-token"
                data-testid="input-admin-token"
              />
            </div>
            <Button onClick={handleAuth} className="w-full" data-testid="button-authenticate">
              Authenticate
            </Button>
            <Link href="/admin">
              <Button variant="outline" className="w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Admin Panel
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-7xl py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Avatar Upload Test</h1>
        <Link href="/admin">
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Admin
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle>Upload Test Photo</CardTitle>
            <CardDescription>Select a photo to test the Pixar conversion pipeline</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="photo">Choose Photo</Label>
              <Input
                id="photo"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                data-testid="input-photo-upload"
              />
            </div>

            {imagePreview && (
              <div>
                <Label>Original Photo</Label>
                <img 
                  src={imagePreview} 
                  alt="Original" 
                  className="w-full rounded-lg border"
                />
              </div>
            )}

            <div className="flex gap-2">
              <Button 
                onClick={() => processImage(false)} 
                disabled={!selectedFile || isProcessing}
                className="flex-1"
                data-testid="button-regenerate-same"
              >
                {isProcessing ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 mr-2" />
                )}
                Generate (Same Seed)
              </Button>
              <Button 
                onClick={() => processImage(true)} 
                disabled={!selectedFile || isProcessing}
                variant="outline"
                className="flex-1"
                data-testid="button-regenerate-new"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate (New Seed)
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Section */}
        <Card>
          <CardHeader>
            <CardTitle>Generation Results</CardTitle>
            <CardDescription>Pixar conversion output and metrics</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {results && (
              <>
                {/* Generated Image */}
                {results.pixarImageUrl && (
                  <div>
                    <Label>Generated Pixar Avatar</Label>
                    <img 
                      src={results.pixarImageUrl} 
                      alt="Pixar Avatar" 
                      className="w-full rounded-lg border"
                    />
                    <Button 
                      onClick={downloadImage}
                      className="mt-2 w-full"
                      variant="outline"
                      data-testid="button-download"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download Image
                    </Button>
                  </div>
                )}

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Latency</Label>
                    <Badge variant="secondary">{results.metrics?.latency || 'N/A'}</Badge>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Image Size</Label>
                    <Badge variant="secondary">1024x1024</Badge>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Quality Score</Label>
                    <Badge variant="secondary">
                      {results.quality?.confidence ? 
                        `${(results.quality.confidence * 100).toFixed(1)}%` : 
                        'N/A'}
                    </Badge>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-sm text-muted-foreground">Retries</Label>
                    <Badge variant="secondary">{results.debugInfo?.retryAttempts || 0}</Badge>
                  </div>
                </div>

                {/* Character Descriptor */}
                <div>
                  <Label>Character Descriptor</Label>
                  <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
                    {JSON.stringify(results.characterDescriptor, null, 2)}
                  </pre>
                </div>

                {/* Character Seed */}
                <div>
                  <Label>Character Seed</Label>
                  <code className="text-xs bg-muted p-2 rounded block break-all">
                    {results.characterSeed}
                  </code>
                </div>

                {/* Debug Prompt */}
                {results.debugInfo?.enhancedPrompt && (
                  <div>
                    <Label>Composed Prompt (First 500 chars)</Label>
                    <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto whitespace-pre-wrap">
                      {results.debugInfo.enhancedPrompt.substring(0, 500)}...
                    </pre>
                  </div>
                )}

                {/* Processing Info */}
                {results.processing && (
                  <div>
                    <Label>Processing Info</Label>
                    <div className="space-y-1">
                      {results.processing.upscaled && (
                        <Badge variant="outline">Upscaled</Badge>
                      )}
                      {results.processing.webpConverted && (
                        <Badge variant="outline">WebP Converted</Badge>
                      )}
                      {results.altText && (
                        <div className="text-xs text-muted-foreground mt-2">
                          Alt text: {results.altText}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}