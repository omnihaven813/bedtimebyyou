import sharp from 'sharp';
import fetch from 'node-fetch';

interface ProcessingOptions {
  enableUpscale?: boolean;
  enableWebP?: boolean;
  quality?: number;
  generateAltText?: boolean;
}

interface ProcessedImage {
  originalUrl: string;
  webpUrl?: string;
  webpBuffer?: Buffer;
  altText?: string;
  processing: {
    upscaled: boolean;
    webpConverted: boolean;
    altTextGenerated: boolean;
  };
}

/**
 * Process DALL-E generated image with optional upscaling, WebP conversion, and alt-text generation
 */
export async function processGeneratedImage(
  imageUrl: string, 
  options: ProcessingOptions = {},
  sceneContext?: string,
  characterDescriptor?: string
): Promise<ProcessedImage> {
  const result: ProcessedImage = {
    originalUrl: imageUrl,
    processing: {
      upscaled: false,
      webpConverted: false,
      altTextGenerated: false
    }
  };

  try {
    // Download the original image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }
    
    const imageBuffer = Buffer.from(await response.arrayBuffer());
    let processedBuffer = imageBuffer;

    // Optional upscaling (guarded by ENABLE_UPSCALE env var)
    const enableUpscale = options.enableUpscale ?? process.env.ENABLE_UPSCALE === 'true';
    if (enableUpscale) {
      try {
        // Use Sharp for 2x upscaling with lanczos algorithm and light denoising
        processedBuffer = await sharp(processedBuffer)
          .resize(2048, 2048, {
            kernel: sharp.kernel.lanczos3,
            fit: 'inside',
            withoutEnlargement: false
          })
          // Light denoising for cleaner lines
          .sharpen({
            sigma: 0.5,
            flat: 1.0,
            jagged: 2.0
          })
          .toBuffer();
        
        result.processing.upscaled = true;
        console.log('Image upscaled to 2048x2048 with denoising');
      } catch (upscaleError) {
        console.warn('Upscaling failed, continuing with original:', upscaleError);
      }
    }

    // WebP conversion (quality 82 for web delivery)
    const enableWebP = options.enableWebP ?? true;
    if (enableWebP) {
      try {
        const webpBuffer = await sharp(processedBuffer)
          .webp({ 
            quality: options.quality ?? 82,
            effort: 6, // Higher effort for better compression
            smartSubsample: true
          })
          .toBuffer();
        
        result.webpBuffer = webpBuffer;
        result.processing.webpConverted = true;
        
        // Calculate compression ratio for logging
        const originalSize = processedBuffer.length;
        const webpSize = webpBuffer.length;
        const compressionRatio = ((originalSize - webpSize) / originalSize * 100).toFixed(1);
        console.log(`WebP conversion: ${originalSize} → ${webpSize} bytes (${compressionRatio}% smaller)`);
      } catch (webpError) {
        console.warn('WebP conversion failed:', webpError);
      }
    }

    // Alt-text generation for accessibility
    const generateAltText = options.generateAltText ?? true;
    if (generateAltText && (sceneContext || characterDescriptor)) {
      try {
        result.altText = generateImageAltText(sceneContext, characterDescriptor);
        result.processing.altTextGenerated = true;
      } catch (altError) {
        console.warn('Alt-text generation failed:', altError);
      }
    }

  } catch (error) {
    console.error('Image processing failed:', error);
    // Return original URL if processing fails completely
  }

  return result;
}

/**
 * Generate alt-text for accessibility based on scene and character information
 */
function generateImageAltText(sceneContext?: string, characterDescriptor?: string): string {
  let altText = 'Pixar-style animated character illustration';
  
  if (characterDescriptor) {
    // Extract key visual elements for alt-text
    const descriptorLower = characterDescriptor.toLowerCase();
    const features: string[] = [];
    
    // Hair description
    if (descriptorLower.includes('hair:')) {
      const hairMatch = descriptorLower.match(/hair:\s*([^;]+)/);
      if (hairMatch) {
        features.push(`with ${hairMatch[1].trim()} hair`);
      }
    }
    
    // Eye description
    if (descriptorLower.includes('eyes:')) {
      const eyeMatch = descriptorLower.match(/eyes:\s*([^;]+)/);
      if (eyeMatch) {
        features.push(`${eyeMatch[1].trim()} eyes`);
      }
    }
    
    if (features.length > 0) {
      altText += ` of a child ${features.join(' and ')}`;
    } else {
      altText += ' of a child';
    }
  }
  
  if (sceneContext) {
    altText += `. ${sceneContext}`;
  }
  
  altText += '. Professional children\'s book illustration style.';
  
  return altText;
}

/**
 * Quality check heuristics for generated images
 * Returns confidence score and suggestions for retry
 */
export async function performQualityCheck(imageUrl: string): Promise<{
  confidence: number;
  shouldRetry: boolean;
  issues: string[];
  suggestions: string[];
}> {
  const result = {
    confidence: 0.8, // Default confidence
    shouldRetry: false,
    issues: [] as string[],
    suggestions: [] as string[]
  };

  try {
    // Download and analyze image
    const response = await fetch(imageUrl);
    if (!response.ok) {
      result.issues.push('Failed to download image for analysis');
      return result;
    }
    
    const imageBuffer = Buffer.from(await response.arrayBuffer());
    const metadata = await sharp(imageBuffer).metadata();
    
    // Check image dimensions
    if (!metadata.width || !metadata.height) {
      result.issues.push('Invalid image dimensions');
      result.confidence -= 0.3;
    }
    
    // Check for minimum quality (basic heuristics)
    if (metadata.width && metadata.width < 512) {
      result.issues.push('Image resolution too low');
      result.confidence -= 0.2;
    }
    
    // More sophisticated quality checks could be added here
    // For now, we'll use basic heuristics
    
    if (result.confidence < 0.6) {
      result.shouldRetry = true;
      result.suggestions.push('clean framing, subtle smile, bright eyes, soft lighting, minimal background detail');
    }
    
  } catch (error) {
    console.warn('Quality check failed:', error);
    result.issues.push('Quality analysis failed');
  }

  return result;
}

/**
 * Generate multiple images for 3-image add-on
 */
export async function generateImageSet(
  styleSeed: string,
  characterDescriptor: string,
  childName: string,
  sceneContext: string
): Promise<{
  heroPortrait?: string;
  midActionLandscape?: string;
  quietEndingBeat?: string;
  errors: string[];
}> {
  // This will be implemented with the 3-image add-on integration
  // For now, return empty structure
  return {
    errors: ['3-image set generation not yet implemented']
  };
}