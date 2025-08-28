import { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, Image, Sparkles, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import PrivacyDisclosure from "@/components/privacy-disclosure";

interface PhotoUploadProps {
  onPhotoProcessed: (pixarImageUrl: string, characterData: {
    characterAnalysis?: string;
    visualDescriptor?: string;
    characterSeed?: string;
    descriptorJson?: any;
  }) => void;
  childName?: string;
  className?: string;
}

export default function PhotoUpload({ onPhotoProcessed, childName, className }: PhotoUploadProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please select an image file (JPG, PNG, etc.)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select an image smaller than 10MB",
        variant: "destructive",
      });
      return;
    }

    // Store the file for later upload
    setUploadedFile(file);

    // Read and display the uploaded image
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setUploadedImage(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const processToPixarStyle = async () => {
    if (!uploadedFile) return;

    setIsProcessing(true);
    try {
      // Create FormData for multipart upload
      const formData = new FormData();
      formData.append('image', uploadedFile);
      formData.append('childName', childName || 'child');
      formData.append('prompt', `Convert this photo into a beautiful Pixar-style animated character illustration. Create a high-quality, vibrant cartoon version that maintains the person's key features but in the distinctive Pixar animation style. The character should be:
          
- Rendered in high-resolution Pixar 3D animation style
- Warm, friendly, and child-appropriate
- Clean and professional quality with no text or watermarks
- Centered in the frame with proper composition
- Bright, colorful, and engaging
- Maintaining recognizable facial features from the original photo
- Age-appropriate for children's bedtime stories

IMPORTANT: Create a clean illustration with NO TEXT, NO WORDS, NO LETTERS, and NO WATERMARKS. Focus only on the character illustration with perfect centering and composition.`);

      const response = await fetch('/api/convert-to-pixar', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to process image');
      }

      const data = await response.json();
      setProcessedImage(data.pixarImageUrl);
      onPhotoProcessed(data.pixarImageUrl, {
        characterAnalysis: data.characterAnalysis,
        visualDescriptor: data.visualDescriptor,
        characterSeed: data.characterSeed,
        descriptorJson: data.descriptorJson
      });
      
      toast({
        title: "Character Created!",
        description: "Photo converted to Pixar character. Now complete the form to generate your story!",
        duration: 5000,
      });
    } catch (error) {
      console.error('Error processing photo:', error);
      toast({
        title: "Processing Failed",
        description: error instanceof Error ? error.message : "Unable to process your photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const resetUpload = () => {
    setUploadedImage(null);
    setUploadedFile(null);
    setProcessedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card className={`bg-gray-800 border-gray-600 ${className}`} data-testid="photo-upload-card">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Image className="h-5 w-5" />
          Upload Photo for Pixar Character
        </CardTitle>
        <p className="text-gray-300 text-sm">
          Upload a photo to create a beautiful Pixar-style character illustration
        </p>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 mt-2">
          <p className="text-blue-300 text-xs flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            <strong>Note:</strong> This only creates your character. You'll still need to complete the form and click "Generate Free Story" to create your story.
          </p>
        </div>
        {/* Privacy Disclosure */}
        <div className="mt-3">
          <PrivacyDisclosure 
            compact={true} 
            showRetentionOption={true}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upload Section */}
        {!uploadedImage && (
          <div className="border-2 border-dashed border-gray-600 rounded-lg p-6 text-center">
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-300 mb-4">
              Upload a clear photo of your child
            </p>
            <Button
              type="button"
              onClick={handleUploadClick}
              className="btn-secondary"
              data-testid="button-upload-photo"
            >
              <Upload className="h-4 w-4 mr-2" />
              Select Photo
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
              data-testid="input-photo-file"
            />
            <div className="mt-4 text-xs text-gray-400">
              <div className="flex items-center justify-center gap-1 mb-1">
                <AlertCircle className="h-3 w-3" />
                Supported: JPG, PNG, WEBP (max 10MB)
              </div>
              <p>For best results, use a clear, well-lit photo</p>
            </div>
          </div>
        )}

        {/* Uploaded Image Preview */}
        {uploadedImage && !processedImage && (
          <div className="space-y-4">
            <div className="text-center">
              <img
                src={uploadedImage}
                alt="Uploaded photo"
                className="max-w-full max-h-64 mx-auto rounded-lg border border-gray-600"
                data-testid="img-uploaded-preview"
              />
            </div>
            <div className="flex gap-2 justify-center">
              <Button
                type="button"
                onClick={processToPixarStyle}
                disabled={isProcessing}
                className="btn-primary"
                data-testid="button-process-pixar"
              >
                {isProcessing ? (
                  <>
                    <Sparkles className="h-4 w-4 mr-2 animate-spin" />
                    Converting to Pixar Style...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Convert to Pixar Style
                  </>
                )}
              </Button>
              <Button
                type="button"
                onClick={resetUpload}
                variant="outline"
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
                data-testid="button-reset-upload"
              >
                Choose Different Photo
              </Button>
            </div>
            {!isProcessing && (
              <p className="text-gray-400 text-xs text-center">
                ⏱️ Processing may take 30-60 seconds for high-quality results
              </p>
            )}
          </div>
        )}

        {/* Processed Pixar Image */}
        {processedImage && (
          <div className="space-y-4">
            <div className="text-center">
              <h4 className="text-white font-medium mb-2">Your Pixar Character</h4>
              <img
                src={processedImage}
                alt="Pixar-style character"
                className="max-w-full max-h-64 mx-auto rounded-lg border border-green-500"
                data-testid="img-pixar-result"
              />
            </div>
            <div className="flex gap-2 justify-center">
              <Button
                onClick={resetUpload}
                variant="outline"
                className="border-gray-600 text-gray-300 hover:bg-gray-700"
                data-testid="button-try-different"
              >
                Try Different Photo
              </Button>
            </div>
            <div className="bg-green-500/10 rounded-lg p-3 border border-green-500/20">
              <p className="text-green-400 text-sm text-center">
                ✨ Perfect! This Pixar-style character will be featured in your child's personalized bedtime story.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}