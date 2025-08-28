/**
 * Visual similarity scoring using embeddings
 * Computes cosine similarity between image embeddings
 */

import fetch from 'node-fetch';
import sharp from 'sharp';

// Environment configuration
const SIM_THRESHOLD = parseFloat(process.env.SIM_THRESHOLD || '0.86');
const EMBEDDING_API_KEY = process.env.EMBEDDING_API_KEY || process.env.OPENAI_API_KEY;

/**
 * Generate image embedding using OpenAI CLIP or similar
 * @param {string|Buffer} imageData - Image URL, base64, or buffer
 * @returns {Promise<number[]>} Embedding vector
 */
export async function generateImageEmbedding(imageData) {
  try {
    // If we have an actual embedding service configured
    if (process.env.EMBEDDING_SERVICE_URL) {
      const response = await fetch(process.env.EMBEDDING_SERVICE_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${EMBEDDING_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ image: imageData })
      });
      
      if (!response.ok) {
        throw new Error(`Embedding service error: ${response.status}`);
      }
      
      const data = await response.json();
      return data.embedding;
    }
    
    // Fallback: Generate a deterministic pseudo-embedding based on image stats
    // This is for development/testing when no embedding service is configured
    return await generatePseudoEmbedding(imageData);
  } catch (error) {
    console.error('Embedding generation failed:', error);
    // Return a default embedding vector
    return new Array(512).fill(0).map(() => Math.random() * 0.1);
  }
}

/**
 * Generate pseudo-embedding for development/testing
 * Creates a deterministic vector based on image statistics
 */
async function generatePseudoEmbedding(imageData) {
  try {
    let buffer;
    
    // Convert to buffer if needed
    if (typeof imageData === 'string') {
      if (imageData.startsWith('data:image')) {
        const base64 = imageData.split(',')[1];
        buffer = Buffer.from(base64, 'base64');
      } else if (imageData.startsWith('http')) {
        const response = await fetch(imageData);
        buffer = await response.buffer();
      } else {
        buffer = Buffer.from(imageData, 'base64');
      }
    } else {
      buffer = imageData;
    }
    
    // Get image statistics using sharp
    const image = sharp(buffer);
    const stats = await image.stats();
    const metadata = await image.metadata();
    
    // Create pseudo-embedding from image statistics
    const embedding = new Array(512).fill(0);
    
    // Use color channel means and std devs
    let idx = 0;
    for (const channel of stats.channels) {
      embedding[idx++] = channel.mean / 255;
      embedding[idx++] = channel.std / 127;
      embedding[idx++] = channel.min / 255;
      embedding[idx++] = channel.max / 255;
    }
    
    // Add metadata features
    embedding[20] = (metadata.width || 0) / 2048;
    embedding[21] = (metadata.height || 0) / 2048;
    embedding[22] = (metadata.density || 72) / 300;
    
    // Fill rest with deterministic noise based on stats
    const seed = stats.channels[0].mean + stats.channels[0].std;
    for (let i = 30; i < 512; i++) {
      embedding[i] = Math.sin(seed * i) * 0.5 + 0.5;
    }
    
    return embedding;
  } catch (error) {
    console.error('Pseudo-embedding generation failed:', error);
    return new Array(512).fill(0.5);
  }
}

/**
 * Compute cosine similarity between two embedding vectors
 * @param {number[]} a - First embedding vector
 * @param {number[]} b - Second embedding vector
 * @returns {{cosine: number}} Similarity score (-1 to 1, typically 0 to 1)
 */
export function compare(a, b) {
  if (!a || !b || a.length !== b.length) {
    return { cosine: 0 };
  }
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  
  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);
  
  if (normA === 0 || normB === 0) {
    return { cosine: 0 };
  }
  
  const cosine = dotProduct / (normA * normB);
  return { cosine: Math.max(-1, Math.min(1, cosine)) };
}

/**
 * Check if similarity meets threshold
 * @param {number} similarity - Cosine similarity score
 * @returns {boolean} True if above threshold
 */
export function meetsThreshold(similarity) {
  return similarity >= SIM_THRESHOLD;
}

/**
 * Store embedding in database-friendly format
 * @param {number[]} embedding - Embedding vector
 * @returns {string} JSON string for storage
 */
export function serializeEmbedding(embedding) {
  return JSON.stringify(embedding);
}

/**
 * Parse stored embedding
 * @param {string} data - Stored embedding data
 * @returns {number[]} Embedding vector
 */
export function deserializeEmbedding(data) {
  if (typeof data === 'string') {
    return JSON.parse(data);
  }
  return data;
}

export default {
  generateImageEmbedding,
  compare,
  meetsThreshold,
  serializeEmbedding,
  deserializeEmbedding,
  SIM_THRESHOLD
};