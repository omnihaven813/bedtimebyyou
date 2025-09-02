# Bedtime by You - Complete Project Export Blueprint

## Project Overview
**Name**: Bedtime by You (bedtimebyyou.com)
**Purpose**: Premium AI-powered personalized bedtime story generator for children with illustrations and voice narration
**Revenue Model**: $7 single stories, $12 3-story packs, voice add-ons
**Tech Stack**: React/TypeScript frontend, Node.js/Express backend, PostgreSQL database, Stripe payments, OpenAI integration

## Required Environment Variables / Secrets
```
ANTHROPIC_API_KEY=<your_key>
ELEVENLABS_API_KEY=<your_key>
MISTRAL_API_KEY=<your_key>
MODEL_TEXT_PROSE=<your_model>
STRIPE_SECRET_KEY=<your_stripe_secret>
STRIPE_WEBHOOK_SECRET=<your_webhook_secret>
OPENAI_API_KEY=<your_openai_key>
DATABASE_URL=<postgresql_connection_string>

# Additional environment variables in production
VITE_STRIPE_PUBLISHABLE_KEY=<stripe_publishable_key>
VITE_GA4_ID=<google_analytics_id>
VITE_META_PIXEL_ID=<meta_pixel_id>
REDIS_URL=<redis_connection_for_queue>
UPSTASH_REDIS_REST_URL=<upstash_redis_url>
UPSTASH_REDIS_REST_TOKEN=<upstash_token>
SESSION_SECRET=<random_secret_for_sessions>
ADMIN_USERNAME=<admin_username>
ADMIN_PASSWORD_HASH=<bcrypt_hash>
```

## Color Scheme & Design System

### Color Palette (from client/src/index.css)
```css
/* Dark magical theme with gradient accents */
:root {
  --background: 222.2 84% 4.9%;  /* Dark navy background */
  --foreground: 210 40% 98%;      /* Light text */
  --primary: 217.2 91.2% 59.8%;   /* Blue primary */
  --primary-foreground: 222.2 47.4% 11.2%;
  --secondary: 217.2 32.6% 17.5%; /* Dark blue secondary */
  --accent: 217.2 32.6% 17.5%;    /* Accent color */
  --destructive: 0 62.8% 30.6%;   /* Red for errors */
  --border: 217.2 32.6% 17.5%;    /* Border color */
  --input: 217.2 32.6% 17.5%;     /* Input background */
  --ring: 224.3 76.3% 48%;        /* Focus ring */
  --chart-1: 220 70% 50%;         /* Chart colors */
  --radius: 0.5rem;                /* Border radius */
}

/* Gradient styles */
.gradient-text {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.gradient-bg {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}
```

## Project Structure

### Core Files to Replicate

#### Backend Core Files
- `server/index.ts` - Main server entry point
- `server/routes.ts` - API endpoints
- `server/storage.ts` - Database interface
- `server/generateStory.ts` - Story generation logic
- `server/stripeWebhook.ts` - Stripe webhook handling
- `server/pdf.ts` - PDF generation
- `server/queue/` - BullMQ queue workers
- `server/llm/prompts.ts` - AI prompt templates
- `server/tts/` - Text-to-speech integration

#### Frontend Core Files
- `client/src/App.tsx` - Main React app
- `client/src/pages/` - All page components
- `client/src/components/` - Reusable components
- `client/src/lib/` - Utility functions
- `client/src/index.css` - Global styles

#### Database Schema
- `shared/schema.ts` - Drizzle ORM schema
- `drizzle.config.ts` - Drizzle configuration

#### Configuration Files
- `package.json` - Dependencies
- `tsconfig.json` - TypeScript config
- `vite.config.ts` - Vite build config
- `tailwind.config.ts` - Tailwind CSS config
- `postcss.config.js` - PostCSS config

## Key Features & Flows

### 1. Free Trial Flow
```
Landing Page → Character Creation → Photo Upload (optional) → 
Story Generation → Paywall → Checkout
```

### 2. Purchase Flow
```
Story Customization → Stripe Checkout → Payment Processing → 
Story Generation (Queue) → PDF Delivery → Email Notification
```

### 3. Story Generation Pipeline
```
1. Character Creation (LCE - Legendary Character Engine)
2. Story Text Generation (GPT-5-mini for premium)
3. Illustration Brief Generation
4. Image Generation (DALL-E 3, 5 images for paid, 1 for free)
5. Voice Narration (Optional, ElevenLabs)
6. PDF Assembly
```

