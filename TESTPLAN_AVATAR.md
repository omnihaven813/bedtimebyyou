# Avatar Generation Test Plan

## Overview
This test plan covers the comprehensive photo→Pixar character pipeline including upload validation, character descriptor extraction, avatar generation, episode consistency, 3-image add-on, and WebP delivery.

## Test Environment Setup

### Required Environment Variables
```bash
# Core functionality
OPENAI_API_KEY=sk-... # OpenAI API key
STRIPE_SECRET_KEY=sk_test_... # Stripe test key

# Image processing features (optional)
ENABLE_UPSCALE=true # Enable 2x upscaling with denoising
ENABLE_QUALITY_CHECK=true # Enable quality confidence scoring
ENABLE_QUALITY_RETRY=true # Enable retry on low quality
IMAGE_SEED_SALT=bedtime-test-salt-2025 # Deterministic seeding salt

# Admin monitoring
ADMIN_TOKEN=test-admin-token-123 # Admin access token
```

## Test Cases

### 1. Photo Upload & Validation
**Objective**: Verify file upload security and validation

**Test Steps**:
1. Upload valid image (JPG, PNG, < 10MB)
2. Upload invalid file type (PDF, TXT)
3. Upload oversized file (> 10MB)
4. Upload corrupted image file

**Expected Results**:
- Valid uploads processed successfully
- Invalid uploads rejected with clear error messages
- No server crashes or security vulnerabilities

**Validation**:
```bash
curl -X POST http://localhost:5000/api/convert-to-pixar \
  -H "Content-Type: application/json" \
  -d '{"imageData":"data:image/jpeg;base64,/9j/4AAQ...", "childName":"TestChild", "userId":"test-user-123"}'
```

### 2. Character Descriptor Extraction
**Objective**: Test vision analysis and structured descriptor creation

**Test Steps**:
1. Upload clear photo with visible features
2. Upload blurry or low-quality photo
3. Upload photo with multiple people
4. Upload non-human image

**Expected Results**:
- Clear photos → detailed character descriptors
- Poor quality → fallback to generic descriptors
- Invalid images → appropriate error handling

**Validation Points**:
- `characterDescriptor` field contains hair, eyes, outfit info
- Format: "Hair: brown medium; Eyes: blue; Outfit: red, casual"
- Fallback description used when analysis fails

### 3. Pixar Avatar Generation
**Objective**: Test Pixar character creation with style consistency

**Test Steps**:
1. Generate avatar with valid character descriptor
2. Test with different child names
3. Verify style seed integration
4. Test deterministic seeding

**Expected Results**:
- High-quality Pixar-style character images
- Consistent visual style across generations
- Seed reproducibility for same user/series

**Validation Points**:
- Image URL returned in response
- `characterSeed` generated deterministically
- Style matches premium Pixar aesthetic
- Portrait orientation (1024x1024)

### 4. Episode Consistency
**Objective**: Test character consistency across story episodes

**Test Steps**:
1. Generate initial avatar for series
2. Generate episode images with same character
3. Compare visual consistency
4. Test series bible storage and retrieval

**Expected Results**:
- Character features consistent across episodes
- Same seed produces similar character appearance
- Series bible properly stores character data

**Validation Points**:
- Check `seriesBible` database entry
- Verify `characterSheet.visual.descriptor` storage
- Compare character features across episodes

### 5. Image Post-Processing
**Objective**: Test upscaling, WebP conversion, and optimization

**Test Steps**:
1. Enable `ENABLE_UPSCALE=true` and test 2x upscaling
2. Test WebP conversion with quality 82
3. Verify alt-text generation
4. Check compression ratios

**Expected Results**:
- Upscaled images show cleaner lines and detail
- WebP files significantly smaller than originals
- Alt-text describes character and scene appropriately

**Validation Points**:
```javascript
// Response should include:
{
  "processing": {
    "upscaled": true,
    "webpConverted": true,
    "altTextGenerated": true
  },
  "altText": "Pixar-style animated character illustration of a child with brown hair and blue eyes..."
}
```

### 6. Quality Checks & Retry
**Objective**: Test quality validation and retry mechanism

**Test Steps**:
1. Enable `ENABLE_QUALITY_CHECK=true`
2. Monitor quality confidence scores
3. Test retry mechanism with poor quality images
4. Verify quality improvement suggestions

**Expected Results**:
- Quality scores between 0.0-1.0
- Retries triggered on low confidence
- Improved prompts on retry attempts

**Validation Points**:
- Check `quality.confidence` in response
- Monitor retry attempt logs
- Verify enhanced prompts on retry

### 7. 3-Image Add-On
**Objective**: Test multiple image generation for premium orders

**Test Steps**:
1. Generate 3-image set with different orientations
2. Test hero portrait, mid-action, and ending scenes
3. Verify consistent character across all images
4. Check proper URL storage

**Expected Results**:
- Three distinct images with consistent character
- Different compositions (portrait/landscape)
- All images stored with proper URLs

**Note**: Currently returns placeholder implementation

### 8. Admin Monitoring
**Objective**: Test logging and monitoring capabilities

**Test Steps**:
1. Access `/api/admin/image-events?adminToken=test-admin-token-123`
2. Generate several avatars
3. Check latency and retry metrics
4. Verify error logging

**Expected Results**:
- Event logs show generation metrics
- Latency tracking functional
- Retry attempts logged
- Error details captured

**Validation**:
```bash
curl "http://localhost:5000/api/admin/image-events?adminToken=test-admin-token-123"
```

### 9. Error Handling & Security
**Objective**: Test error conditions and security measures

**Test Steps**:
1. Test with malformed image data
2. Test with missing required parameters
3. Test admin endpoints without token
4. Test rate limiting (if implemented)

**Expected Results**:
- Graceful error messages
- No sensitive data exposure
- Proper authentication enforcement
- System stability under error conditions

### 10. Performance & Cost Optimization
**Objective**: Measure system performance and costs

**Test Steps**:
1. Time image generation end-to-end
2. Monitor OpenAI API costs
3. Test concurrent uploads
4. Measure WebP compression ratios

**Expected Results**:
- Generation time < 30 seconds
- Cost tracking per request
- System handles concurrent requests
- WebP saves 30-50% file size

## Success Criteria

### Functional Requirements
- ✅ Photo upload with validation
- ✅ Character descriptor extraction
- ✅ Pixar avatar generation
- ✅ Deterministic seeding
- ✅ Style consistency
- ✅ Image post-processing
- ✅ Quality checks
- ✅ Admin monitoring

### Performance Requirements
- Image generation < 30 seconds
- WebP compression > 30% savings
- 99% uptime for core pipeline
- Error rate < 1%

### Quality Requirements
- Character recognition accuracy > 80%
- Visual consistency across episodes
- Professional Pixar aesthetic
- Child-appropriate content only

## Regression Testing
Run this test suite before any pipeline changes:
1. Basic upload/generation flow
2. Character consistency verification
3. Error handling validation
4. Performance benchmarking

## Monitoring & Alerts
- Failed generation rate
- Average generation time
- API cost per request
- Quality score trends