# Bedtime by You - Personalized Bedtime Story Generator

## Overview

Bedtime by You is a premium full-stack web application that generates personalized bedtime stories for children using AI. Parents can purchase custom stories that feature their child's name, interests, preferred tone, and customizable story length (2-20 pages). The application integrates Stripe for payments and OpenAI for story generation, delivering illustrated PDF stories that can be downloaded instantly or printed at home.

The app offers multiple story formats: single illustrated stories ($7), 3-story adventure packs ($12), and unlimited monthly subscriptions ($19.99). The unlimited subscription provides unlimited story creation, ongoing adventures, voice narration, and premium support with direct Stripe payment integration.

Key features include enhanced story collections system with detailed previews, story rewriting capabilities, subscription integration, and comprehensive story creation flows. The collections section showcases story variety with rich previews and enables direct story creation for paid users and subscribers. The app follows a user journey: Free trial → collections preview → subscription/purchase → story customization → generation → viewing/rewriting.

### Recent Status Update (August 28, 2025)
**ADMIN AUTHENTICATION SYSTEM COMPLETED**
- ✅ **Cookie-Based Login**: Secure web-based admin login with session management and 7-day cookie expiration
- ✅ **Rate Limiting**: Protection against brute force with 10 attempts per 15 minutes per IP address
- ✅ **Multiple Auth Methods**: Support for cookies (primary), headers (API), and query params (dev only)
- ✅ **Security Features**: CSRF protection, secure cookies, audit logging, token rotation capability
- ✅ **Comprehensive Admin Routes**: Login/logout pages, protected admin endpoints with consistent middleware
- ✅ **Debug Tools**: Development-only debug headers endpoint for authentication troubleshooting
- ✅ **Documentation**: Complete ADMIN_README.md with setup instructions and best practices
- ✅ **Eliminated Postman**: All admin functionality accessible via web interface with cookie authentication

**Previous Week 2: PHOTO→PIXAR QUALITY ENHANCEMENT COMPLETED**
- ✅ **NLP Descriptor Extraction**: Structured visual descriptors with confidence scores via GPT-4 Vision
- ✅ **Visual Similarity Scoring**: 512-D embeddings with cosine similarity (0.86 threshold) for consistency
- ✅ **Smart Retry Policy**: Automatic retry with targeted modifiers when quality metrics fail
- ✅ **Quality Metrics**: Face confidence (≥0.75), background clutter (≤0.4), similarity scoring
- ✅ **Admin QA Views**: `/admin/similarity` for monitoring, `/admin/descriptor` for management
- ✅ **Database Schema**: Added visual_descriptor, descriptor_json, avatar_embedding to series_bible
- ✅ **Episode Tracking**: image_embedding and image_quality fields for per-episode metrics
- ✅ **Production Ready**: All modules in `/lib` with proper error handling and fallbacks

**Previous Week 1: PHOTO UPLOAD SECURITY HARDENING COMPLETED**
- ✅ **Upload Validation System**: 10MB file size limit, MIME type validation (image/jpeg, image/png, image/webp), filename sanitization
- ✅ **Secure Storage Architecture**: Private Google Cloud Storage bucket with signed URLs (5-minute TTL)
- ✅ **Optimized Delivery**: WebP conversion with 7-day cache headers and security headers (X-Content-Type-Options, ETag)
- ✅ **Comprehensive Test Suite**: Security validation tests for file size, MIME types, signed URL expiry verification
- ✅ **Enhanced Admin Tools**: Real monitoring with signed URL expiry tracking and cache header optimization
- ✅ **Production Architecture**: `server/imageUpload.ts`, `server/objectStorage.ts`, secure multipart upload endpoint
- ✅ **API Security**: Replaced base64 uploads with secure multipart form-data, proper error handling with security codes

