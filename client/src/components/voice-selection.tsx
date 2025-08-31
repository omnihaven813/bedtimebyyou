import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Volume2, Mic, Play, Pause, Star } from "lucide-react";

interface VoiceSelectionProps {
  value: {
    includeAudio: boolean;
    voiceType: string;
  };
  onChange: (voiceData: {
    includeAudio: boolean;
    voiceType: string;
  }) => void;
  childName?: string;
  className?: string;
}

const VOICE_OPTIONS = [
  {
    id: "professional",
    name: "Professional Narrator",
    description: "Clear, warm storytelling voice",
    gender: "neutral",
    accent: "american",
    premium: false
  },
  {
    id: "gentle-female",
    name: "Gentle Mother",
    description: "Soft, nurturing female voice",
    gender: "female",
    accent: "american", 
    premium: false
  },
  {
    id: "adventure-male",
    name: "Adventure Guide",
    description: "Exciting, energetic male voice",
    gender: "male",
    accent: "american",
    premium: false
  },
  {
    id: "british-female",
    name: "British Storyteller",
    description: "Elegant British female narrator",
    gender: "female", 
    accent: "british",
    premium: true
  },
  {
    id: "child-friendly",
    name: "Playful Friend",
    description: "Young, cheerful storytelling voice",
    gender: "neutral",
    accent: "american",
    premium: true
  }
];

export default function VoiceSelection({
  value,
  onChange,
}: VoiceSelectionProps) {
  const { includeAudio = false, voiceType: selectedVoice = "professional" } = value;
  const [playingVoice, setPlayingVoice] = useState<string | null>(null);

  const selectedVoiceData = VOICE_OPTIONS.find(voice => voice.id === selectedVoice);

  const playVoicePreview = async (voiceId: string) => {
    if (playingVoice === voiceId) {
      setPlayingVoice(null);
      return;
    }
    
    setPlayingVoice(voiceId);
    
    // Play actual TTS preview
    try {
      const sampleText = getSampleTextForVoice(voiceId);
      const response = await fetch('/api/voice-preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: sampleText, voiceId })
      });
      
      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audio.play();
        audio.onended = () => {
          setPlayingVoice(null);
          URL.revokeObjectURL(audioUrl);
        };
      } else {
        // Fallback to simulated preview if API not available
        setTimeout(() => setPlayingVoice(null), 3000);
      }
    } catch (error) {
      console.log('Voice preview not available, using simulation');
      setTimeout(() => setPlayingVoice(null), 3000);
    }
  };
  
  const getSampleTextForVoice = (voiceId: string): string => {
    const samples: Record<string, string> = {
      'professional': "Once upon a time, in a magical forest filled with wonder...",
      'gentle-female': "Hello little one, let me tell you a beautiful bedtime story...",
      'adventure-male': "Get ready for an exciting adventure that will take you to amazing places!",
      'british-female': "Gather round, dear children, for a delightful tale from far away lands...",
      'child-friendly': "Hey there! Are you ready for the coolest story ever? Let's go!"
    };
    return samples[voiceId] || "This is how your story will sound with this narrator.";
  };

  return (
    <div className="space-y-6" data-testid="voice-selection">
      {/* Audio Toggle */}
      <Card className="bg-gradient-to-r from-purple-900/30 to-pink-900/30 border-purple-500/50">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Volume2 className="h-6 w-6 text-purple-400" />
            <span className="text-xl">Audio Narration</span>
            <Badge className="ml-2 bg-purple-600 text-white">Premium Feature</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 bg-white/5 rounded-lg">
            <div className="space-y-2">
              <Label htmlFor="include-audio" className="text-white font-semibold text-lg cursor-pointer">
                🎙️ Add Voice Narration to Your Story
              </Label>
              <p className="text-gray-300 text-sm">
                Professional AI voices bring your story to life with engaging narration
              </p>
            </div>
            <div className="flex flex-col items-center gap-2">
              <Switch
                id="include-audio"
                checked={includeAudio}
                onCheckedChange={(checked) => onChange({ includeAudio: checked, voiceType: selectedVoice })}
                data-testid="switch-include-audio"
                className="scale-150"
              />
              <span className="text-xs text-gray-400">
                {includeAudio ? "ON" : "OFF"}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Voice Selection */}
      {includeAudio && (
        <Card className="bg-gray-800 border-gray-600">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Mic className="h-5 w-5" />
              Choose Voice
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Voice Selector */}
            <div className="space-y-2">
              <Label className="text-white text-sm font-medium">
                Narrator Voice
              </Label>
              <Select value={selectedVoice} onValueChange={(voice) => onChange({ includeAudio, voiceType: voice })}>
                <SelectTrigger className="bg-gray-700 border-gray-600 text-white" data-testid="select-voice">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-600">
                  {VOICE_OPTIONS.map(voice => (
                    <SelectItem key={voice.id} value={voice.id} className="text-white">
                      <div className="flex items-center gap-2">
                        <span>{voice.name}</span>
                        {voice.premium && (
                          <Star className="h-3 w-3 text-yellow-400" />
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Selected Voice Details */}
            {selectedVoiceData && (
              <Card className="bg-gray-700 border-gray-600">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="text-white font-medium">
                          {selectedVoiceData.name}
                        </h4>
                        {selectedVoiceData.premium && (
                          <Badge className="bg-yellow-600 text-white text-xs">
                            Premium
                          </Badge>
                        )}
                      </div>
                      <p className="text-gray-300 text-sm">
                        {selectedVoiceData.description}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <Badge variant="outline" className="text-gray-300 border-gray-500 text-xs">
                          {selectedVoiceData.gender}
                        </Badge>
                        <Badge variant="outline" className="text-gray-300 border-gray-500 text-xs">
                          {selectedVoiceData.accent}
                        </Badge>
                      </div>
                    </div>
                    
                    <Button
                      type="button"
                      onClick={() => playVoicePreview(selectedVoiceData.id)}
                      variant="outline"
                      size="sm"
                      className="border-gray-500 text-gray-300 hover:bg-gray-600"
                      data-testid={`button-play-${selectedVoiceData.id}`}
                    >
                      {playingVoice === selectedVoiceData.id ? (
                        <>
                          <Pause className="h-4 w-4 mr-1" />
                          Playing...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-1" />
                          Preview
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Voice Preview Grid */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-white text-sm font-medium">
                  All Available Voices
                </Label>
                <span className="text-xs text-gray-400">
                  Click preview to hear a sample
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
                {VOICE_OPTIONS.map(voice => (
                  <div
                    key={voice.id}
                    className={`p-3 rounded border cursor-pointer transition-colors ${
                      selectedVoice === voice.id 
                        ? 'bg-purple-600/30 border-purple-500' 
                        : 'bg-gray-700 border-gray-600 hover:bg-gray-600'
                    }`}
                    onClick={() => onChange({ includeAudio, voiceType: voice.id })}
                    data-testid={`voice-option-${voice.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-white text-sm font-medium">
                            {voice.name}
                          </span>
                          {voice.premium && (
                            <Star className="h-3 w-3 text-yellow-400" />
                          )}
                        </div>
                        <p className="text-gray-300 text-xs mt-1">
                          {voice.description}
                        </p>
                      </div>
                      
                      <Button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playVoicePreview(voice.id);
                        }}
                        variant="ghost"
                        size="sm"
                        className="text-gray-400 hover:text-white p-1 h-8 w-8"
                        data-testid={`preview-${voice.id}`}
                      >
                        {playingVoice === voice.id ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}