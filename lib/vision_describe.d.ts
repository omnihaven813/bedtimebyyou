export declare function extractVisualDescriptor(imageUrl: string): Promise<{
  hair: { color: string; style: string; confidence: number };
  eyes: { color: string; shape: string; confidence: number };
  skinTone: { paletteName: string; confidence: number };
  outfit: { colors: string[]; items: string[]; confidence: number };
  accessories: Array<{ type: string; color: string }>;
  ageGuess: { years: number; confidence: number };
  overallStyle: { keywords: string[]; confidence: number };
  summaryText: string;
  confidenceOverall: number;
}>;

export declare function createSingleLineDescriptor(analysisData: any): string;
export declare function createPromptInstructions(analysisData: any): string;