### 4. Illustration System
- **Paid Stories**: 5 illustrations (cover, lifestyle, conflict, resolution, drift)
- **Free Samples**: 1 illustration (lifestyle)
- **Character Consistency**: Deterministic seeding using character ID
- **Image Quality**: DALL-E 3 HD (1024x1024)

## API Endpoints

### Public Endpoints
- `POST /api/story/start` - Start story generation
- `POST /api/checkout/session` - Create Stripe checkout
- `POST /webhook/stripe` - Stripe webhook
- `GET /api/story-orders/:id/status` - Check story status
- `GET /api/story-orders/:id/download` - Download PDF

### Admin Endpoints
- `POST /api/admin/login` - Admin authentication
- `GET /api/admin/story-debug` - Debug story generation
- `GET /api/admin/orders` - View all orders

## Database Tables (PostgreSQL)

### Core Tables
- `storyOrders` - Main order tracking
- `freeTrials` - Free sample tracking
- `users` - User accounts
- `newsletterSubscribers` - Email list
- `characterProfiles` - Saved characters
- `sessions` - User sessions

## Queue System (BullMQ + Redis)

### Queues
- `story-generate` - Story generation jobs
- `image-generate` - Image generation jobs
- `audio-generate` - Voice narration jobs

### Workers
- 2 concurrent story workers
- 3 concurrent image workers
- 2 concurrent audio workers

## Third-Party Integrations

### Stripe Configuration
- Product: "Personalized Bedtime Story"
- Single Story Price: $7 (price_1S0lwMPrRLuLK9cYGeOEyANZ)
- 3-Story Pack: $12 (price_1S0mPOPrRLuLK9cYPeToSC4k)
- Voice Add-on: Additional charge

### OpenAI Settings
- Story Generation: GPT-5-mini (fallback to GPT-4o)
- Image Generation: DALL-E 3 HD
- Cost: ~$0.08 per image, ~$0.01 per story

### ElevenLabs Voice Settings
- Model: eleven_multilingual_v2
- Voice: Professional narrator
- Format: MP3 audio

## Deployment Requirements

### Server Requirements
- Node.js 20+
- PostgreSQL database
- Redis for queues
- 2GB+ RAM recommended

### Environment Setup
1. Clone repository
2. Install dependencies: `npm install`
3. Set up PostgreSQL database
4. Configure all environment variables
5. Run migrations: `npm run db:push`
6. Start server: `npm run dev`

## Critical Implementation Details

### Character Consistency (LCE)
- Uses deterministic seeding: `hash(childName + orderId)`
- Visual descriptors stored and reused across images
- Character lock system ensures consistency

### Quality Validation
- Story length: 180-220 words (samples), 400-600 words (paid)
- Grade level checking (age-appropriate)
- Banned word filtering (no scary content)
- Automatic retry on quality failures

### PDF Generation
- Uses PDFKit library
- Embeds images directly
- Professional layout with margins
- Downloadable via signed URLs

### Security Features
- CSRF protection
- Rate limiting
- Secure session management
- Input validation with Zod
- SQL injection prevention via Drizzle ORM

## Testing Credentials

### Test Stripe Card
- Number: 4242 4242 4242 4242
- Expiry: Any future date
- CVC: Any 3 digits

### Admin Access
- Username: Set via ADMIN_USERNAME env
- Password: Set via ADMIN_PASSWORD_HASH env

## Common Issues & Solutions

1. **Image Generation Failures**: Check OpenAI API limits
2. **Queue Stalling**: Restart Redis connection
3. **PDF Generation Errors**: Verify image URLs are accessible
4. **Stripe Webhooks**: Ensure webhook secret is correct

## Support Files Included

- `TESTPLAN_STORY_VISUALS.md` - Testing scenarios
- `TESTPLAN_SAMPLE_IMAGE.md` - Image testing
- `prompts/` - All AI prompt templates
- `attached_assets/` - Static assets

## Replication Steps

1. **Setup Environment**
   ```bash
   # Install dependencies
   npm install
   
   # Setup database
   npm run db:push
   
   # Start development server
   npm run dev
   ```

2. **Configure Services**
   - Create Stripe account and products
   - Set up OpenAI API access
   - Configure PostgreSQL database
   - Set up Redis for queues

3. **Deploy**
   - Use any Node.js hosting (Vercel, Railway, etc.)
   - Ensure all environment variables are set
   - Configure domain and SSL

## Contact & Support

This export was created from the working production codebase of bedtimebyyou.com. 
All features have been tested and are functional as of the export date.

---

**Export Date**: January 2025
**Version**: 1.0.0
**Status**: Production-ready