**Previous: PRIVACY COMPLIANCE & DATA PROTECTION COMPLETED**
- ✅ **Privacy Disclosure UI**: Added privacy disclosure component in photo upload flow with clear data usage information
- ✅ **Enhanced Privacy Policy**: Updated privacy policy with comprehensive photo upload, voice cloning, and data retention details
- ✅ **User Data Deletion**: Implemented "Delete My Data" feature in account settings with confirmation dialog
- ✅ **Data Retention Policy**: Automated 30-day deletion for raw uploads (configurable via `RAW_RETENTION_DAYS`)
- ✅ **Account Deletion API**: Added `/api/user/delete-account` endpoint for complete data removal
- ✅ **Email Confirmations**: Account deletion confirmation emails via SendGrid integration
- ✅ **GDPR Compliance**: Full data portability and right-to-be-forgotten implementation
- ✅ **Transparency Features**: Clear retention status and deletion options for all user data types

**PHOTO→PIXAR PIPELINE ENHANCEMENT COMPLETED**
- ✅ **Style Consistency**: Added `/prompts/image/style_seed.md` with premium Pixar aesthetic guidelines
- ✅ **Character Descriptors**: Structured extraction system (`characterUtils.ts`) for consistent character features
- ✅ **Deterministic Seeding**: User/series-specific seeds for character consistency across episodes
- ✅ **Enhanced Database**: Added `seriesBible`, `imageGenerations`, and `characterDescriptors` tables
- ✅ **Image Post-Processing**: WebP conversion, 2x upscaling, and alt-text generation via Sharp library
- ✅ **Quality Assurance**: Confidence scoring with automatic retry mechanism for low-quality generations
- ✅ **Admin Monitoring**: `/admin/image-events` endpoint for generation metrics and cost tracking
- ✅ **Test Documentation**: Complete `TESTPLAN_AVATAR.md` and `AVATAR_AUDIT.md` with production readiness
- ✅ **Environment Controls**: Feature flags for upscaling (`ENABLE_UPSCALE`), quality checks, and retries
- ✅ **Backward Compatibility**: All existing endpoints unchanged, new features guarded by environment flags

**Previous Status (August 27, 2025):**
- ✅ **Referral System**: Database schema, tracking, webhook integration, admin dashboard, and rewards
- ✅ **Analytics Integration**: GA4 + Meta Pixel with comprehensive funnel tracking and debug tools
- ✅ **Free Sample Flow**: Stripe promotion codes with post-purchase upsell system

**Previous functionality maintained:**
- ✅ **Comprehensive Authentication & Email System**: Guest access, magic links, SendGrid integration
- ✅ **Professional Email Templates**: 4 branded templates with webhook integration and admin endpoints
- ✅ **Episodic Content Engine**: 30-day adventure series with daily episode generation
- ✅ **Secure Token System**: Access token authentication and database expansion

**Previous functionality maintained:**
- ✅ OpenAI integration working perfectly - generating personalized stories with DALL-E illustrations
- ✅ Free trial system operational with proper story generation and character customization
- ✅ Stripe payment integration functional for all pricing tiers (single, pack, unlimited subscription)  
- ✅ Complete customer flow: Trial generation → Payment checkout → **Payment verification** → Story customization → Final delivery

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **Routing**: Wouter for client-side routing with a simple Switch/Route pattern
- **UI Library**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with custom CSS variables for theming, featuring a dark magical theme with gradient accents
- **State Management**: TanStack Query for server state management
- **Form Handling**: React Hook Form with Zod validation for type-safe form schemas
- **SEO**: Comprehensive SEO implementation with meta tags, Open Graph, structured data, and semantic HTML

### Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Language**: TypeScript with ES modules
- **API Pattern**: RESTful endpoints under `/api` prefix
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Session Storage**: In-memory storage with interface for future database migration
- **File Generation**: PDFKit for creating downloadable story PDFs

### Payment Processing
- **Provider**: Stripe integration for secure payment processing
- **Pricing Tiers**: 
  - Single Story: $7 (base) + $3 (illustration)
  - 3-Story Pack: $12 + $3 (illustrations)
  - Unlimited Monthly: $19.99 (unlimited stories with ongoing adventures)
