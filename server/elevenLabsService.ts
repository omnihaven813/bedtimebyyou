import { ElevenLabsClient } from "elevenlabs";
import { Readable } from "stream";

// ElevenLabs voice configurations
export const ELEVENLABS_VOICES = {
  // Free voices (included with basic narration)
  free: [
    {
      id: "21m00Tcm4TlvDq8ikWAM",
      voiceId: "21m00Tcm4TlvDq8ikWAM",
      name: "Rachel - Narrator",
      description: "Warm, clear American storytelling voice",
      gender: "female",
      accent: "american",
      premium: false,
      category: "narrator"
    },
    {
      id: "EXAVITQu4vr4xnSDxMaL",
      voiceId: "EXAVITQu4vr4xnSDxMaL", 
      name: "Bella - Young Female",
      description: "Soft, gentle voice perfect for bedtime",
      gender: "female",
      accent: "american",
      premium: false,
      category: "gentle"
    },
    {
      id: "ErXwobaYiN019PkySvjV",
      voiceId: "ErXwobaYiN019PkySvjV",
      name: "Antoni - Male Narrator",
      description: "Deep, soothing male storyteller",
      gender: "male",
      accent: "american",
      premium: false,
      category: "narrator"
    },
    {
      id: "VR6AewLTigWG4xSOukaG",
      voiceId: "VR6AewLTigWG4xSOukaG",
      name: "Arnold - Adventure Voice",
      description: "Energetic, exciting storytelling",
      gender: "male",
      accent: "american",
      premium: false,
      category: "adventure"
    }
  ],
  // Premium voices (require additional payment)
  premium: [
    {
      id: "pNInz6obpgDQGcFmaJgB",
      voiceId: "pNInz6obpgDQGcFmaJgB",
      name: "Adam - Professional",
      description: "Deep, professional American narrator",
      gender: "male",
      accent: "american",
      premium: true,
      category: "professional"
    },
    {
      id: "ThT5KcBeYPX3keUQqHPh",
      voiceId: "ThT5KcBeYPX3keUQqHPh",
      name: "Dorothy - British Elegance",
      description: "Sophisticated British storytelling",
      gender: "female",
      accent: "british",
      premium: true,
      category: "british"
    },
    {
      id: "MF3mGyEYCl7XYWbV9V6O",
      voiceId: "MF3mGyEYCl7XYWbV9V6O",
      name: "Emily - Child Friendly",
      description: "Young, cheerful voice kids love",
      gender: "female",
      accent: "american",
      premium: true,
      category: "child"
    },
    {
      id: "TxGEqnHWrfWFTfGW9XjX",
      voiceId: "TxGEqnHWrfWFTfGW9XjX",
      name: "Josh - Dramatic Narrator",
      description: "Dynamic, expressive storytelling",
      gender: "male",
      accent: "american",
      premium: true,
      category: "dramatic"
    },
    {
      id: "g5CIjZEefAph4nQFvHAz",
      voiceId: "g5CIjZEefAph4nQFvHAz",
      name: "Alice - Fairy Tale Voice",
      description: "Magical, whimsical narration",
      gender: "female",
      accent: "american",
      premium: true,
      category: "fantasy"
    },
    {
      id: "jsCqWAovK2LkecY7zXl4",
      voiceId: "jsCqWAovK2LkecY7zXl4",
      name: "Freya - Nordic Storyteller",
      description: "Gentle Scandinavian accent",
      gender: "female",
      accent: "nordic",
      premium: true,
      category: "international"
    }
  ]
};

export class ElevenLabsService {
  private client: ElevenLabsClient;
  
  constructor() {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    if (!apiKey) {
      throw new Error("ELEVENLABS_API_KEY is not configured");
    }
    
    this.client = new ElevenLabsClient({
      apiKey: apiKey
    });
  }
  
  // Get all available voices (free and premium)
  getAllVoices() {
    return [...ELEVENLABS_VOICES.free, ...ELEVENLABS_VOICES.premium];
  }
  
  // Get only free voices
  getFreeVoices() {
    return ELEVENLABS_VOICES.free;
  }
  
