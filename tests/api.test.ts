import { describe, it, expect, beforeAll } from 'vitest';
import axios from 'axios';

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';

describe('BedtimeByYou API Tests', () => {
  let api: any;
  
  beforeAll(() => {
    api = axios.create({
      baseURL: BASE_URL,
      validateStatus: () => true // Don't throw on error status codes
    });
  });

  describe('Premium Narration Endpoints', () => {
    it('should generate SSML from story text', async () => {
      const response = await api.post('/__test/ssml', {
        story: 'Once upon a time, there was a magical forest.',
        options: {
          setPieceHint: 'magical forest',
          musicCue: true
        }
      });
      
      expect(response.data.ok).toBe(true);
      expect(response.data.ssml).toContain('<speak>');
      expect(response.data.ssml).toContain('</speak>');
    });

    it('should synthesize TTS with ElevenLabs', async () => {
      const response = await api.post('/__test/tts', {
        ssml: '<speak>Hello world</speak>',
        voice: 'storyteller',
        provider: 'elevenlabs'
      });
      
      expect(response.data.ok).toBe(true);
      expect(response.data.provider).toBe('elevenlabs');
      expect(response.data.mimeType).toBe('audio/mpeg');
      expect(response.data.audioSize).toBeGreaterThan(0);
    });

    it('should complete full narration pipeline', async () => {
      const response = await api.post('/__test/narration', {
        story: 'Emma found a telescope that showed magical stars.',
        setPieceHint: 'telescope showed magical stars',
        voiceType: 'storyteller',
        provider: 'elevenlabs'
      });
      
      expect(response.data.ok).toBe(true);
      expect(response.data.pipeline).toBe('story → SSML → TTS');
      expect(response.data.hasWhisper).toBe(true);
      expect(response.data.audioSize).toBeGreaterThan(1000);
    });
  });

  describe('LLM Provider Routing', () => {
    it('should route to available LLM providers', async () => {
      const response = await api.post('/__test/llm-routing', {
        prompt: 'Test prompt'
      });
      
      expect(response.data.ok).toBe(true);
      expect(['openai', 'anthropic', 'mistral']).toContain(response.data.provider);
    });

    it('should show A/B routing distribution', async () => {
      const response = await api.get('/__test/ab-routing');
      
      expect(response.data.routing).toBeDefined();
      expect(response.data.routing.openai).toBe(0.7);
      expect(response.data.routing.anthropic).toBe(0.2);
      expect(response.data.routing.mistral).toBe(0.1);
    });
  });

  describe('Story Quality Validation', () => {
    it('should validate story quality requirements', async () => {
      const response = await api.post('/__test/story-quality', {
        plan: {
          childName: 'Test Child',
          age: 6,
          interests: ['magic', 'stars'],
          storyType: 'single',
          beats: {
            opening: 'child finds item',
            adventure: 'magical discovery',
            set_piece: 'amazing moment',
            resolution: 'happy ending'
          },
          refrain: 'dreams come true',
          pages: 3
        }
      });
      
      if (response.data.ok) {
        const result = response.data.result;
        expect(result.title).toBeTruthy();
        expect(result.story).toBeTruthy();
        expect(result.wordCount).toBeGreaterThan(200);
        expect(result.diagnostics.bannedHits).toHaveLength(0);
      }
    });
  });

  describe('Checkout and Payment', () => {
    it('should handle checkout session creation', async () => {
      const response = await api.post('/api/create-checkout', {
        packageType: 'single',
        hasExtraImages: false,
        hasVoiceCloning: false
      });
      
      // Will fail without Stripe keys, but should return proper error
      if (response.status === 500) {
        expect(response.data.message || response.data.error).toBeTruthy();
      } else {
        expect(response.data.sessionId).toBeTruthy();
      }
    });
  });
});