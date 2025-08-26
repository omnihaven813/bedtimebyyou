import { useLocation } from "wouter";
import { SparklesIcon, PlayCircle, Stars, Heart, Zap, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImage from "@assets/generated_images/Pixar_children_storytelling_scene_8927cf13.png";
import readingMagic from "@assets/generated_images/Parent_child_reading_magic_bf7b1f53.png";
import adventureCharacters from "@assets/generated_images/Adventure_character_showcase_trio_fa33f470.png";

export default function HeroSection() {
  const [, setLocation] = useLocation();

  return (
    <>
      {/* Mobile-Optimized Hero Section */}
      <section className="relative min-h-screen flex items-center pt-16 md:pt-20 overflow-hidden" data-testid="hero-section">
        {/* Background with floating elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-pink-800/20 to-blue-900/30">
          <div className="absolute top-20 left-4 md:left-10 w-3 h-3 md:w-4 md:h-4 bg-yellow-300 rounded-full animate-pulse opacity-60"></div>
          <div className="absolute top-32 md:top-40 right-4 md:right-20 w-4 h-4 md:w-6 md:h-6 bg-purple-400 rounded-full animate-bounce opacity-50"></div>
          <div className="absolute bottom-40 left-4 md:left-20 w-2 h-2 md:w-3 md:h-3 bg-pink-300 rounded-full animate-pulse opacity-70"></div>
          <div className="absolute bottom-20 right-8 md:right-40 w-3 h-3 md:w-5 md:h-5 bg-blue-300 rounded-full animate-bounce opacity-60"></div>
        </div>

        <div className="container mx-auto px-4 grid lg:grid-cols-2 gap-8 md:gap-12 items-center relative z-10">
          {/* Mobile-Optimized Left Content */}
          <div className="text-center lg:text-left space-y-6 md:space-y-8">
            <div className="space-y-3 md:space-y-4">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 px-3 py-2 md:px-4 md:py-2 rounded-full border border-purple-500/30 backdrop-blur-sm">
                <Stars className="w-3 h-3 md:w-4 md:h-4 text-yellow-400" />
                <span className="text-xs md:text-sm text-purple-200 font-medium">AI-Powered Personalized Stories</span>
              </div>
              
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight px-2" data-testid="hero-title">
                <span className="gradient-text">Bedtime Stories</span>
                <br />
                <span className="text-white">Made Just for</span>
                <br />
                <span className="text-purple-300">Your Child</span>
              </h1>
              
              <p className="text-base md:text-xl text-white/80 max-w-lg mx-auto lg:mx-0 leading-relaxed px-2" data-testid="hero-subtitle">
                Create magical, personalized bedtime stories featuring your child as the hero. 
                With AI voices, interactive adventures, and beautiful illustrations.
              </p>
            </div>

            {/* Mobile-Optimized Hero Features */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4 text-left px-2">
              <div className="flex items-center gap-2 md:gap-3 bg-white/5 backdrop-blur-sm rounded-lg p-2 md:p-3 border border-white/10">
                <div className="w-7 h-7 md:w-8 md:h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-sm">
                  🎨
                </div>
                <div>
                  <div className="text-white font-medium text-xs md:text-sm">Pixar-Style Art</div>
                  <div className="text-white/60 text-xs">Beautiful illustrations</div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 md:gap-3 bg-white/5 backdrop-blur-sm rounded-lg p-2 md:p-3 border border-white/10">
                <div className="w-7 h-7 md:w-8 md:h-8 bg-gradient-to-r from-blue-500 to-teal-500 rounded-full flex items-center justify-center text-sm">
                  🎧
                </div>
                <div>
                  <div className="text-white font-medium text-xs md:text-sm">AI Voice Cloning</div>
                  <div className="text-white/60 text-xs">Parent or character voices</div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 md:gap-3 bg-white/5 backdrop-blur-sm rounded-lg p-2 md:p-3 border border-white/10">
                <div className="w-7 h-7 md:w-8 md:h-8 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center text-sm">
                  🎮
                </div>
                <div>
                  <div className="text-white font-medium text-xs md:text-sm">Interactive Stories</div>
                  <div className="text-white/60 text-xs">Choose your adventure</div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 md:gap-3 bg-white/5 backdrop-blur-sm rounded-lg p-2 md:p-3 border border-white/10">
                <div className="w-7 h-7 md:w-8 md:h-8 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center text-sm">
                  👨‍👩‍👧‍👦
                </div>
                <div>
                  <div className="text-white font-medium text-xs md:text-sm">Family Stories</div>
                  <div className="text-white/60 text-xs">Include siblings & pets</div>
                </div>
              </div>
            </div>

            {/* Mobile-Optimized CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center lg:justify-start px-2">
              <Button
                onClick={() => setLocation("/free-trial")}
                className="btn-primary text-sm md:text-lg px-6 py-3 md:px-8 md:py-4 h-auto"
                data-testid="hero-cta-trial"
              >
                <PlayCircle className="w-4 h-4 md:w-6 md:h-6 mr-2" />
                Try Free Sample
              </Button>
              
              <Button
                onClick={() => setLocation("/checkout")}
                variant="outline"
                className="text-sm md:text-lg px-6 py-3 md:px-8 md:py-4 h-auto bg-white/10 border-white/20 text-white hover:bg-white/20 backdrop-blur-sm"
                data-testid="hero-cta-buy"
              >
                <Heart className="w-4 h-4 md:w-5 md:h-5 mr-2 text-red-400" />
                Create Story - $7
              </Button>
            </div>

            {/* Social Proof */}
            <div className="text-center lg:text-left">
              <div className="flex items-center justify-center lg:justify-start gap-2 text-yellow-400 mb-2">
                {[...Array(5)].map((_, i) => (
                  <Stars key={i} className="w-4 h-4 fill-current" />
                ))}
                <span className="text-white/80 ml-2 text-sm">4.9/5 from 10,000+ parents</span>
              </div>
              <p className="text-white/60 text-sm">
                "My daughter asks for her personalized story every single night!" - Sarah M.
              </p>
            </div>
          </div>

          {/* Right Hero Image */}
          <div className="relative">
            <div className="relative rounded-3xl overflow-hidden card-glow">
              <img 
                src={heroImage} 
                alt="Children enjoying magical bedtime stories under starlit sky"
                className="w-full h-auto rounded-3xl shadow-2xl"
                data-testid="hero-image"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-purple-900/20 to-transparent rounded-3xl"></div>
            </div>
            
            {/* Floating elements around image */}
            <div className="absolute -top-4 -right-4 w-16 h-16 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center animate-bounce shadow-lg">
              <SparklesIcon className="w-8 h-8 text-white" />
            </div>
            <div className="absolute -bottom-4 -left-4 w-12 h-12 bg-gradient-to-r from-pink-500 to-purple-500 rounded-full flex items-center justify-center animate-pulse shadow-lg">
              <Heart className="w-6 h-6 text-white" />
            </div>
          </div>
        </div>
      </section>

      {/* Character Showcase Section */}
      <section className="py-20 bg-gradient-to-r from-purple-500/10 to-pink-500/10" data-testid="character-showcase">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold mb-4 text-white">
              Your Child Becomes the <span className="gradient-text">Hero</span>
            </h2>
            <p className="text-white/80 text-lg max-w-2xl mx-auto">
              Choose from endless adventures, educational themes, and interactive experiences. 
              Every story is uniquely crafted for your child's interests and imagination.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="order-2 md:order-1">
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center flex-shrink-0">
                    🌟
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Endless Adventures</h3>
                    <p className="text-white/70">From magical forests to space exploration, science labs to fairy kingdoms.</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                    🎓
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Educational Themes</h3>
                    <p className="text-white/70">Learn math, science, and life lessons through engaging storytelling.</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full flex items-center justify-center flex-shrink-0">
                    👨‍👩‍👧‍👦
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white mb-2">Family Integration</h3>
                    <p className="text-white/70">Include siblings, pets, and family members in the magical adventures.</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="order-1 md:order-2">
              <div className="relative">
                <img 
                  src={adventureCharacters} 
                  alt="Diverse children in different adventure scenarios"
                  className="w-full h-auto rounded-2xl shadow-2xl card-glow"
                  data-testid="character-showcase-image"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-purple-900/20 to-transparent rounded-2xl"></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reading Magic Section */}
      <section className="py-20" data-testid="reading-magic">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="relative">
                <img 
                  src={readingMagic} 
                  alt="Parent and child reading together with magical character coming to life"
                  className="w-full h-auto rounded-2xl shadow-2xl card-glow"
                  data-testid="reading-magic-image"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-blue-900/20 to-transparent rounded-2xl"></div>
                
                {/* Floating magic elements */}
                <div className="absolute top-4 right-4 w-8 h-8 bg-yellow-400 rounded-full animate-pulse opacity-80"></div>
                <div className="absolute bottom-8 left-4 w-6 h-6 bg-pink-400 rounded-full animate-bounce opacity-70"></div>
              </div>
            </div>
            
            <div className="space-y-6">
              <h2 className="text-4xl font-bold text-white">
                Stories That Come to <span className="gradient-text">Life</span>
              </h2>
              <p className="text-white/80 text-lg">
                Watch your child's imagination soar as they see themselves in magical adventures, 
                complete with professional voice narration and stunning illustrations.
              </p>
              
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Zap className="w-6 h-6 text-yellow-400" />
                  <span className="text-white">Instant PDF download & printing</span>
                </div>
                <div className="flex items-center gap-3">
                  <BookOpen className="w-6 h-6 text-green-400" />
                  <span className="text-white">Multi-page picture book format</span>
                </div>
                <div className="flex items-center gap-3">
                  <Heart className="w-6 h-6 text-red-400" />
                  <span className="text-white">Builds confidence & self-esteem</span>
                </div>
              </div>
              
              <div className="pt-4">
                <Button
                  onClick={() => setLocation("/collections")}
                  className="btn-secondary text-lg px-8 py-4 h-auto"
                  data-testid="collections-cta"
                >
                  <BookOpen className="w-6 h-6 mr-2" />
                  Browse Story Collections
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}