- **Flow**: Checkout sessions with dynamic pricing based on story type and features
- **Webhooks**: Session-based order tracking linked to story generation

### AI Integration
- **Story Generation**: OpenAI GPT-4o API with enhanced prompts supporting single stories, educational themes, interactive elements, and monthly adventure series with cliffhanger continuations
- **Photo→Pixar Pipeline**: Advanced character conversion with GPT-4V analysis, deterministic seeding, and style consistency across episodes
- **Image Generation**: OpenAI DALL-E 3 with premium prompts, quality checks, WebP optimization, and 2x upscaling capabilities
- **Character Consistency**: Structured descriptor extraction and series bible storage for consistent character appearance
- **Voice Generation**: OpenAI TTS for audio narration with multiple voice options
- **Story Rewriting**: AI-powered story modification based on user feedback and specific instructions
- **Content Safety**: Built-in prompting ensures no scary content and includes gentle life lessons

### Database Schema
- **Users Table**: Basic user authentication structure with Supabase integration and guest access support
- **Story Orders Table**: Comprehensive order tracking with fields for customer details, story preferences, generated content, processing status, collection integration, subscription support, character descriptors, and deterministic seeds
- **Series Bible Table**: Character consistency data with visual descriptors, personality traits, and generation settings
- **Image Generations Table**: Comprehensive tracking of photo conversions with quality metrics, costs, and processing details
- **Character Descriptors Table**: Reusable character data for consistent appearance across episodes and series
- **Achievement System**: Badges, user achievements, and user stats tables for gamification
- **Voice Clones Table**: Custom voice cloning data and processing status
- **Status Tracking**: Order progression through pending → processing → completed → failed states

### Development Workflow
- **Build Process**: Vite for frontend bundling, esbuild for server compilation
- **Development Server**: Hot module replacement with Vite middleware integration
- **Database Migrations**: Drizzle Kit for schema management and database synchronization
- **Environment**: Replit-optimized with development overlays and error handling

### SEO & Performance Optimization
- **Meta Tags**: Complete title, description, keywords, and canonical URL setup
- **Open Graph**: Facebook and Twitter social media optimization
- **Structured Data**: Schema.org JSON-LD for search engine rich snippets
- **Technical SEO**: Robots.txt, sitemap.xml, favicon, and semantic HTML markup
- **Target Keywords**: "personalized bedtime stories", "AI children stories", "custom bedtime books", "AI story generator"
- **Content Strategy**: Educational content focus with family-friendly messaging

## External Dependencies

### Core Services
- **Neon Database**: PostgreSQL hosting with serverless driver
- **Stripe**: Payment processing and checkout sessions
- **OpenAI**: GPT-4 for story generation and DALL-E for image creation

### UI and Styling
- **Radix UI**: Accessible component primitives for complex UI patterns
- **Tailwind CSS**: Utility-first styling with custom design system
- **Google Fonts**: Inter font family for consistent typography
- **Lucide React**: Icon library for consistent iconography

### Development Tools
- **Drizzle ORM**: Type-safe database queries and migrations
- **Zod**: Runtime type validation for API endpoints and forms
- **React Hook Form**: Form state management with validation
- **TanStack Query**: Server state management and caching
- **Wouter**: Lightweight client-side routing
- **PDFKit**: PDF generation for story downloads

### Analytics & Marketing Tools
- **Google Analytics 4**: Conversion funnel tracking with page views, leads, and purchases
- **Meta Pixel**: Facebook/Instagram advertising optimization and audience building
- **Event Tracking**: Client-side event firing with server-side webhook integration
- **Admin Debug**: Ring buffer analytics dump for marketing team verification

### Build and Development
- **Vite**: Frontend build tool and development server
- **esbuild**: Fast TypeScript compilation for production builds
- **PostCSS**: CSS processing with Tailwind and Autoprefixer
- **TypeScript**: Static type checking across the entire stack