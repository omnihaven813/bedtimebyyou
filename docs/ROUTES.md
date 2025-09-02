# BedtimeByYou API Routes Documentation

## Core Story Generation
- **POST** `/api/story/start` — Start story generation with options
- **GET** `/api/story/status` — Check story generation status
- **GET** `/api/story-status/:orderId` — Get specific story order status
- **GET** `/api/story-orders/:orderId/download` — Download story as PDF

## Trial & Previews
- **POST** `/api/generate-free-trial` — Generate free trial story
- **GET** `/api/trial-status/:storyId` — Check trial story status
- **POST** `/api/generate-character-preview` — Preview character customization
- **POST** `/api/generate-story-preview` — Generate story preview/sample
- **POST** `/api/submit-story-form` — Submit complete story form
- **GET** `/api/library` — Get user's story library

## Authentication
- **POST** `/api/auth/register` — Register new user
- **POST** `/api/auth/login` — User login
- **GET** `/api/auth/me` — Get current user info
- **POST** `/api/auth/logout` — Logout user

## Checkout & Payments
- **POST** `/api/create-checkout` — Create Stripe checkout session
  - Supports `single`, `pack`, `unlimited` packages
  - Handles voice add-ons and extra images
- **POST** `/api/voice-clone/create` — Create voice clone with audio upload
- **GET** `/api/voice-clones/:email` — Get user's voice clones
- **POST** `/api/create-voice-clone-checkout` — Checkout for voice cloning

## Image Processing
- **POST** `/api/convert-to-pixar` — Convert photo to Pixar-style character
- **GET** `/api/secure-image/:privateKey` — Serve secure uploaded images

## Test/Debug Endpoints
- **GET** `/__test/ab-routing` — View A/B routing distribution
  - Shows: 70% OpenAI, 20% Anthropic, 10% Mistral
- **POST** `/__test/llm-routing` — Test LLM provider routing
  - Force specific provider or test exhaustion scenarios
- **POST** `/__test/narration` — Test complete narration pipeline
  - Story → SSML → TTS with provider selection
- **POST** `/__test/tts` — Test TTS synthesis directly
  - Supports OpenAI and ElevenLabs providers
- **POST** `/__test/ssml` — Test SSML generation
  - Adds whispers, emphasis, music cues
- **POST** `/__test/story-quality` — Test story quality wrapper
  - Validates banned words, dialogue, grade level
- **GET** `/__test/simulate-payment` — Simulate Stripe payment events

## Premium Narration Features
- **ElevenLabs Integration**: Professional voice synthesis
- **SSML Processing**: Whispers, emphasis, music cues
- **Voice Entitlement**: Only for voice add-on customers
- **Provider Routing**: Automatic fallback between providers

## Response Formats

### Story Status Response
```json
{
  "stage": "completed|generating|failed",
  "progress": 0-100,
  "isReady": boolean,
  "isError": boolean,
  "revision_count": number
}
```

### Narration Test Response
```json
{
  "ok": true,
  "pipeline": "story → SSML → TTS",
  "ssmlLength": number,
  "hasWhisper": boolean,
  "hasEmphasis": boolean,
  "hasMusicCue": boolean,
  "audioSize": number,
  "mimeType": "audio/mpeg|text/plain",
  "provider": "openai|elevenlabs"
}
```

### LLM Routing Response
```json
{
  "ok": true,
  "provider": "openai|anthropic|mistral",
  "auto": boolean,
  "response": "generated content"
}
```