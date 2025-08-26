import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";

const faqs = [
  {
    question: "How quickly will I receive my story?",
    answer: "Your personalized story will be generated and ready for download within 2-3 minutes after you submit your child's details."
  },
  {
    question: "What age groups are the stories suitable for?",
    answer: "Our stories are designed for children ages 3-12, with language and themes automatically adjusted based on the age you provide."
  },
  {
    question: "Can I order multiple stories?",
    answer: "Absolutely! You can order our 3-Story Adventure Pack for $12 (save $9), or create individual stories anytime."
  },
  {
    question: "What if I'm not satisfied?",
    answer: "We offer a 30-day money-back guarantee. If you're not completely happy with your story, we'll refund your purchase."
  }
];

export default function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="py-16" data-testid="faq-section">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center mb-12" data-testid="faq-title">
          Frequently Asked Questions
        </h2>
        <div className="max-w-3xl mx-auto space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="bg-white/10 backdrop-blur-sm rounded-xl overflow-hidden"
              data-testid={`faq-item-${index}`}
            >
              <button
                className="w-full text-left p-6 focus:outline-none focus:bg-white/20 transition-colors"
                onClick={() => toggleFAQ(index)}
                data-testid={`faq-button-${index}`}
              >
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-lg" data-testid={`faq-question-${index}`}>
                    {faq.question}
                  </h3>
                  <ChevronDownIcon
                    className={`w-5 h-5 transition-transform ${
                      openIndex === index ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </button>
              {openIndex === index && (
                <div className="px-6 pb-6 text-white/80" data-testid={`faq-answer-${index}`}>
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
