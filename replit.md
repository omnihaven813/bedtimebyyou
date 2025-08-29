## Bedtime by You - Personalized Bedtime Story Generator

### Recent Status Update (August 29, 2025)
**PREMIUM PROSE + CONSISTENT VISUALS STACK COMPLETED**
- ✅ **GPT-5 Model Routing**: Updated to use gpt-5-mini for all premium content (samples, paid stories, previews) with environment-controlled defaults
- ✅ **Template System**: Created comprehensive prompt system with `/prompts/story/system.md`, `user_oneoff.md`, `user_episode.md` for master children's author quality
- ✅ **Enhanced Quality Validation**: Added conflict detection with safe conflict keywords, comprehensive scoring (0-100), and automatic retry logic for quality assurance
- ✅ **5-Image Generation System**: Implemented lifestyle Pixar illustrations with role-based prompts (cover, lifestyle, conflict, resolution, drift) for $7 stories
- ✅ **Visual Descriptor Consistency**: Store and reuse character descriptors across story text and image generation for perfect consistency
- ✅ **Free Sample Optimization**: 180-220 word teasers using GPT-5 prose with natural visual integration and safe conflicts
- ✅ **Admin Debug Endpoints**: Created `/admin/story-debug` and `/admin/image-prompt-preview` for comprehensive analysis and debugging
- ✅ **Comprehensive Test Plan**: Created `TESTPLAN_STORY_VISUALS.md` with detailed scenarios for premium prose and image generation testing

**PHOTO UPLOAD CHARACTER CONSISTENCY FIX COMPLETED**
- ✅ **Photo Upload Fixed**: Multipart form data properly handled for image uploads
- ✅ **Character Data Flow**: Visual descriptor, character seed, and descriptor JSON now passed from photo upload through story generation
- ✅ **Component Updates**: PhotoUpload, CharacterCustomization, and FreeTrial components updated to handle full character data
- ✅ **Backend Consistency**: Free trial generation now uses exact character data from photo upload for story and illustration
- ✅ **Schema Updates**: Added visualDescriptor, characterSeed, descriptorJson to freeTrialSchema for data persistence
- ✅ **Prompt Enhancement**: Image prompts now include strong character matching directives and consistency seeds

**FREE SAMPLE IMAGE CONSISTENCY COMPLETED**
- ✅ **Character Consistency**: Sample illustrations now use same visual descriptor as story text
- ✅ **Data Persistence**: Saves visualDescriptor, descriptorJson, avatarUrl for character reuse
- ✅ **Smart Image Prompts**: Created `/lib/sample_image_prompt.ts` with scene extraction and style seed
- ✅ **Deterministic Seeding**: Consistent character generation using child name + orderId hash
- ✅ **Admin Debug Endpoint**: `/api/admin/sample-debug` shows visual descriptors and image metrics
- ✅ **Test Documentation**: Complete TESTPLAN_SAMPLE_IMAGE.md with 7 test scenarios

**FREE SAMPLE VISUAL DESCRIPTOR ENHANCEMENT COMPLETED**
- ✅ **Visual Descriptor Integration**: Free samples incorporate appearance traits or avatar descriptors
- ✅ **Quality Enforcement**: Automatic validation ensures ≥2 visual mentions with retry mechanism
- ✅ **Pixar Tone & Length**: Enforced 180-220 word teaser length with age-appropriate vocabulary
- ✅ **Backend Enhancement**: Story prompts include Character Visuals section with natural weaving
- ✅ **Quality Module**: Created `/lib/quality.ts` with visualMentionCount and validateSampleQuality

### Overview
Bedtime by You is a premium full-stack web application that generates personalized, illustrated bedtime stories for children using AI. It allows parents to purchase custom stories featuring their child's name, interests, and preferred tone, with customizable lengths (2-20 pages). The application integrates Stripe for payments and OpenAI for story and image generation, delivering downloadable or printable PDF stories. It offers single stories, multi-story packs, and unlimited monthly subscriptions, focusing on user journey from free trial to personalized story creation and delivery. The project aims to provide high-quality, personalized children's content, with ongoing enhancements in character consistency, photo-to-Pixar conversion, and robust security features.

### User Preferences
Preferred communication style: Simple, everyday language.

### System Architecture
#### UI/UX Design
The application uses React with TypeScript, Radix UI components, and shadcn/ui for a modern interface. Styling is managed with Tailwind CSS and custom CSS variables, featuring a dark magical theme with gradient accents. Wouter handles client-side routing, and React Hook Form with Zod provides robust form validation. Comprehensive SEO is implemented with meta tags, Open Graph, and structured data, focusing on keywords like "personalized bedtime stories" and "AI children stories."

#### Technical Implementation
The frontend is built with Vite, and the backend runs on Node.js with Express.js and TypeScript. A PostgreSQL database with Drizzle ORM ensures type-safe database operations. PDFKit is used for generating story PDFs. Key features include a robust authentication system with guest access and magic links, an episodic content engine for adventure series, and a secure token system. Image processing involves WebP conversion, upscaling, and alt-text generation via the Sharp library. An achievement system with badges and user stats is planned for gamification.

#### Feature Specifications
- **Story Customization**: Parents can specify child's name, interests, tone, and story length.
- **Story Collections**: An enhanced system with detailed previews and direct story creation for paid users.
- **Story Rewriting**: AI-powered story modification based on user feedback.
- **Photo-to-Pixar Pipeline**: Advanced character conversion with GPT-4V analysis, deterministic seeding for character consistency, and style consistency across episodes.
- **Content Safety**: Prompts ensure no scary content and include gentle life lessons.
- **Privacy Compliance**: Features include clear privacy disclosures, user data deletion options, and GDPR compliance.

#### System Design Choices
- **Frontend Framework**: React with TypeScript.
- **Backend Language/Runtime**: Node.js with Express.js and TypeScript.
- **Database**: PostgreSQL with Drizzle ORM.
- **API Pattern**: RESTful endpoints.
- **Payment Gateway**: Stripe.
- **AI Integration**: OpenAI (GPT-4o for story generation, DALL-E 3 for image generation, TTS for voice narration).
- **Security**: Secure cookie-based admin login, rate limiting, CSRF protection, signed URLs for secure storage, and robust upload validation.
- **Scalability**: Designed for episodic content, character consistency across series, and robust handling of image and story generation.

### External Dependencies
#### Core Services
- **Neon Database**: PostgreSQL hosting.
- **Stripe**: Payment processing and checkout.
- **OpenAI**: GPT-4o (story generation), DALL-E 3 (image generation), TTS (voice narration).

#### UI and Styling
- **Radix UI**: Accessible component primitives.
- **Tailwind CSS**: Utility-first styling.
- **Google Fonts**: Typography.
- **Lucide React**: Icon library.

#### Development Tools
- **Drizzle ORM**: Type-safe database queries.
- **Zod**: Runtime type validation.
- **React Hook Form**: Form state management.
- **TanStack Query**: Server state management.
- **Wouter**: Lightweight client-side routing.
- **PDFKit**: PDF generation.

#### Analytics & Marketing Tools
- **Google Analytics 4**: Conversion funnel tracking.
- **Meta Pixel**: Advertising optimization.

#### Build and Development
- **Vite**: Frontend build tool.
- **esbuild**: Fast TypeScript compilation.
- **PostCSS**: CSS processing.
- **TypeScript**: Static type checking.