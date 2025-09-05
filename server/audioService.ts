import OpenAI from "openai";
import fs from "fs/promises";
import { mkdirSync } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import { elevenLabsService } from "./elevenLabsService";

if (!process.env.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY environment variable is required");
}

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface VoiceOptions {
  voice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";
  speed: number;
  model: "tts-1" | "tts-1-hd";
}

export interface CharacterVoiceMapping {
  narrator: VoiceOptions;
  mainCharacter: VoiceOptions;
  supportingCharacters: VoiceOptions[];
}

export class AudioNarrationService {
  private uploadsDir: string;

  constructor() {
    this.uploadsDir = path.join(process.cwd(), 'uploads', 'audio');
    this.ensureUploadsDir();
  }

  private ensureUploadsDir() {
    try {
      mkdirSync(this.uploadsDir, { recursive: true });
    } catch (error) {
      console.error("Error creating uploads directory:", error);
    }
  }

  // Get voice options based on story type and character
  getVoiceMapping(voiceType: "professional" | "parent" | "character", childGender?: "boy" | "girl"): CharacterVoiceMapping {
    switch (voiceType) {
      case "professional":
        return {
          narrator: { voice: "nova", speed: 0.9, model: "tts-1-hd" },
          mainCharacter: childGender === "girl" ? 
            { voice: "shimmer", speed: 1.0, model: "tts-1-hd" } :
            { voice: "echo", speed: 1.0, model: "tts-1-hd" },
          supportingCharacters: [
            { voice: "alloy", speed: 1.0, model: "tts-1-hd" },
            { voice: "fable", speed: 1.0, model: "tts-1-hd" },
            { voice: "onyx", speed: 0.95, model: "tts-1-hd" }
          ]
        };
      case "parent":
        return {
          narrator: { voice: "nova", speed: 0.85, model: "tts-1-hd" },
          mainCharacter: { voice: "shimmer", speed: 0.9, model: "tts-1-hd" },
          supportingCharacters: [
            { voice: "alloy", speed: 0.9, model: "tts-1-hd" },
            { voice: "echo", speed: 0.9, model: "tts-1-hd" }
          ]
        };
      case "character":
        return {
          narrator: { voice: "fable", speed: 1.1, model: "tts-1-hd" },
          mainCharacter: { voice: "shimmer", speed: 1.1, model: "tts-1-hd" },
          supportingCharacters: [
            { voice: "echo", speed: 1.2, model: "tts-1-hd" },
            { voice: "onyx", speed: 1.15, model: "tts-1-hd" },
            { voice: "alloy", speed: 1.1, model: "tts-1-hd" }
          ]
        };
      default:
        return this.getVoiceMapping("professional", childGender);
    }
  }

