export declare function generateImageEmbedding(imageData: string | Buffer): Promise<number[]>;
export declare function calculateCosineSimilarity(vec1: number[], vec2: number[]): number;
export declare function evaluateSimilarity(similarity: number, threshold?: number): {
  pass: boolean;
  message: string;
  score: number;
};