import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Play, Pause, Volume2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface VoiceOption {
  id: string;
  name: string;
  description: string;
  features?: string[];
}

interface VoiceSelectionProps {
  selectedVoice: string;
  onVoiceChange: (voiceId: string) => void;
  childName?: string;
  className?: string;
}

const voiceOptions: VoiceOption[] = [
  {
    id: "professional",
    name: "Professional Narrator",
    description: "Clear, warm storytelling voice perfect for bedtime",
    features: ["Consistent pacing", "Soothing tone", "Clear pronunciation"]
  },
  {
    id: "parent",
    name: "Parent Voice",
    description: "Gentle, nurturing voice like a loving parent",
    features: ["Slower pace", "Extra gentle", "Comforting tone"]
  },
  {
    id: "character",
    name: "Character Voices",
    description: "Expressive voices with different characters",
    features: ["Multiple characters", "Voice variations", "Engaging dialogue"]
  }
];

export default function VoiceSelection({ selectedVoice, onVoiceChange, childName = "Alex", className = "" }: VoiceSelectionProps) {
  const [playingPreview, setPlayingPreview] = useState<string | null>(null);
  const [audioElements, setAudioElements] = useState<Record<string, HTMLAudioElement>>({});
  const { toast } = useToast();

  const previewMutation = useMutation({
    mutationFn: async (voiceId: string) => {
      const response = await apiRequest("POST", "/api/voice/preview", {
        voiceId,
        childName
      });
      return response.json();
    },
    onSuccess: (data, voiceId) => {
      playPreview(data.audioUrl, voiceId);
    },
    onError: (error: any) => {
      toast({
        title: "Preview Error",
        description: error.message || "Failed to generate voice preview",
        variant: "destructive",
      });
    },
  });

  const playPreview = (audioUrl: string, voiceId: string) => {
    // Stop any currently playing audio
    Object.values(audioElements).forEach(audio => {
      audio.pause();
      audio.currentTime = 0;
    });
    setPlayingPreview(null);

    // Create or get audio element
    let audio = audioElements[voiceId];
    if (!audio) {
      audio = new Audio(audioUrl);
      setAudioElements(prev => ({ ...prev, [voiceId]: audio }));
    }

    audio.onended = () => setPlayingPreview(null);
    audio.onerror = () => {
      setPlayingPreview(null);
      toast({
        title: "Playback Error",
        description: "Failed to play audio preview",
        variant: "destructive",
      });
    };

    audio.play()
      .then(() => setPlayingPreview(voiceId))
      .catch(error => {
        console.error("Audio play error:", error);
        setPlayingPreview(null);
      });
  };

  const stopPreview = (voiceId: string) => {
    const audio = audioElements[voiceId];
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setPlayingPreview(null);
  };

  const handlePreviewClick = (voiceId: string) => {
    if (playingPreview === voiceId) {
      stopPreview(voiceId);
    } else {
      previewMutation.mutate(voiceId);
    }
  };

  return (
    <div className={`space-y-6 ${className}`} data-testid="voice-selection">
      <div className="text-center">
        <h3 className="text-xl font-bold mb-2">Choose Your Narrator Voice</h3>
        <p className="text-white/70">
          Select the perfect voice to bring {childName}'s story to life
        </p>
      </div>

      <RadioGroup value={selectedVoice} onValueChange={onVoiceChange} className="space-y-4">
        {voiceOptions.map((voice) => (
          <Card 
            key={voice.id} 
            className={`cursor-pointer transition-all hover:bg-white/5 ${
              selectedVoice === voice.id ? 'ring-2 ring-primary bg-primary/10' : 'bg-white/5'
            }`}
            onClick={() => onVoiceChange(voice.id)}
            data-testid={`voice-option-${voice.id}`}
          >
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value={voice.id} id={voice.id} />
                  <Label htmlFor={voice.id} className="cursor-pointer">
                    <CardTitle className="text-lg">{voice.name}</CardTitle>
                  </Label>
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePreviewClick(voice.id);
                  }}
                  disabled={previewMutation.isPending && previewMutation.variables === voice.id}
                  className="gap-2"
                  data-testid={`preview-${voice.id}`}
                >
                  {previewMutation.isPending && previewMutation.variables === voice.id ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : playingPreview === voice.id ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                  {playingPreview === voice.id ? "Stop" : "Preview"}
                </Button>
              </div>
              
              <CardDescription className="ml-7">
                {voice.description}
              </CardDescription>
            </CardHeader>
            
            {voice.features && (
              <CardContent className="pt-0 ml-7">
                <div className="flex flex-wrap gap-2">
                  {voice.features.map((feature, index) => (
                    <span
                      key={index}
                      className="text-xs bg-white/10 text-white/80 px-2 py-1 rounded-full"
                      data-testid={`feature-${voice.id}-${index}`}
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </RadioGroup>

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4 text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Volume2 className="w-5 h-5 text-blue-400" />
          <span className="font-semibold text-blue-400">Audio Feature</span>
        </div>
        <p className="text-sm text-white/80">
          Your story will include character voice variations, making each character unique and engaging for {childName}.
        </p>
      </div>
    </div>
  );
}