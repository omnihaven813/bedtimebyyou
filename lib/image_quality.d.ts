export declare function evaluateImage(metrics: {
  similarity: number;
  faceConfidence: number;
  backgroundClutterScore: number;
}): {
  pass: boolean;
  reason: string;
  wantRetry: boolean;
};

export declare function generateRetryModifiers(failureReasons: string[]): string[];
export declare function shouldRetryGeneration(metrics: any, retryCount: number): boolean;