import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Palette, Eye, Camera, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import PhotoUpload from "@/components/photo-upload";

interface CharacterCustomization {
  skinTone?: string;
  hairColor?: string;
  hairStyle?: string;
  eyeColor?: string;
  characterImage?: string;
  characterAnalysis?: string;
  visualDescriptor?: string;
  characterSeed?: string;
  descriptorJson?: any;
}

interface CharacterCustomizationProps {
  value?: CharacterCustomization;
  onChange: (customization: CharacterCustomization) => void;
  onCustomizationChange?: (customization: CharacterCustomization) => void;
  initialCustomization?: CharacterCustomization;
  childName?: string;
  className?: string;
}

const SKIN_TONES = [
  { value: "light", label: "Light", preview: "#FDBCB4" },
  { value: "medium-light", label: "Medium Light", preview: "#E1A95F" },
  { value: "medium", label: "Medium", preview: "#C68642" },
  { value: "medium-dark", label: "Medium Dark", preview: "#8D5524" },
  { value: "dark", label: "Dark", preview: "#5C4033" }
];

const HAIR_COLORS = [
  { value: "blonde", label: "Blonde", preview: "#F5DEB3" },
  { value: "brown", label: "Brown", preview: "#8B4513" },
  { value: "black", label: "Black", preview: "#2C2C2C" },
  { value: "red", label: "Red", preview: "#CC4125" },
  { value: "auburn", label: "Auburn", preview: "#A52A2A" },
  { value: "gray", label: "Gray", preview: "#808080" },
  { value: "white", label: "White", preview: "#F5F5F5" }
];

const HAIR_STYLES = [
  { value: "short", label: "Short Hair" },
  { value: "medium", label: "Medium Length" },
  { value: "long", label: "Long Hair" },
  { value: "ponytail", label: "Ponytail" },
  { value: "braids", label: "Braids" },
  { value: "curly", label: "Curly" },
  { value: "straight", label: "Straight" }
];

const EYE_COLORS = [
  { value: "brown", label: "Brown", preview: "#654321" },
  { value: "blue", label: "Blue", preview: "#4169E1" },
  { value: "green", label: "Green", preview: "#228B22" },
  { value: "hazel", label: "Hazel", preview: "#8E7618" },
  { value: "gray", label: "Gray", preview: "#708090" },
  { value: "amber", label: "Amber", preview: "#FFBF00" }
];

