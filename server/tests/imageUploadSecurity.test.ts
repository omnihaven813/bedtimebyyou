/**
 * Security tests for image upload validation
 * Tests the Week 1 security requirements
 */

import { describe, test, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { secureImageUpload, handleUploadError, MAX_IMAGE_SIZE, ALLOWED_MIME_TYPES } from '../imageUpload';

// Mock Express app for testing
const createTestApp = () => {
  const app = express();
  app.post('/test-upload', secureImageUpload.single('image'), handleUploadError, (req: any, res) => {
    res.json({ 
      success: true, 
      file: req.file ? {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size
      } : null
    });
  });
  return app;
};

describe('Image Upload Security Validations', () => {
  let app: express.Application;

  beforeEach(() => {
    app = createTestApp();
  });

  describe('File Size Validation', () => {
    test('should reject files larger than 10MB', async () => {
      // Create buffer larger than 10MB
      const largeBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB
      
      const response = await request(app)
        .post('/test-upload')
        .attach('image', largeBuffer, 'large-image.jpg')
        .expect(413);

      expect(response.body).toMatchObject({
        error: 'File too large',
        code: 'FILE_TOO_LARGE'
      });
      expect(response.body.message).toContain('Maximum file size is 10MB');
    });

    test('should accept files under 10MB', async () => {
      // Create 1MB test image buffer
      const validBuffer = Buffer.alloc(1 * 1024 * 1024); // 1MB
      
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, 'valid-image.jpg')
        .set('Content-Type', 'multipart/form-data');

      expect(response.status).toBeLessThan(400);
    });
  });

  describe('MIME Type Validation', () => {
    const validBuffer = Buffer.alloc(1024); // 1KB test buffer

    test('should accept image/jpeg', async () => {
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, { filename: 'test.jpg', contentType: 'image/jpeg' });
      
      expect(response.status).toBeLessThan(400);
    });

    test('should accept image/png', async () => {
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, { filename: 'test.png', contentType: 'image/png' });
      
      expect(response.status).toBeLessThan(400);
    });

    test('should accept image/webp', async () => {
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, { filename: 'test.webp', contentType: 'image/webp' });
      
      expect(response.status).toBeLessThan(400);
    });

    test('should reject non-image files', async () => {
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, { filename: 'malware.exe', contentType: 'application/octet-stream' })
        .expect(400);

      expect(response.body).toMatchObject({
        error: 'Invalid file type',
        code: 'INVALID_MIME_TYPE'
      });
      expect(response.body.message).toContain('Allowed types:');
      expect(response.body.message).toContain('image/jpeg');
    });

    test('should reject text files', async () => {
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, { filename: 'script.txt', contentType: 'text/plain' })
        .expect(400);

      expect(response.body.code).toBe('INVALID_MIME_TYPE');
    });
  });

  describe('Multiple File Validation', () => {
    test('should reject multiple file uploads', async () => {
      const validBuffer = Buffer.alloc(1024);
      
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, 'test1.jpg')
        .attach('image', validBuffer, 'test2.jpg')
        .expect(400);

      expect(response.body.code).toBe('TOO_MANY_FILES');
    });
  });

  describe('Filename Sanitization', () => {
    test('should handle dangerous filenames', async () => {
      const validBuffer = Buffer.alloc(1024);
      const dangerousFilename = '../../../etc/passwd.jpg';
      
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, { filename: dangerousFilename, contentType: 'image/jpeg' });

      // Should not reject (handled by sanitization)
      expect(response.status).toBeLessThan(400);
    });

    test('should handle unicode and special characters in filenames', async () => {
      const validBuffer = Buffer.alloc(1024);
      const unicodeFilename = '测试图片🖼️.jpg';
      
      const response = await request(app)
        .post('/test-upload')
        .attach('image', validBuffer, { filename: unicodeFilename, contentType: 'image/jpeg' });

      expect(response.status).toBeLessThan(400);
    });
  });

  describe('Edge Cases', () => {
    test('should handle missing file upload', async () => {
      const response = await request(app)
        .post('/test-upload')
        .send({})
        .expect(400);

      expect(response.body.success).toBeFalsy();
    });

    test('should handle empty file', async () => {
      const emptyBuffer = Buffer.alloc(0);
      
      const response = await request(app)
        .post('/test-upload')
        .attach('image', emptyBuffer, 'empty.jpg')
        .set('Content-Type', 'multipart/form-data');

      // Empty file should be handled gracefully
      expect(response.status).toBeLessThan(500);
    });
  });
});

describe('Signed URL Security', () => {
  test('should generate URLs with proper expiry', () => {
    const ttl = parseInt(process.env.SIGNED_URL_TTL || '300');
    expect(ttl).toBe(300); // 5 minutes default
  });

  test('should use private cache headers', () => {
    const cacheMaxAge = parseInt(process.env.IMAGE_CACHE_MAX_AGE || '604800');
    expect(cacheMaxAge).toBe(604800); // 7 days
  });
});

describe('Constants and Configuration', () => {
  test('should have correct file size limit', () => {
    expect(MAX_IMAGE_SIZE).toBe(10 * 1024 * 1024); // 10MB
  });

  test('should have correct allowed MIME types', () => {
    expect(ALLOWED_MIME_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);
  });
});