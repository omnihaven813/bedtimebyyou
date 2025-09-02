# Import Instructions for AI Agent Replication

## Quick Start - Complete Replication Steps

### Step 1: Extract Project Files
Upload all project files from the tar archive to your workspace.

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Set Up Environment Variables
Create a `.env` file with all the required keys:
```env
# Core AI Services
OPENAI_API_KEY=your_openai_key_here
ANTHROPIC_API_KEY=your_anthropic_key_here
ELEVENLABS_API_KEY=your_elevenlabs_key_here
MISTRAL_API_KEY=your_mistral_key_here
MODEL_TEXT_PROSE=gpt-5-mini

# Stripe Payment Processing
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_webhook_secret
VITE_STRIPE_PUBLISHABLE_KEY=your_publishable_key

# Database
DATABASE_URL=postgresql://user:password@host/database?sslmode=require

# Redis Queue System
REDIS_URL=redis://your_redis_url
UPSTASH_REDIS_REST_URL=your_upstash_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_token

# Session & Security
SESSION_SECRET=generate_random_32_char_string
ADMIN_USERNAME=admin
ADMIN_PASSWORD_HASH=$2b$10$your_bcrypt_hash

# Analytics (Optional)
VITE_GA4_ID=G-XXXXXXXXXX
VITE_META_PIXEL_ID=your_pixel_id
```

### Step 4: Database Setup
```bash
# Push schema to database
npm run db:push

# If you get data-loss warnings and want to force:
npm run db:push --force
```

### Step 5: Start Development Server
```bash
npm run dev
```

## Key Implementation Requirements

### 1. Stripe Products Setup
You need to create these exact products in Stripe:
- **Single Story**: $7.00 (save the price ID)
- **3-Story Pack**: $12.00 (save the price ID)
- Update the price IDs in `server/routes.ts`

### 2. Critical Files to Verify

#### Story Generation Pipeline
- `server/generateStory.ts` - Main story orchestrator
- `server/llm/prompts.ts` - AI prompt templates
- `lib/legendary_character_engine.ts` - Character consistency
- `lib/image_generation.ts` - DALL-E integration

#### Payment Processing
- `server/stripeWebhook.ts` - Webhook handler
- `server/routes.ts` - Checkout endpoints

#### Queue System
- `server/queue/processors/storyProcessor.ts` - Story jobs
- `server/queue/processors/imageProcessor.ts` - Image jobs
- `server/queue/processors/audioProcessor.ts` - Audio jobs

### 3. Design System Colors
The exact color scheme is in `client/src/index.css`:
- Background: Dark navy (#0A0E27)
- Primary: Blue gradient (#667eea to #764ba2)
- Text: Light gray (#F8F8F2)

### 4. Image Generation Settings
- Model: DALL-E 3
- Quality: HD
- Size: 1024x1024
- Count: 5 for paid stories, 1 for free samples

### 5. Story Quality Settings
- Free samples: 180-220 words
- Paid stories: 400-600 words
- Age-appropriate vocabulary
- No scary content

## Testing the Implementation

### Test Free Sample
```bash
curl -X POST http://localhost:5000/api/story/start \
  -H "Content-Type: application/json" \
  -d '{
    "childName": "TestChild",
    "age": 6,
    "interests": "dinosaurs",
    "storyType": "sample"
  }'
```

### Test Paid Story
1. Create checkout session
2. Use test card: 4242 4242 4242 4242
3. Verify webhook processing
4. Check PDF generation

## Common Issues & Solutions

### Issue: "Database connection failed"
- Verify DATABASE_URL is correct
- Check if database allows connections from your IP

### Issue: "Stripe webhook signature invalid"
- Ensure STRIPE_WEBHOOK_SECRET matches Stripe dashboard
- Check if using correct endpoint URL

### Issue: "OpenAI rate limit"
- Add retry logic with exponential backoff
- Consider upgrading OpenAI tier

### Issue: "Redis connection timeout"
- Check REDIS_URL is accessible
- Verify Upstash credentials

## File Structure Overview

```
project/
├── client/
│   └── src/
│       ├── pages/         # All page components
│       ├── components/    # Reusable UI components
│       ├── lib/          # Utilities and helpers
│       └── index.css     # Global styles
├── server/
│   ├── index.ts          # Server entry point
│   ├── routes.ts         # API endpoints
│   ├── generateStory.ts  # Story generation
│   ├── storage.ts        # Database interface
│   ├── queue/           # Queue workers
│   └── llm/             # AI prompts
├── shared/
│   └── schema.ts        # Database schema
├── lib/                 # Shared libraries
└── prompts/            # Story prompt templates
```

## Verification Checklist

- [ ] All dependencies installed
- [ ] Environment variables configured
- [ ] Database connected and migrated
- [ ] Redis/Upstash connected
- [ ] Stripe products created
- [ ] OpenAI API working
- [ ] Server starts without errors
- [ ] Can generate free sample
- [ ] Can process payment
- [ ] PDF generation works
- [ ] Images generate correctly

## Additional Notes

1. **Character Consistency**: The system uses deterministic seeding for consistent character appearance across images.

2. **Queue System**: Uses BullMQ with Redis for reliable job processing.

3. **Payment Flow**: Stripe webhook triggers story generation after successful payment.

4. **PDF Generation**: Uses PDFKit to create downloadable story books.

5. **Voice Narration**: Optional add-on using ElevenLabs TTS.

## Support Resources

- Review `PROJECT_EXPORT_BLUEPRINT.md` for complete architecture details
- Check `replit.md` for recent updates and fixes
- Test plans in `TESTPLAN_*.md` files
- Prompt templates in `prompts/` directory

## Final Steps

Once everything is running:
1. Test the complete user flow
2. Verify payment processing
3. Check story and image quality
4. Test PDF downloads
5. Confirm email notifications

The project should now be fully replicated and functional!