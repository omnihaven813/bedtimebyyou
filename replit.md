# Starlight Stories - Personalized Bedtime Story Generator

## Overview

Starlight Stories is a premium full-stack web application that generates personalized bedtime stories for children using AI. Parents can purchase custom stories that feature their child's name, interests, preferred tone, and customizable story length (2-20 pages). The application integrates Stripe for payments and OpenAI for story generation, delivering illustrated PDF stories that can be downloaded instantly or printed at home.

The app follows a three-step user journey: Free illustrated trial → Stripe checkout → story customization form → multi-page story generation with illustrations. Stories are personalized using GPT-4o and include beautiful AI-generated illustrations every 2 pages, creating a true picture book experience that rivals traditional children's books.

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
- **Flow**: Checkout sessions with support for base story ($7) and upsells (illustration +$3, 3-story pack $12)
- **Webhooks**: Session-based order tracking linked to story generation

### AI Integration
- **Story Generation**: OpenAI GPT-4 API with carefully crafted prompts for age-appropriate, educational bedtime stories (600-800 words)
- **Image Generation**: OpenAI DALL-E for optional illustrated covers with child-friendly Pixar-style artwork
- **Content Safety**: Built-in prompting ensures no scary content and includes gentle life lessons

### Database Schema
- **Users Table**: Basic user authentication structure (prepared but not actively used)
- **Story Orders Table**: Comprehensive order tracking with fields for customer details, story preferences, generated content, and processing status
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

### Build and Development
- **Vite**: Frontend build tool and development server
- **esbuild**: Fast TypeScript compilation for production builds
- **PostCSS**: CSS processing with Tailwind and Autoprefixer
- **TypeScript**: Static type checking across the entire stack