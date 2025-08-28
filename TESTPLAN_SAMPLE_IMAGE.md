# Sample Image Consistency Test Plan

## Overview
This test plan verifies that free sample illustrations always use the same child character as described in the free sample story, maintaining visual consistency through saved descriptors and reference images.

## Test Environment
- Development environment with OpenAI API configured
- Admin access for debug endpoint testing
- Test accounts with fresh emails

## Test Cases

### Test Case 1: Traits Only (No Photo)
**Scenario**: User selects appearance traits without uploading a photo

**Steps**:
1. Navigate to `/free-trial`
2. Enter child details:
   - Name: "Sophie"
   - Age: 6
   - Interests: "unicorns and rainbows"
3. Select appearance traits:
   - Skin Tone: "light"
   - Hair Color: "blonde"
   - Hair Style: "ponytail"
   - Eye Color: "green"
4. Submit form and wait for generation

**Expected Results**:
- ✅ Visual descriptor saved: "light skin; blonde ponytail hair; green eyes; colorful outfit"
- ✅ Story includes ≥2 visual details matching descriptor
- ✅ Image prompt uses the same visual descriptor
- ✅ Generated illustration shows blonde hair in ponytail, green eyes
- ✅ Character in image matches story description
- ✅ Pixar-inspired style with warm lighting

**Verification**:
```bash
# Check saved data (as admin)
curl -H "x-admin-token: $ADMIN_TOKEN" \
  "http://localhost:5000/api/admin/sample-debug?orderId=ORDER_ID"
```

### Test Case 2: Photo → Avatar Path
**Scenario**: User uploads a photo that generates an avatar

**Steps**:
1. Navigate to `/free-trial`
2. Enter child details:
   - Name: "Marcus"
   - Age: 8
   - Interests: "dinosaurs"
3. Upload a child's photo
4. Wait for avatar generation
5. Submit form

**Expected Results**:
- ✅ Avatar URL saved to `avatarUrl` field
- ✅ Visual descriptor extracted from photo analysis
- ✅ Descriptor JSON contains structured features with confidence scores
- ✅ Story references visual details from avatar
- ✅ Image generation uses avatar descriptor
- ✅ Sample image maintains character consistency with avatar
- ✅ If similarity tracking enabled, score ≥ 0.86

**Verification**:
- Admin debug shows avatarUrl as "Avatar present (masked)"
- Visual descriptor matches photo analysis
- Sample image URL is generated

### Test Case 3: Retry on Low Similarity
**Scenario**: Initial image has low character consistency, triggering retry

**Steps**:
1. Generate a free sample with specific visual traits
2. Monitor server logs for similarity checking
3. If similarity < SIM_THRESHOLD (0.86), verify retry

**Expected Results**:
- ✅ First generation attempt logged
- ✅ If similarity low, retry with tighter framing modifiers
- ✅ Retry prompt includes: "tight framing on face; minimal background"
- ✅ Second attempt improves character consistency
- ✅ Final image saved to `sampleImageUrl`
- ✅ Maximum 1 retry attempt

### Test Case 4: Consistent Seed Usage
**Scenario**: Same child regenerates sample, maintains consistency

**Steps**:
1. Generate free sample for "Emma", age 7
2. Note the generated character appearance
3. Generate another sample for same "Emma" (different email)
4. Compare character consistency

**Expected Results**:
- ✅ Character seed is deterministic: based on name + orderId
- ✅ Visual descriptor remains consistent
- ✅ Similar character appearance in both images
- ✅ Style seed from `/prompts/image/style_seed.md` applied

### Test Case 5: Scene Extraction from Story
**Scenario**: Image scene is extracted from generated story content

**Steps**:
1. Generate free sample story
2. Check the illustration prompt in logs
3. Verify scene matches story content

**Expected Results**:
- ✅ Scene snippet extracted from first magical moment in story
- ✅ If story mentions specific action, image includes that action
- ✅ Interest-based scene fallback if extraction fails
- ✅ Scene description limited to ~100 characters
- ✅ Always includes "warm lighting, joyful expression"

### Test Case 6: Admin Debug Endpoint
**Scenario**: Admin can inspect sample generation details

**Steps**:
1. Login as admin
2. Generate a free sample
3. Access `/api/admin/sample-debug?orderId=XXX`

**Expected Results**:
```json
{
  "orderId": "xxx",
  "childName": "Emma",
  "visualDescriptor": "light skin; blonde ponytail hair; green eyes",
  "avatarUrl": "Avatar present (masked)" or "No avatar",
  "characterSeed": "abc123...",
  "sampleImageUrl": "Image generated",
  "sampleImageSimilarity": 92,
  "descriptorJson": {
    "hair": {"color": "blonde", "style": "ponytail", "confidence": 0.9},
    "eyes": {"color": "green", "confidence": 0.9},
    "skin": {"tone": "light", "confidence": 0.9}
  },
  "storyStatus": "completed"
}
```

### Test Case 7: Result Page Display
**Scenario**: Sample result shows aligned image and story

**Steps**:
1. Complete free sample generation
2. View result at `/trial-preview?storyId=XXX`
3. Inspect page elements

**Expected Results**:
- ✅ Image displayed above story text
- ✅ Same orderId used for both story and image
- ✅ Character in image matches story description
- ✅ Loading state while image generates
- ✅ CDN headers for caching if configured
- ✅ Visual coherence between text and illustration

## Quality Metrics

### Visual Consistency Score
- **Target**: ≥ 0.86 similarity when avatar reference exists
- **Measurement**: Embedding comparison between avatar and sample image
- **Action**: Retry once if below threshold

### Descriptor Coverage
- **Target**: ≥ 2 visual details in story
- **Target**: All major features (hair, eyes, skin) in image
- **Validation**: Quality module checks

### Performance
- **Image Generation**: < 10 seconds
- **With Retry**: < 15 seconds total
- **Caching**: Subsequent loads < 100ms

## Test Data

### Sample Visual Descriptors
1. **Simple**: "brown hair; blue eyes"
2. **Detailed**: "dark skin; black curly hair; brown eyes; red shirt"
3. **Avatar-based**: Complex descriptor from photo analysis

### Sample Scenes
1. **Soccer**: "playing soccer in a magical field"
2. **Unicorn**: "meeting a sparkly unicorn in enchanted forest"
3. **Space**: "floating in colorful spaceship cockpit"

## Known Limitations
- DALL-E 3 doesn't support direct reference images (future enhancement)
- Similarity scoring requires embedding generation
- Some visual details may vary between attempts

## Rollback Plan
1. Remove visual descriptor from image prompts
2. Revert to generic character descriptions
3. Disable similarity checking
4. Use fallback illustration generation