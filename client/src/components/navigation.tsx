import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { BillingPortalButton } from "@/components/billing-portal-button";
import { 
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, User, LogOut, BookOpen, Sparkles, Crown, Trophy } from "lucide-react";

export default function Navigation() {
  const [location, setLocation] = useLocation();
  const { user, signOut, isAuthenticated, authEnabled } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    // Check subscription status
    const checkSubscription = async () => {
      try {
        const response = await fetch('/api/me');
        const { subscribed } = await response.json();
        setIsSubscribed(subscribed);
      } catch (e) {
        console.error('Failed to check subscription:', e);
      }
    };
    checkSubscription();
  }, []);

  const handleAuthAction = () => {
    if (isAuthenticated) {
      signOut();
    } else {
      setLocation("/library");
    }
  };

  const isActive = (path: string) => location === path || location.startsWith(path);

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/95 backdrop-blur-sm border-b border-white/10">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-bold text-white hidden sm:block">
                Bedtime by You
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-8">
              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger className="bg-transparent text-white hover:text-purple-300">
                      Stories
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="grid w-[400px] gap-3 p-4">
                        <NavigationMenuLink asChild>
                          <Link
                            href="/library"
                            className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                          >
                            <div className="text-sm font-medium leading-none">My Library</div>
                            <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                              View your personalized bedtime stories
                            </p>
                          </Link>
                        </NavigationMenuLink>
                        <NavigationMenuLink asChild>
                          <Link
                            href="/collections"
                            className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                          >
                            <div className="text-sm font-medium leading-none">Story Collections</div>
                            <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                              Browse themed story collections and previews
                            </p>
                          </Link>
                        </NavigationMenuLink>
                        <NavigationMenuLink asChild>
                          <Link
                            href="/story-form"
                            className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                          >
                            <div className="text-sm font-medium leading-none">Create Story</div>
                            <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                              Generate a personalized bedtime story
                            </p>
                          </Link>
                        </NavigationMenuLink>
                        <NavigationMenuLink asChild>
                          <Link
                            href="/unlimited-stories"
                            className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                          >
                            <div className="text-sm font-medium leading-none">Unlimited Stories</div>
                            <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                              Monthly subscription for unlimited stories
                            </p>
                          </Link>
                        </NavigationMenuLink>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>

                  <NavigationMenuItem>
                    <NavigationMenuTrigger className="bg-transparent text-white hover:text-purple-300">
                      Premium
                    </NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="grid w-[400px] gap-3 p-4">
                        <NavigationMenuLink asChild>
                          <Link
                            href="/voice-cloning"
                            className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                          >
                            <div className="text-sm font-medium leading-none">Voice Cloning</div>
                            <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                              Clone your voice for personalized narration
                            </p>
                          </Link>
                        </NavigationMenuLink>
                        <NavigationMenuLink asChild>
                          <Link
                            href="/achievements"
                            className="block select-none space-y-1 rounded-md p-3 leading-none no-underline outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground"
                          >
                            <div className="text-sm font-medium leading-none">Achievements</div>
                            <p className="line-clamp-2 text-sm leading-snug text-muted-foreground">
                              Unlock badges and track reading progress
                            </p>
                          </Link>
                        </NavigationMenuLink>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>

              <Link 
                href="/checkout" 
                className={`text-sm font-medium transition-colors ${
                  isActive("/checkout") ? "text-purple-300" : "text-white hover:text-purple-300"
                }`}
              >
                Pricing
              </Link>
              
              {isSubscribed && (
                <>
                  <Link 
                    href="/create-story" 
                    className={`text-sm font-medium transition-colors ${
                      isActive("/create-story") ? "text-purple-300" : "text-white hover:text-purple-300"
                    }`}
                  >
                    Create Story
                  </Link>
                  <BillingPortalButton />
                </>
              )}
            </div>

            {/* Auth Button & Mobile Menu */}
            <div className="flex items-center space-x-4">
              {/* Desktop Auth Button */}
              <div className="hidden md:flex items-center space-x-2">
                <Button
                  onClick={() => setLocation('/account')}
                  variant="outline"
                  size="sm"
                  className="border-white/20 text-white hover:bg-white/10"
                  data-testid="button-account"
                >
                  <User className="w-4 h-4 mr-2" />
                  Account
                </Button>
              </div>

              {/* Mobile Menu */}
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild className="md:hidden">
                  <Button variant="ghost" size="sm" className="text-white">
                    <Menu className="w-5 h-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="bg-slate-900 border-white/20">
                  <div className="flex flex-col space-y-6 mt-8">
                    <Link 
                      href="/account"
                      className="text-white/80 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-white/10 border border-white/20 flex items-center"
                      data-testid="nav-account-mobile"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <User className="w-4 h-4 mr-2" />
                      My Account
                    </Link>
                    
                    <div className="space-y-4">
                      <h3 className="text-white font-medium">Stories</h3>
                      <div className="space-y-3 ml-4">
                        <Link
                          href="/library"
                          className="block text-white/80 hover:text-purple-300 transition-colors"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          My Library
                        </Link>
                        <Link
                          href="/collections"
                          className="block text-white/80 hover:text-purple-300 transition-colors"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Story Collections
                        </Link>
                        <Link
                          href="/story-form"
                          className="block text-white/80 hover:text-purple-300 transition-colors"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Create Story
                        </Link>
                        <Link
                          href="/unlimited-stories"
                          className="block text-white/80 hover:text-purple-300 transition-colors"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Unlimited Stories
                        </Link>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-white font-medium">Premium</h3>
                      <div className="space-y-3 ml-4">
                        <Link
                          href="/voice-cloning"
                          className="block text-white/80 hover:text-purple-300 transition-colors"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Voice Cloning
                        </Link>
                        <Link
                          href="/achievements"
                          className="block text-white/80 hover:text-purple-300 transition-colors"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Achievements
                        </Link>
                      </div>
                    </div>

                    <Link
                      href="/checkout"
                      className="block text-white/80 hover:text-purple-300 transition-colors"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Pricing
                    </Link>
                    
                    {isSubscribed && (
                      <>
                        <Link
                          href="/create-story"
                          className="block text-white/80 hover:text-purple-300 transition-colors"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          Create Story
                        </Link>
                        <div className="px-3">
                          <BillingPortalButton />
                        </div>
                      </>
                    )}

                    <div className="border-t border-white/10 pt-6">
                      <Button
                        onClick={() => {
                          handleAuthAction();
                          setIsMobileMenuOpen(false);
                        }}
                        variant={isAuthenticated ? "outline" : "default"}
                        className={`w-full ${isAuthenticated ? "border-white/20 text-white hover:bg-white/10" : "btn-primary"}`}
                        data-testid={isAuthenticated ? "button-logout-mobile" : "button-login-mobile"}
                      >
                        {isAuthenticated ? (
                          <>
                            <LogOut className="w-4 h-4 mr-2" />
                            Logout
                          </>
                        ) : (
                          <>
                            <User className="w-4 h-4 mr-2" />
                            Login
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </nav>

    </>
  );
}