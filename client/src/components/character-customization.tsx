import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, Camera, Palette, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { CharacterCustomization } from "@shared/schema";

interface CharacterCustomizationProps {
  value: CharacterCustomization;
  onChange: (value: CharacterCustomization) => void;
  childName: string;
}

export default function CharacterCustomizationComponent({ value, onChange, childName }: CharacterCustomizationProps) {
  const [previewImage, setPreviewImage] = useState<string | null>(value.characterImage || null);
  const [customizationMethod, setCustomizationMethod] = useState<'attributes' | 'image'>('attributes');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please choose an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File Type",
        description: "Please choose a valid image file",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setPreviewImage(base64);
      onChange({ ...value, characterImage: base64 });
    };
    reader.readAsDataURL(file);
  };

  const handleAttributeChange = (attribute: keyof CharacterCustomization, newValue: string) => {
    onChange({ ...value, [attribute]: newValue });
  };

  const resetCustomization = () => {
    setPreviewImage(null);
    onChange({});
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <User className="w-5 h-5" />
          Character Appearance
        </CardTitle>
        <CardDescription className="text-white/70">
          Help us create {childName ? `${childName}'s` : "your child's"} character for the story
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Method Selection */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant={customizationMethod === 'attributes' ? 'default' : 'outline'}
            onClick={() => setCustomizationMethod('attributes')}
            className="flex-1"
            data-testid="method-attributes"
          >
            <Palette className="w-4 h-4 mr-2" />
            Choose Attributes
          </Button>
          <Button
            type="button"
            variant={customizationMethod === 'image' ? 'default' : 'outline'}
            onClick={() => setCustomizationMethod('image')}
            className="flex-1"
            data-testid="method-image"
          >
            <Camera className="w-4 h-4 mr-2" />
            Upload Photo
          </Button>
        </div>

        {customizationMethod === 'image' && (
          <div className="space-y-4">
            <div className="text-center">
              {previewImage ? (
                <div className="space-y-4">
                  <div className="w-32 h-32 mx-auto rounded-full overflow-hidden border-4 border-purple-400">
                    <img
                      src={previewImage}
                      alt="Character preview"
                      className="w-full h-full object-cover"
                      data-testid="character-preview"
                    />
                  </div>
                  <p className="text-white/80 text-sm">
                    We'll create a Pixar-style character based on this photo!
                  </p>
                </div>
              ) : (
                <div className="w-32 h-32 mx-auto rounded-full bg-white/10 flex items-center justify-center border-2 border-dashed border-white/30">
                  <Camera className="w-8 h-8 text-white/50" />
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex-1"
                data-testid="upload-photo-button"
              >
                <Upload className="w-4 h-4 mr-2" />
                {previewImage ? 'Change Photo' : 'Upload Photo'}
              </Button>
              {previewImage && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={resetCustomization}
                  data-testid="reset-character-button"
                >
                  Reset
                </Button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              data-testid="file-input"
            />

            <p className="text-white/60 text-xs text-center">
              Upload a clear photo of your child's face. We'll transform it into a magical character while keeping it safe and age-appropriate.
            </p>
          </div>
        )}

        {customizationMethod === 'attributes' && (
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label className="text-white">Skin Tone</Label>
              <Select
                value={value.skinTone}
                onValueChange={(val) => handleAttributeChange('skinTone', val)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-skin-tone">
                  <SelectValue placeholder="Choose skin tone" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="medium-light">Medium Light</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="medium-dark">Medium Dark</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-white">Hair Color</Label>
              <Select
                value={value.hairColor}
                onValueChange={(val) => handleAttributeChange('hairColor', val)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-hair-color">
                  <SelectValue placeholder="Choose hair color" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="blonde">Blonde</SelectItem>
                  <SelectItem value="brown">Brown</SelectItem>
                  <SelectItem value="black">Black</SelectItem>
                  <SelectItem value="red">Red</SelectItem>
                  <SelectItem value="auburn">Auburn</SelectItem>
                  <SelectItem value="gray">Gray</SelectItem>
                  <SelectItem value="white">White</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-white">Eye Color</Label>
              <Select
                value={value.eyeColor}
                onValueChange={(val) => handleAttributeChange('eyeColor', val)}
              >
                <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-eye-color">
                  <SelectValue placeholder="Choose eye color" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="brown">Brown</SelectItem>
                  <SelectItem value="blue">Blue</SelectItem>
                  <SelectItem value="green">Green</SelectItem>
                  <SelectItem value="hazel">Hazel</SelectItem>
                  <SelectItem value="gray">Gray</SelectItem>
                  <SelectItem value="amber">Amber</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <div className="text-center p-4 bg-purple-500/10 rounded-lg border border-purple-500/20">
          <p className="text-white/90 text-sm">
            ✨ <strong>Premium Illustrations:</strong> Every story now includes beautiful illustrations on every other page, featuring your customized character throughout their magical adventure!
          </p>
        </div>
      </CardContent>
    </Card>
  );
}