import { StarIcon } from "lucide-react";

const testimonials = [
  {
    name: "Sarah M.",
    content: "My daughter Emma absolutely loves her unicorn adventure story! She asks for it every night and has practically memorized it. Worth every penny!",
    avatar: "https://images.unsplash.com/photo-1494790108755-2616b612b786?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=100&h=100"
  },
  {
    name: "Mike T.",
    content: "The quality is amazing! My son Jake was so excited to see himself as a brave space explorer. The illustration add-on was absolutely worth it.",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=100&h=100"
  },
  {
    name: "Linda K.",
    content: "Perfect for bedtime! The stories teach wonderful lessons about kindness and courage. My granddaughter treasures her story book.",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=100&h=100"
  }
];

export default function Testimonials() {
  return (
    <section className="py-16 bg-white/5 backdrop-blur-sm" data-testid="testimonials-section">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-12" data-testid="testimonials-title">
          What Parents Are Saying
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 card-glow text-center"
              data-testid={`testimonial-${index}`}
            >
              <div className="flex flex-col items-center mb-4">
                <img
                  src={testimonial.avatar}
                  alt={`${testimonial.name} testimonial`}
                  className="w-12 h-12 rounded-full object-cover mb-3"
                  data-testid={`testimonial-avatar-${index}`}
                />
                <div>
                  <h4 className="font-semibold mb-1" data-testid={`testimonial-name-${index}`}>
                    {testimonial.name}
                  </h4>
                  <div className="flex justify-center text-accent">
                    {[...Array(5)].map((_, i) => (
                      <StarIcon key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                </div>
              </div>
              <p className="text-white/80 italic" data-testid={`testimonial-content-${index}`}>
                "{testimonial.content}"
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