  // Get only premium voices
  getPremiumVoices() {
    return ELEVENLABS_VOICES.premium;
  }
  
  // Get voice by ID
  getVoiceById(voiceId: string) {
    return this.getAllVoices().find(v => v.id === voiceId);
  }
  
  // Generate audio using ElevenLabs
  async generateAudio(text: string, voiceId: string, options?: {
    stability?: number;
    similarityBoost?: number;
    style?: number;
    useSpeakerBoost?: boolean;
  }): Promise<Buffer> {
    try {
      const voice = this.getVoiceById(voiceId);
      if (!voice) {
        throw new Error(`Voice not found: ${voiceId}`);
      }
      
      const audioStream = await this.client.generate({
        voice: voice.voiceId,
        text,
        model_id: "eleven_monolingual_v1", // Best for English storytelling
        voice_settings: {
          stability: options?.stability ?? 0.75, // Higher = more consistent
          similarity_boost: options?.similarityBoost ?? 0.75, // Higher = more like original voice
          style: options?.style ?? 0.5, // Expressiveness
          use_speaker_boost: options?.useSpeakerBoost ?? true // Enhanced clarity
        }
      });
      
      // Convert stream to buffer
      const chunks: Buffer[] = [];
      const readable = Readable.from(audioStream as any);
      
      return new Promise((resolve, reject) => {
        readable.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        readable.on('end', () => resolve(Buffer.concat(chunks)));
        readable.on('error', reject);
      });
    } catch (error) {
      console.error("ElevenLabs generation error:", error);
      throw new Error(`Failed to generate audio with ElevenLabs: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  // Generate voice preview
  async generatePreview(voiceId: string, childName: string = "Alex"): Promise<Buffer> {
    const voice = this.getVoiceById(voiceId);
    if (!voice) {
      throw new Error(`Voice not found: ${voiceId}`);
    }
    
    const previewText = `Once upon a time, there was a wonderful child named ${childName}. ${childName} loved going on magical adventures and discovering new things. "This is going to be amazing!" said ${childName} with excitement.`;
    
    return this.generateAudio(previewText, voiceId, {
      stability: 0.8,
      similarityBoost: 0.8,
      style: 0.6,
      useSpeakerBoost: true
    });
  }
  
  // Generate story narration with optimal settings
  async generateStoryNarration(storyText: string, voiceId: string, storyType: 'gentle' | 'adventure' | 'educational' = 'gentle'): Promise<Buffer> {
    const voice = this.getVoiceById(voiceId);
    if (!voice) {
      throw new Error(`Voice not found: ${voiceId}`);
    }
    
    // Adjust settings based on story type
    const settings = {
      gentle: {
        stability: 0.85,
        similarityBoost: 0.75,
        style: 0.4,
        useSpeakerBoost: true
      },
      adventure: {
        stability: 0.7,
        similarityBoost: 0.75,
        style: 0.8,
        useSpeakerBoost: true
      },
      educational: {
        stability: 0.9,
        similarityBoost: 0.8,
        style: 0.5,
        useSpeakerBoost: true
      }
    };
    
    return this.generateAudio(storyText, voiceId, settings[storyType]);
  }
  
  // Check if voice is premium
  isVoicePremium(voiceId: string): boolean {
    const voice = this.getVoiceById(voiceId);
    return voice?.premium ?? false;
  }
  
  // Get voice recommendations based on story type
  getRecommendedVoices(storyType: 'gentle' | 'adventure' | 'educational' | 'fantasy', includePremium: boolean = false) {
    const allVoices = includePremium ? this.getAllVoices() : this.getFreeVoices();
    
    const recommendations: Record<string, string[]> = {
      gentle: ['gentle', 'narrator'],
      adventure: ['adventure', 'dramatic'],
      educational: ['professional', 'narrator'],
      fantasy: ['fantasy', 'child']
    };
    
    const categories = recommendations[storyType] || ['narrator'];
    return allVoices.filter(v => categories.includes(v.category));
  }
}

// Export singleton instance
export const elevenLabsService = new ElevenLabsService();