export default function CharacterCustomizationComponent({
  value,
  onChange,
  onCustomizationChange,
  initialCustomization = {},
  childName,
  className
}: CharacterCustomizationProps) {
  const [customization, setCustomization] = useState<CharacterCustomization>(
    value || initialCustomization || {}
  );
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const { toast } = useToast();
  const [previewGenerated, setPreviewGenerated] = useState(false);

  // Generate character preview from customization attributes
  const generatePreview = async () => {
    if (isGeneratingPreview) return;
    
    const nameToUse = childName || "Alex"; // Use default name if none provided
    
    setIsGeneratingPreview(true);
    
    toast({
      title: "Generating Preview...",
      description: "Creating your Pixar character preview. This may take 30-60 seconds.",
      variant: "default"
    });
    
    try {
      console.log("Starting character preview generation...");
      const response = await fetch('/api/generate-character-preview', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          childName: nameToUse,
          skinTone: customization.skinTone || 'medium',
          hairColor: customization.hairColor || 'brown',
          hairStyle: customization.hairStyle || 'medium',
          eyeColor: customization.eyeColor || 'brown'
        })
      });

      console.log("Preview response received:", response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to generate character preview');
      }

      const data = await response.json();
      setPreviewImage(data.previewImageUrl);
      setPreviewGenerated(true);
      
      // Update customization with the preview image
      const newCustomization = {
        ...customization,
        characterImage: data.previewImageUrl
      };
      setCustomization(newCustomization);
      onChange(newCustomization);
      
      toast({
        title: "Character Preview Generated!",
        description: "Your custom Pixar character is ready. Complete the form to generate your story!",
        duration: 5000,
      });
      
    } catch (error) {
      console.error('Error generating character preview:', error);
      toast({
        title: "Preview Generation Failed",
        description: "Unable to generate character preview. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingPreview(false);
    }
  };

  useEffect(() => {
    if (onCustomizationChange) {
      onCustomizationChange(customization);
    }
    if (onChange) {
      onChange(customization);
    }
  }, [customization, onCustomizationChange, onChange]);

  const updateCustomization = (field: keyof CharacterCustomization, newValue: string) => {
    const updated = { ...customization, [field]: newValue };
    setCustomization(updated);
    if (onChange) {
      onChange(updated);
    }
    if (onCustomizationChange) {
      onCustomizationChange(updated);
    }
  };

  // Removed duplicate generatePreview function - using the async version above

  const getSelectedOption = (options: any[], value?: string) => {
    return options.find(option => option.value === value);
  };

  const handlePhotoProcessed = (pixarImageUrl: string, characterData: {
    characterAnalysis?: string;
    visualDescriptor?: string;
    characterSeed?: string;
    descriptorJson?: any;
  }) => {
    const updated = { 
      ...customization, 
      characterImage: pixarImageUrl,
      characterAnalysis: characterData.characterAnalysis,
      visualDescriptor: characterData.visualDescriptor,
      characterSeed: characterData.characterSeed,
      descriptorJson: characterData.descriptorJson
    };
    setCustomization(updated);
    if (onChange) {
      onChange(updated);
    }
    if (onCustomizationChange) {
      onCustomizationChange(updated);
    }
    setPreviewGenerated(true);
  };

  return (
    <div className="space-y-6" data-testid="character-customization">
      {/* Character Creation Method Tabs */}
      <Tabs defaultValue="customize" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-gray-800 border-gray-600">
          <TabsTrigger value="customize" className="data-[state=active]:bg-gray-700 text-white">
            <Palette className="h-4 w-4 mr-2" />
            Customize Features
          </TabsTrigger>
          <TabsTrigger value="photo" className="data-[state=active]:bg-gray-700 text-white">
            <Camera className="h-4 w-4 mr-2" />
            Upload Photo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="customize" className="space-y-6 mt-6">
      {/* Appearance Selections */}
      <div className="grid md:grid-cols-4 gap-4">
        {/* Skin Tone */}
        <div className="space-y-2">
          <label className="text-white text-sm font-medium flex items-center gap-2">
            <User className="h-4 w-4" />
            Skin Tone
          </label>
          <Select 
            value={customization.skinTone} 
            onValueChange={(value) => updateCustomization('skinTone', value)}
          >
            <SelectTrigger className="bg-gray-800 border-gray-600 text-white" data-testid="select-skin-tone">
              <SelectValue placeholder="Choose skin tone" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-600">
              {SKIN_TONES.map(tone => (
                <SelectItem key={tone.value} value={tone.value} className="text-white">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded-full border border-gray-400" 
                      style={{ backgroundColor: tone.preview }}
                    />
                    {tone.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Hair Color */}
        <div className="space-y-2">
          <label className="text-white text-sm font-medium flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Hair Color
          </label>
          <Select 
            value={customization.hairColor} 
            onValueChange={(value) => updateCustomization('hairColor', value)}
          >
            <SelectTrigger className="bg-gray-800 border-gray-600 text-white" data-testid="select-hair-color">
              <SelectValue placeholder="Choose hair color" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-600">
              {HAIR_COLORS.map(color => (
                <SelectItem key={color.value} value={color.value} className="text-white">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded-full border border-gray-400" 
                      style={{ backgroundColor: color.preview }}
                    />
                    {color.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Hair Style */}
        <div className="space-y-2">
          <label className="text-white text-sm font-medium flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Hair Style
          </label>
          <Select 
            value={customization.hairStyle} 
            onValueChange={(value) => updateCustomization('hairStyle', value)}
          >
            <SelectTrigger className="bg-gray-800 border-gray-600 text-white" data-testid="select-hair-style">
              <SelectValue placeholder="Choose hair style" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-600">
              {HAIR_STYLES.map((style) => (
                <SelectItem key={style.value} value={style.value} className="text-white">
                  {style.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Eye Color */}
        <div className="space-y-2">
          <label className="text-white text-sm font-medium flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Eye Color
          </label>
          <Select 
            value={customization.eyeColor} 
            onValueChange={(value) => updateCustomization('eyeColor', value)}
          >
            <SelectTrigger className="bg-gray-800 border-gray-600 text-white" data-testid="select-eye-color">
              <SelectValue placeholder="Choose eye color" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-600">
              {EYE_COLORS.map(color => (
                <SelectItem key={color.value} value={color.value} className="text-white">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-4 h-4 rounded-full border border-gray-400" 
                      style={{ backgroundColor: color.preview }}
                    />
                    {color.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Character Preview Card */}
      <Card className="bg-gray-800 border-gray-600" data-testid="character-preview-card">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Character Preview
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Selected Traits Display */}
          <div className="flex flex-wrap gap-2">
            {customization.skinTone && (
              <Badge variant="secondary" className="bg-blue-600 text-white">
                {getSelectedOption(SKIN_TONES, customization.skinTone)?.label} Skin
              </Badge>
            )}
            {customization.hairColor && (
              <Badge variant="secondary" className="bg-green-600 text-white">
                {getSelectedOption(HAIR_COLORS, customization.hairColor)?.label} Hair
              </Badge>
            )}
            {customization.hairStyle && (
              <Badge variant="secondary" className="bg-yellow-600 text-white">
                {getSelectedOption(HAIR_STYLES, customization.hairStyle)?.label}
              </Badge>
            )}
            {customization.eyeColor && (
              <Badge variant="secondary" className="bg-purple-600 text-white">
                {getSelectedOption(EYE_COLORS, customization.eyeColor)?.label} Eyes
              </Badge>
            )}
          </div>

          {/* Preview Generation */}
          <div className="text-center">
            {previewImage ? (
              <div className="space-y-2">
                <div className="w-32 h-32 mx-auto rounded-full border-2 border-purple-500 overflow-hidden">
                  <img 
                    src={previewImage} 
                    alt="Character preview" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-gray-300 text-sm">Character preview generated!</p>
                <Button
                  type="button"
                  onClick={generatePreview}
                  disabled={isGeneratingPreview}
                  className="bg-purple-600 hover:bg-purple-700 text-white text-xs"
                  data-testid="button-regenerate-preview"
                >
                  {isGeneratingPreview ? "Generating..." : "Regenerate Preview"}
                </Button>
                {!isGeneratingPreview && (
                  <p className="text-gray-400 text-xs mt-2">
                    ⏱️ May take 30-60 seconds for quality results
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-32 h-32 mx-auto bg-gray-700 rounded-full border-2 border-dashed border-gray-500 flex items-center justify-center">
                  <User className="h-16 w-16 text-gray-400" />
                </div>
                <Button
                  type="button"
                  onClick={generatePreview}
                  disabled={isGeneratingPreview}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                  data-testid="button-generate-preview"
                  title={!childName ? "Enter child's name to generate preview" : "Generate a Pixar-style character preview"}
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  {isGeneratingPreview ? "Generating..." : "Generate Character Preview"}
                </Button>
                <p className="text-gray-400 text-xs">
                  Select appearance traits and click to generate preview
                </p>
                {!isGeneratingPreview && (
                  <p className="text-gray-400 text-xs mt-1">
                    ⏱️ Preview generation may take 30-60 seconds for high-quality results
                  </p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

        </TabsContent>

        <TabsContent value="photo" className="space-y-6 mt-6">
          <PhotoUpload
            onPhotoProcessed={handlePhotoProcessed}
            childName={childName}
          />

          {/* Show character preview for photo upload too */}
          {customization.characterImage && (
            <Card className="bg-gray-800 border-gray-600" data-testid="photo-character-preview">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <Camera className="h-5 w-5" />
                  Your Pixar Character
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="w-32 h-32 mx-auto bg-gray-700 rounded-full border-2 border-green-500 flex items-center justify-center overflow-hidden">
                    {customization.characterImage ? (
                      <img 
                        src={customization.characterImage} 
                        alt="Character preview" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="h-16 w-16 text-gray-400" />
                    )}
                  </div>
                  <p className="text-green-400 text-sm mt-2">Character ready for story!</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}