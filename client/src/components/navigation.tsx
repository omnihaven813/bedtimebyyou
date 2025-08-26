import { Link, useLocation } from "wouter";
import { Home, ArrowLeft, SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Navigation() {
  const [location] = useLocation();

  const getBackPath = () => {
    switch (location) {
      case "/free-trial":
      case "/checkout":
        return "/";
      case "/trial-preview":
        return "/free-trial";
      case "/story-form":
        return "/checkout";
      case "/download":
        return "/story-form";
      default:
        return "/";
    }
  };

  const showBackButton = location !== "/";
  const showHomeButton = location !== "/" && !location.startsWith("/download");

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-black/20 backdrop-blur-md border-b border-white/10">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {showBackButton && (
              <Link href={getBackPath()}>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="text-white hover:bg-white/10 transition-all duration-200"
                  data-testid="nav-back-button"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
              </Link>
            )}
            
            <Link href="/" className="flex items-center gap-2 text-white font-bold text-xl">
              <SparklesIcon className="w-6 h-6 text-purple-400" />
              Starlight Stories
            </Link>

            {/* Navigation Menu for main pages */}
            {location === "/" && (
              <div className="hidden md:flex items-center gap-4 ml-8">
                <Link href="/voice-cloning">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-white hover:bg-white/10 transition-all duration-200"
                    data-testid="nav-voice-cloning"
                  >
                    Voice Cloning
                  </Button>
                </Link>
                <Link href="/collections">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-white hover:bg-white/10 transition-all duration-200"
                    data-testid="nav-collections"
                  >
                    Collections
                  </Button>
                </Link>
                <Link href="/achievements">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-white hover:bg-white/10 transition-all duration-200"
                    data-testid="nav-achievements"
                  >
                    Achievements
                  </Button>
                </Link>
              </div>
            )}
          </div>

          {showHomeButton && (
            <Link href="/">
              <Button 
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 transition-all duration-200"
                data-testid="nav-home-button"
              >
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}