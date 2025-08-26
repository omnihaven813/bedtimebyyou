import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Star, Quote } from "lucide-react";
import { cn } from "@/lib/utils";

interface Testimonial {
  id: string;
  name: string;
  childName: string;
  childAge: number;
  rating: number;
  text: string;
  location: string;
}

const testimonials: Testimonial[] = [
  {
    id: "1",
    name: "Sarah M.",
    childName: "Emma",
    childAge: 5,
    rating: 5,
    text: "Emma absolutely loves her personalized stories! The illustrations are beautiful and the stories are perfectly tailored to her interests. She asks for 'her special story' every night now.",
    location: "California"
  },
  {
    id: "2", 
    name: "Michael R.",
    childName: "Lucas",
    childAge: 7,
    rating: 5,
    text: "The monthly adventure series has been incredible! Lucas can't wait to find out what happens next each night. The character consistency throughout the month is amazing.",
    location: "Texas"
  },
  {
    id: "3",
    name: "Jennifer L.",
    childName: "Sophia",
    childAge: 4,
    rating: 5,
    text: "As a working mom, having custom bedtime stories ready instantly is a lifesaver. Sophia loves seeing herself as the hero in every adventure!",
    location: "New York"
  },
  {
    id: "4",
    name: "David K.",
    childName: "Aiden",
    childAge: 6,
    rating: 5,
    text: "The voice cloning feature is magical! Hearing the stories in grandma's voice when she can't visit has brought our family so much joy.",
    location: "Florida"
  },
  {
    id: "5",
    name: "Lisa W.",
    childName: "Mia",
    childAge: 8,
    rating: 5,
    text: "Mia has read over 20 personalized stories and earned so many achievement badges. It's motivated her to read more than ever before!",
    location: "Oregon"
  },
  {
    id: "6",
    name: "Robert S.",
    childName: "Noah",
    childAge: 3,
    rating: 5,
    text: "The illustrations capture Noah perfectly - his curly hair, his favorite dinosaur shirt. He points at himself in the pictures and giggles with joy.",
    location: "Illinois"
  },
  {
    id: "7",
    name: "Amanda T.",
    childName: "Chloe",
    childAge: 6,
    rating: 5,
    text: "We've used the story rewriting feature to adjust the difficulty level, and it works perfectly. Chloe gets age-appropriate versions of the same adventure.",
    location: "Colorado"
  },
  {
    id: "8",
    name: "James P.",
    childName: "Ethan",
    childAge: 5,
    rating: 5,
    text: "The educational themes are wonderful! Ethan learns about science and nature while following his character through exciting adventures.",
    location: "Washington"
  }
];

export default function TestimonialsCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  // Auto-advance carousel
  useEffect(() => {
    if (!isAutoPlaying) return;
    
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  // Get visible testimonials (3 at a time on desktop, 1 on mobile)
  const getVisibleTestimonials = () => {
    const itemsToShow = window.innerWidth >= 768 ? 3 : 1;
    const items = [];
    
    for (let i = 0; i < itemsToShow; i++) {
      const index = (currentIndex + i) % testimonials.length;
      items.push(testimonials[index]);
    }
    
    return items;
  };

  const [visibleTestimonials, setVisibleTestimonials] = useState(() => getVisibleTestimonials());

  useEffect(() => {
    const handleResize = () => {
      setVisibleTestimonials(getVisibleTestimonials());
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [currentIndex]);

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={cn(
          "w-4 h-4",
          i < rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"
        )}
      />
    ));
  };

  return (
    <div className="relative overflow-hidden" data-testid="testimonials-carousel">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-2">
          <span className="gradient-text">What Parents Are Saying</span>
        </h2>
        <p className="text-white/80">Real families sharing their Starlight Stories experience</p>
      </div>

      <div 
        className="flex transition-transform duration-500 ease-in-out gap-6"
        onMouseEnter={() => setIsAutoPlaying(false)}
        onMouseLeave={() => setIsAutoPlaying(true)}
      >
        {visibleTestimonials.map((testimonial, index) => (
          <Card 
            key={`${testimonial.id}-${currentIndex}`}
            className={cn(
              "flex-shrink-0 bg-white/10 backdrop-blur-sm border-white/20 hover:bg-white/15 transition-all duration-300",
              "w-full md:w-80"
            )}
            data-testid={`testimonial-${testimonial.id}`}
          >
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <Quote className="w-8 h-8 text-purple-400 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex">{renderStars(testimonial.rating)}</div>
                  </div>
                  
                  <p className="text-white/90 mb-4 leading-relaxed" data-testid={`testimonial-text-${testimonial.id}`}>
                    "{testimonial.text}"
                  </p>
                  
                  <div className="flex items-center justify-between text-sm">
                    <div>
                      <div className="font-semibold text-white" data-testid={`testimonial-author-${testimonial.id}`}>
                        {testimonial.name}
                      </div>
                      <div className="text-white/70" data-testid={`testimonial-child-${testimonial.id}`}>
                        Parent of {testimonial.childName}, age {testimonial.childAge}
                      </div>
                    </div>
                    <div className="text-white/60" data-testid={`testimonial-location-${testimonial.id}`}>
                      {testimonial.location}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Carousel Indicators */}
      <div className="flex justify-center mt-6 gap-2">
        {testimonials.map((_, index) => (
          <button
            key={index}
            className={cn(
              "w-2 h-2 rounded-full transition-all duration-300",
              index === currentIndex 
                ? "bg-purple-400 w-8" 
                : "bg-white/30 hover:bg-white/50"
            )}
            onClick={() => {
              setCurrentIndex(index);
              setIsAutoPlaying(false);
              setTimeout(() => setIsAutoPlaying(true), 3000);
            }}
            data-testid={`carousel-indicator-${index}`}
          />
        ))}
      </div>

      {/* Navigation arrows for manual control */}
      <button
        className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full p-2 transition-all duration-300"
        onClick={() => {
          setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
          setIsAutoPlaying(false);
          setTimeout(() => setIsAutoPlaying(true), 3000);
        }}
        data-testid="carousel-prev"
      >
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <button
        className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-full p-2 transition-all duration-300"
        onClick={() => {
          setCurrentIndex((prev) => (prev + 1) % testimonials.length);
          setIsAutoPlaying(false);
          setTimeout(() => setIsAutoPlaying(true), 3000);
        }}
        data-testid="carousel-next"
      >
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}