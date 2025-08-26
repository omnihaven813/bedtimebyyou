import { CheckIcon } from "lucide-react";

interface ProgressStepperProps {
  currentPath: string;
}

export default function ProgressStepper({ currentPath }: ProgressStepperProps) {
  const steps = [
    { name: "Checkout", path: "/checkout", step: 1 },
    { name: "Add Details", path: "/story-form", step: 2 },
    { name: "Download", path: "/download", step: 3 },
  ];

  const getCurrentStep = (path: string) => {
    if (path.startsWith("/checkout")) return 1;
    if (path.startsWith("/story-form")) return 2;
    if (path.startsWith("/download")) return 3;
    return 1;
  };

  const currentStep = getCurrentStep(currentPath);

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-sm border-b border-white/10" data-testid="progress-stepper">
      <div className="container mx-auto px-4 py-4">
        <div className="flex justify-center items-center space-x-4">
          {steps.map((step, index) => {
            const isCompleted = currentStep > step.step;
            const isCurrent = currentStep === step.step;

            return (
              <div key={step.step} className="flex items-center">
                <div className="flex items-center space-x-2">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      isCompleted
                        ? "bg-gradient-to-r from-primary to-secondary text-white"
                        : isCurrent
                        ? "bg-white/20 border-2 border-primary text-white"
                        : "bg-white/20 border-2 border-white/30 text-white/50"
                    }`}
                    data-testid={`step-indicator-${step.step}`}
                  >
                    {isCompleted ? <CheckIcon className="w-4 h-4" /> : step.step}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      isCurrent ? "text-white" : isCompleted ? "text-white" : "text-white/50"
                    }`}
                    data-testid={`step-label-${step.step}`}
                  >
                    {step.name}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-12 h-1 rounded-full ml-4 ${
                      isCompleted ? "bg-gradient-to-r from-primary to-secondary" : "bg-white/20"
                    }`}
                    data-testid={`step-connector-${step.step}`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