  // Split story into sections with character dialogue
  parseStoryForVoices(storyContent: string, childName: string): Array<{ text: string; speaker: "narrator" | "mainCharacter" | "supportingCharacter"; characterIndex?: number }> {
    const sections: Array<{ text: string; speaker: "narrator" | "mainCharacter" | "supportingCharacter"; characterIndex?: number }> = [];
    
    // Split by paragraphs and analyze each
    const paragraphs = storyContent.split('\n\n').filter(p => p.trim());
    
    for (const paragraph of paragraphs) {
      const trimmed = paragraph.trim();
      
      // Check if it's dialogue (contains quotes)
      if (trimmed.includes('"')) {
        const dialogueParts = trimmed.split(/("[^"]*")/);
        
        for (let i = 0; i < dialogueParts.length; i++) {
          const part = dialogueParts[i].trim();
          if (!part) continue;
          
          if (part.startsWith('"') && part.endsWith('"')) {
            // This is dialogue - determine speaker
            const beforeDialogue = dialogueParts[i - 1] || '';
            const afterDialogue = dialogueParts[i + 1] || '';
            const context = (beforeDialogue + ' ' + afterDialogue).toLowerCase();
            
            if (context.includes(childName.toLowerCase()) || context.includes(' said') && context.includes(childName.toLowerCase())) {
              sections.push({ text: part.slice(1, -1), speaker: "mainCharacter" });
            } else {
              // Supporting character - try to identify which one
              const characterIndex = this.identifyCharacterIndex(context);
              sections.push({ text: part.slice(1, -1), speaker: "supportingCharacter", characterIndex });
            }
          } else {
            // Narrative text
            sections.push({ text: part, speaker: "narrator" });
          }
        }
      } else {
        // Pure narrative
        sections.push({ text: trimmed, speaker: "narrator" });
      }
    }
    
    return sections;
  }

  private identifyCharacterIndex(context: string): number {
    // Simple character identification based on common names/roles
    if (context.includes('mom') || context.includes('mother') || context.includes('mama')) return 0;
    if (context.includes('dad') || context.includes('father') || context.includes('papa')) return 1;
    if (context.includes('friend') || context.includes('companion')) return 2;
    if (context.includes('wizard') || context.includes('magical') || context.includes('fairy')) return 0;
    if (context.includes('animal') || context.includes('pet') || context.includes('cat') || context.includes('dog')) return 1;
    
    // Default to first supporting character
    return 0;
  }

  // Generate audio for a single text section
  async generateAudioSegment(text: string, voiceOptions: VoiceOptions | string): Promise<Buffer> {
    try {
      // Check if voiceOptions is a string (ElevenLabs voice ID)
      if (typeof voiceOptions === 'string') {
        const elevenLabsVoice = elevenLabsService.getVoiceById(voiceOptions);
        if (elevenLabsVoice) {
          console.log(`Using ElevenLabs voice: ${elevenLabsVoice.name}`);
          return await elevenLabsService.generateAudio(text, elevenLabsVoice.id, {
            stability: 0.75,
            similarityBoost: 0.75,
            style: 0.5,
            useSpeakerBoost: true
          });
        }
      }
      
      // If not a string or not found in ElevenLabs, use OpenAI
      if (typeof voiceOptions === 'object') {
        console.log(`Using OpenAI voice: ${voiceOptions.voice}`);
        const response = await openai.audio.speech.create({
          model: voiceOptions.model,
          voice: voiceOptions.voice,
          input: text,
          speed: voiceOptions.speed,
          response_format: "mp3"
        });
        return Buffer.from(await response.arrayBuffer());
      }
      
      throw new Error('Invalid voice options provided');
    } catch (error) {
      console.error("Error generating audio segment:", error);
      throw new Error(`Failed to generate audio: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Generate complete story narration with character voices
  async generateStoryNarration(
    storyContent: string,
    childName: string,
    voiceType: "professional" | "parent" | "character" = "professional",
    childGender?: "boy" | "girl"
  ): Promise<string> {
    try {
      const storyId = randomUUID();
      const voiceMapping = this.getVoiceMapping(voiceType, childGender);
      const storySections = this.parseStoryForVoices(storyContent, childName);
      
      const audioSegments: Buffer[] = [];
      
      console.log(`Generating audio for ${storySections.length} story sections...`);
      
      for (let i = 0; i < storySections.length; i++) {
        const section = storySections[i];
        let voiceOptions: VoiceOptions;
        
        switch (section.speaker) {
          case "narrator":
            voiceOptions = voiceMapping.narrator;
            break;
          case "mainCharacter":
            voiceOptions = voiceMapping.mainCharacter;
            break;
          case "supportingCharacter":
            const charIndex = section.characterIndex || 0;
            voiceOptions = voiceMapping.supportingCharacters[charIndex % voiceMapping.supportingCharacters.length];
            break;
          default:
            voiceOptions = voiceMapping.narrator;
        }
        
        console.log(`Generating segment ${i + 1}/${storySections.length} with ${section.speaker} voice...`);
        const audioBuffer = await this.generateAudioSegment(section.text, voiceOptions);
        audioSegments.push(audioBuffer);
        
        // Add small pause between segments (200ms of silence)
        if (i < storySections.length - 1) {
          const pauseBuffer = this.generateSilence(200);
          audioSegments.push(pauseBuffer);
        }
      }
      
      // Combine all audio segments
      const combinedAudio = Buffer.concat(audioSegments);
      
      // Save to file
      const audioFileName = `story-${storyId}-narration.mp3`;
      const audioFilePath = path.join(this.uploadsDir, audioFileName);
      
      await fs.writeFile(audioFilePath, combinedAudio);
      
      console.log(`Story narration generated: ${audioFileName}`);
      return `/uploads/audio/${audioFileName}`;
      
    } catch (error) {
      console.error("Error generating story narration:", error);
      throw new Error(`Failed to generate story narration: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Generate simple full-story narration (fallback option)
  async generateSimpleNarration(
    storyContent: string,
    voiceType: "professional" | "parent" | "character" = "professional"
  ): Promise<string> {
    try {
      const storyId = randomUUID();
      const voiceMapping = this.getVoiceMapping(voiceType);
      
      console.log("Generating simple story narration...");
      const audioBuffer = await this.generateAudioSegment(storyContent, voiceMapping.narrator);
      
      const audioFileName = `story-${storyId}-simple.mp3`;
      const audioFilePath = path.join(this.uploadsDir, audioFileName);
      
      await fs.writeFile(audioFilePath, audioBuffer);
      
      console.log(`Simple narration generated: ${audioFileName}`);
      return `/uploads/audio/${audioFileName}`;
      
    } catch (error) {
      console.error("Error generating simple narration:", error);
      throw new Error(`Failed to generate simple narration: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Generate silence buffer (for pauses)
  private generateSilence(durationMs: number): Buffer {
    // MP3 silence frame - this is a minimal approach
    // In production, you might want to use a proper audio library
    const silenceFrame = Buffer.alloc(Math.floor(durationMs * 44.1)); // Rough estimate
    return silenceFrame;
  }

  // Get available voice options for frontend
  getAvailableVoices() {
    // Return ElevenLabs voices
    return elevenLabsService.getAllVoices().map(voice => ({
      id: voice.id,
      name: voice.name,
      description: voice.description,
      premium: voice.premium
    }));
  }

  // Preview voice sample
  async generateVoicePreview(voiceId: string, childName: string = "Alex"): Promise<string> {
    try {
      const storyId = randomUUID();
      let audioBuffer: Buffer;
      
      // Check if this is an ElevenLabs voice
      const elevenLabsVoice = elevenLabsService.getVoiceById(voiceId);
      
      if (elevenLabsVoice) {
        console.log(`Generating ElevenLabs preview for: ${elevenLabsVoice.name}`);
        audioBuffer = await elevenLabsService.generatePreview(voiceId, childName);
      } else {
        // Fallback to OpenAI for legacy voices
        const previewText = `Once upon a time, there was a brave child named ${childName} who loved adventures. "${childName} was excited for a magical journey," said the narrator.`;
        const voiceMapping = this.getVoiceMapping(voiceId as any);
        audioBuffer = await this.generateAudioSegment(previewText, voiceMapping.narrator);
      }
      
      const previewFileName = `preview-${voiceId.replace(/[^a-zA-Z0-9]/g, '-')}-${storyId}.mp3`;
      const previewFilePath = path.join(this.uploadsDir, previewFileName);
      
      await fs.writeFile(previewFilePath, audioBuffer);
      
      return `/uploads/audio/${previewFileName}`;
    } catch (error) {
      console.error("Error generating voice preview:", error);
      throw new Error(`Failed to generate voice preview: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export const audioService = new AudioNarrationService();