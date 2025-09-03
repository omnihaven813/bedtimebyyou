import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
// Import will be resolved when objectStorage is created
// import { ObjectStorageService } from './objectStorage';

// Constants for image validation
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Filename sanitization
function sanitizeFilename(originalName: string): string {
  if (!originalName) {
    return 'upload.jpg';
  }
  
  // Extract extension
  const ext = path.extname(originalName).toLowerCase();
  
  // Generate secure filename with timestamp and random hash
  const timestamp = Date.now();
  const randomHash = crypto.randomBytes(8).toString('hex');
  const validExt = ALLOWED_MIME_TYPES.some(mime => {
    const mimeExt = mime.split('/')[1];
    return ext === `.${mimeExt}` || (mimeExt === 'jpeg' && ext === '.jpg');
  }) ? ext : '.jpg';
  
  return `image_${timestamp}_${randomHash}${validExt}`;
}

// MIME type validation middleware
function validateMimeType(req: any, file: any, cb: any) {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    const error = new Error(`Invalid file type. Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}`);
    (error as any).code = 'INVALID_MIME_TYPE';
    return cb(error);
  }
  cb(null, true);
}

// Enhanced multer configuration for secure image uploads
export const secureImageUpload = multer({
  storage: multer.memoryStorage(), // Store in memory for processing
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1, // Only one file at a time
    fieldSize: MAX_IMAGE_SIZE,
  },
  fileFilter: validateMimeType,
});

// Error handler for multer errors
export function handleUploadError(error: any, req: any, res: any, next: any) {
  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        return res.status(413).json({ 
          error: 'File too large',
          message: `Maximum file size is ${MAX_IMAGE_SIZE / (1024 * 1024)}MB`,
          code: 'FILE_TOO_LARGE'
        });
      case 'LIMIT_FILE_COUNT':
        return res.status(400).json({ 
          error: 'Too many files',
          message: 'Only one file allowed per upload',
          code: 'TOO_MANY_FILES'
        });
      default:
        return res.status(400).json({ 
          error: 'Upload error',
          message: error.message,
          code: error.code
        });
    }
  } else if (error.code === 'INVALID_MIME_TYPE') {
    return res.status(400).json({ 
      error: 'Invalid file type',
      message: error.message,
      code: 'INVALID_MIME_TYPE'
    });
  }
  
  next(error);
}

// Upload and store image securely
export async function uploadToSecureStorage(
  buffer: Buffer, 
  originalName: string,
  mimeType: string,
  userId?: string
): Promise<{
  publicUrl: string;
  privateKey: string;
  signedUrl: string;
  metadata: {
    originalName: string;
    mimeType: string;
    size: number;
    uploadedAt: Date;
  };
}> {
  // Dynamic import to avoid circular dependency
  const { ObjectStorageService } = await import('./objectStorage');
  const objectStorage = new ObjectStorageService();
  const sanitizedName = sanitizeFilename(originalName);
  const privateKey = `uploads/${userId || 'anonymous'}/${sanitizedName}`;
  
  // Upload to private storage
  let uploadResult;
  try {
    uploadResult = await objectStorage.uploadBuffer(
      buffer,
      privateKey,
      {
        contentType: mimeType,
        metadata: {
          originalName: originalName || 'unknown',
          userId: userId || 'anonymous',
          uploadedAt: new Date().toISOString(),
        }
      }
    );
  } catch (error) {
    console.error('Failed to upload image to storage:', error);
    throw new Error(`Storage upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
  
  // Generate signed URL for secure access
  let signedUrl;
  try {
    signedUrl = await objectStorage.generateSignedUrl(privateKey, {
      action: 'read',
      expires: Date.now() + (parseInt(process.env.SIGNED_URL_TTL || '300') * 1000) // Default 5 minutes
    });
  } catch (error) {
    console.error('Failed to generate signed URL:', error);
    // Return upload result even if signed URL fails
    signedUrl = uploadResult.publicUrl;
  }
  
  return {
    publicUrl: uploadResult.publicUrl,
    privateKey,
    signedUrl,
    metadata: {
      originalName: originalName || 'unknown',
      mimeType,
      size: buffer.length,
      uploadedAt: new Date(),
    }
  };
}

// Generate optimized WebP delivery with cache headers
export function setImageCacheHeaders(res: any, isPublic: boolean = true) {
  const maxAge = parseInt(process.env.IMAGE_CACHE_MAX_AGE || '604800'); // 7 days default
  
  res.set({
    'Content-Type': 'image/webp',
    'Cache-Control': `${isPublic ? 'public' : 'private'}, max-age=${maxAge}`,
    'ETag': `"${crypto.randomBytes(16).toString('hex')}"`,
    'Vary': 'Accept-Encoding',
    'X-Content-Type-Options': 'nosniff',
  });
}

export { MAX_IMAGE_SIZE, ALLOWED_MIME_TYPES };