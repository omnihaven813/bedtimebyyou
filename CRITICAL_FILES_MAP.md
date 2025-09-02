# Critical Files Map - Bedtime by You

## Essential Files for Exact Replication

### 🎨 Frontend Design & UI
```
client/src/index.css              # CRITICAL - All colors, gradients, dark theme
client/src/App.tsx                 # Main app structure and routing
client/src/pages/Landing.tsx       # Landing page with gradient hero
client/src/pages/StoryCreator.tsx  # Story customization flow
client/src/pages/Checkout.tsx      # Stripe checkout integration
client/src/components/CharacterCustomization.tsx  # Character builder
client/src/components/PhotoUpload.tsx            # Photo-to-Pixar feature
client/src/components/FreeTrial.tsx              # Free sample flow
```

### 🧠 Story Generation Core
```
server/generateStory.ts            # CRITICAL - Main story orchestrator
server/llm/prompts.ts             # CRITICAL - All AI prompts
lib/legendary_character_engine.ts # Character consistency system
lib/image_generation.ts           # DALL-E integration
lib/quality.ts                    # Story quality validation
lib/sample_image_prompt.ts        # Sample image generation
```

### 💰 Payment System
```
server/stripeWebhook.ts           # Stripe webhook handler
server/routes.ts                  # All API endpoints including checkout
client/src/pages/Checkout.tsx     # Frontend checkout flow
```

### 📊 Database Schema
```
shared/schema.ts                  # Complete database schema
drizzle.config.ts                 # Drizzle ORM configuration
server/storage.ts                 # Database interface layer
```

### 🔄 Queue System
```
server/queue/index.ts             # Queue initialization
server/queue/processors/storyProcessor.ts  # Story generation jobs
server/queue/processors/imageProcessor.ts  # Image generation jobs
server/queue/processors/audioProcessor.ts  # Voice narration jobs
```

### 🎙️ Voice Narration
```
server/tts/index.ts               # TTS orchestrator
server/tts/elevenlabs.ts         # ElevenLabs integration
server/tts/openai.ts             # OpenAI TTS fallback
```

### 📄 PDF Generation
```
server/pdf.ts                     # PDF creation with images
```

### 🎨 Exact Color Values
```css
/* Dark magical theme - MUST MATCH EXACTLY */
--background: 222.2 84% 4.9%;     /* #0A0E27 - Dark navy */
--foreground: 210 40% 98%;        /* #F8F8F2 - Light text */
--primary: 217.2 91.2% 59.8%;     /* #5B8DEE - Blue */
--gradient-start: #667eea;        /* Purple-blue gradient start */
--gradient-end: #764ba2;          /* Purple gradient end */
```

### 🚀 Configuration Files
```
package.json                      # All dependencies - DO NOT MODIFY versions
tsconfig.json                     # TypeScript configuration
vite.config.ts                   # Vite build configuration
tailwind.config.ts               # Tailwind CSS configuration
postcss.config.js                # PostCSS configuration
```

### 📝 Story Prompts Structure
```
prompts/story/system.md          # System prompt for story generation
prompts/story/user_oneoff.md     # Single story prompt template
prompts/story/user_episode.md    # Episode story prompt template
```

### 🔐 Authentication & Security
```
server/auth.ts                   # Authentication logic
server/csrf.ts                   # CSRF protection
server/rateLimiter.ts           # Rate limiting
```

## File Dependencies Map

### Story Generation Flow
1. `client/src/pages/StoryCreator.tsx` → 
2. `server/routes.ts` (POST /api/story/start) →
3. `server/queue/processors/storyProcessor.ts` →
4. `server/generateStory.ts` →
5. `lib/legendary_character_engine.ts` + `server/llm/prompts.ts` →
6. `lib/image_generation.ts` →
7. `server/pdf.ts` →
8. PDF delivered to user

### Payment Flow
1. `client/src/pages/Checkout.tsx` →
2. `server/routes.ts` (POST /api/checkout/session) →
3. Stripe Checkout →
4. `server/stripeWebhook.ts` →
5. Triggers story generation flow

### Character Consistency Chain
1. `lib/legendary_character_engine.ts` creates character →
2. Visual descriptor stored in `storyOrders` table →
3. Reused in `lib/image_generation.ts` with deterministic seeds →
4. Same character appears in all 5 images

## Critical Implementation Details

### Image Generation Rules
```javascript
// MUST FOLLOW THESE RULES
const imageCount = {
  paid_single: 5,     // Cover, lifestyle, conflict, resolution, drift
  paid_pack: 5,       // Same as single
  free_sample: 1,     // Lifestyle only
  free_trial: 1       // Lifestyle only
};

// Deterministic seeding for consistency
const seed = hash(childName + orderId + pageNumber);
```

### Story Length Requirements
```javascript
const storyLengths = {
  sample: { min: 180, max: 220 },      // Free samples
  single: { min: 400, max: 600 },      // Paid single
  pack: { min: 400, max: 600 },        // Each story in pack
  episode: { min: 350, max: 550 }      // Monthly episodes
};
```

### Quality Validation Rules
```javascript
// Must pass ALL checks
const qualityChecks = {
  wordCount: withinRange,
  gradeLevel: ageAppropriate,
  bannedWords: none,
  visualMentions: minimum2,
  dialogueLines: maximum10,
  refrainCount: maximum5
};
```

## Environment Variable Mapping

### API Keys Required
```
OPENAI_API_KEY        → lib/image_generation.ts, server/llm/prompts.ts
STRIPE_SECRET_KEY     → server/routes.ts, server/stripeWebhook.ts
ELEVENLABS_API_KEY    → server/tts/elevenlabs.ts
DATABASE_URL          → server/storage.ts
REDIS_URL             → server/queue/index.ts
```

### Stripe Product IDs
```
Single Story: price_1S0lwMPrRLuLK9cYGeOEyANZ ($7)
3-Pack: price_1S0mPOPrRLuLK9cYPeToSC4k ($12)
```

## Testing Entry Points

### Generate Free Sample
```bash
POST /api/story/start
{
  "childName": "Test",
  "age": 6,
  "storyType": "sample"
}
```

### Test Checkout
```bash
POST /api/checkout/session
{
  "storyType": "single",
  "childName": "Test"
}
```

### Check Story Status
```bash
GET /api/story-orders/{orderId}/status
```

## Common Gotchas to Avoid

1. **DO NOT** change the image generation count logic in `server/generateStory.ts`
2. **DO NOT** modify the LCE character structure in `lib/legendary_character_engine.ts`
3. **DO NOT** alter the prompt templates without testing quality scores
4. **DO NOT** change Stripe price IDs without updating webhook handler
5. **DO NOT** modify the PDF layout in `server/pdf.ts` - it's optimized for printing

## Success Verification

✅ Landing page shows gradient hero with "sparkle" animation
✅ Character creation captures name, age, interests
✅ Photo upload converts to Pixar style
✅ Free sample generates 180-220 words with 1 image
✅ Checkout processes payment via Stripe
✅ Paid story generates 400-600 words with 5 images
✅ PDF downloads with embedded images
✅ Voice narration plays if add-on purchased

This map represents the EXACT implementation. Any deviation will break the user experience.