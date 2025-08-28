# Free Sample Visual Descriptor Test Plan

## Overview
This test plan verifies that free sample stories properly incorporate character visual descriptors from appearance traits or avatar photos, enforcing Pixar-esque tone and age-appropriate length.

## Test Environment
- Development environment with OpenAI API configured
- Test user accounts with fresh email addresses
- Admin access for debug verification

## Test Cases

### Test Case 1: Traits-Only Visual Descriptors
**Scenario**: User selects appearance traits without uploading a photo

**Steps**:
1. Navigate to `/free-trial`
2. Enter child details:
   - Name: "Emma"
   - Age: 8
   - Interests: "unicorns and rainbows"
3. Select appearance traits:
   - Skin Tone: "medium-light"
   - Hair Color: "brown"
   - Hair Style: "ponytail"
   - Eye Color: "blue"
4. Enter email and submit

**Expected Results**:
- ✅ Story includes ≥2 visual details (e.g., "Emma's brown ponytail bounced", "her blue eyes sparkled")
- ✅ Visual descriptor built as: "medium-light skin; brown ponytail hair; blue eyes; colorful outfit"
- ✅ Story length: 180-220 words
- ✅ Child's name mentioned ≥4 times
- ✅ Pixar-esque warm tone maintained
- ✅ Ends with "To be continued... Unlock the full magical adventure!"

### Test Case 2: Avatar-Based Visual Descriptors
**Scenario**: User uploads a photo that generates an avatar descriptor

**Steps**:
1. Navigate to `/free-trial`
2. Enter child details:
   - Name: "Lucas"
   - Age: 6
   - Interests: "dinosaurs and space"
3. Upload a child's photo
4. Wait for avatar generation and descriptor extraction
5. Submit form

**Expected Results**:
- ✅ Story uses avatar's visual descriptor from photo analysis
- ✅ Avatar descriptor takes precedence over dropdown selections
- ✅ Story includes ≥2 visual details from the avatar analysis
- ✅ Story length: 180-220 words
- ✅ Age-appropriate vocabulary for 6-year-old
- ✅ Includes dinosaur/space interests naturally

### Test Case 3: Quality Enforcement with Retry
**Scenario**: Initial generation lacks visual details, triggering retry

**Steps**:
1. Submit a free trial with visual descriptors
2. Monitor server logs for quality check
3. If visualMentionCount < 2, verify retry occurs

**Expected Results**:
- ✅ Quality check logs show initial visual mention count
- ✅ If count < 2, retry prompt includes enhanced directive
- ✅ Retry response has improved visual mentions
- ✅ Final story meets all quality criteria
- ✅ Maximum 1 retry attempt

### Test Case 4: Age-Appropriate Length
**Scenario**: Verify consistent teaser length regardless of age

**Steps**:
1. Test with Age 4: Submit free trial
2. Test with Age 8: Submit free trial  
3. Test with Age 12: Submit free trial

**Expected Results**:
- ✅ All stories are 180-220 words (teaser length)
- ✅ Age 4: Simple vocabulary, shorter sentences
- ✅ Age 8: Medium complexity vocabulary
- ✅ Age 12: More sophisticated vocabulary
- ✅ All maintain bedtime story tone
- ✅ All include visual descriptors naturally

### Test Case 5: Missing Descriptor Fallback
**Scenario**: No traits selected and no photo uploaded

**Steps**:
1. Navigate to `/free-trial`
2. Enter only required fields (name, age, interests, email)
3. Leave all appearance traits unselected
4. Submit form

**Expected Results**:
- ✅ Default descriptor created: "friendly appearance"
- ✅ Story still generates successfully
- ✅ May have fewer visual mentions (acceptable)
- ✅ Quality validator may trigger retry
- ✅ Story still meets length and name requirements

### Test Case 6: Admin Debug Panel (Optional)
**Scenario**: Verify admin can see generation details

**Steps**:
1. Login as admin (`/admin/login`)
2. Generate a free sample story
3. View sample result page with `?debug=1` parameter

**Expected Results**:
- ✅ Debug panel visible only with admin authentication
- ✅ Shows compiled user prompt with Character Visuals
- ✅ Displays model name (gpt-4o)
- ✅ Shows token counts
- ✅ Shows detected visualMentionCount
- ✅ Panel hidden for non-admin users

## Test Data

### Sample Visual Descriptors
1. **Minimal**: "brown hair; blue eyes"
2. **Complete**: "fair skin; blonde curly hair; green eyes; princess dress"
3. **Avatar-based**: "medium skin tone; black braided hair; brown eyes; sporty red outfit with sneakers"

### Sample Validation Outputs
```javascript
{
  valid: true,
  wordCount: 195,
  nameMentions: 5,
  visualMentions: 3,
  issues: []
}
```

## Success Criteria
- All test cases pass with expected results
- Quality enforcement works consistently
- Visual descriptors enhance story personalization
- Stories maintain Pixar-esque warmth and quality
- Admin debug tools provide useful insights

## Known Limitations
- Visual mention detection may not catch all creative descriptions
- Retry adds ~2-3 seconds to generation time
- Some visual details may be too subtle to detect programmatically

## Rollback Plan
If issues arise:
1. Remove visual descriptor injection from prompts
2. Disable quality validation retry logic
3. Revert to previous story generation flow