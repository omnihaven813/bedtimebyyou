# Test Plan: Free Sample Story Fix
**Created:** August 29, 2025
**Purpose:** Verify free sample stories always use GPT-5 prose with proper validation and no fallback text

## Test Scenarios

### 1. Basic Sample Generation
**Test ID:** SAMPLE-001
**Description:** Generate a sample for an 8-year-old child
**Steps:**
1. Navigate to free trial page
2. Enter:
   - Child name: "Oliver"
   - Age: 8
   - Interests: "space exploration and robots"
   - Email: test-sample-001@example.com
3. Submit form
4. Wait for generation to complete

**Expected Results:**
- Story generated with ~200 words (180-220 range)
- Name "Oliver" appears at least 4 times
- Story includes safe conflict (e.g., lost robot, puzzle to solve)
- Story has cozy resolution showing growth
- Ends with exactly: "The End. To be continued..."
- No placeholder/fallback text appears

### 2. Visual Descriptor Integration
**Test ID:** SAMPLE-002
**Description:** Verify visual descriptors appear naturally in story
**Steps:**
1. Navigate to free trial with character customization
2. Select:
   - Hair color: Red
   - Eye color: Green
   - Skin tone: Fair
3. Enter child details and submit

**Expected Results:**
- Story mentions at least 2 visual details naturally
- Visual details woven into narrative, not listed
- Character consistency throughout story

### 3. Admin Debug Verification
**Test ID:** SAMPLE-003
**Description:** Check admin debug endpoint shows GPT-5 usage
**Steps:**
1. Generate a sample story (note the orderId)
2. Access `/api/admin/story-debug?orderId={orderId}`
3. Review debug output

**Expected Results:**
- modelSelected: "gpt-5-mini" (or configured GPT-5 model)
- modelNote: "Using GPT-5 for all samples (no fallback)"
- compiledPrompt shows full system + user prompts
- retryCount: 0 or 1 (if quality retry triggered)
- wordCount: between 180-220
- hasConflict: true
- No error field present for successful generation

### 4. Quality Validation & Retry
**Test ID:** SAMPLE-004
**Description:** Test quality validation triggers retry
**Steps:**
1. Generate sample with minimal inputs to potentially trigger retry
2. Monitor console logs for retry messages

**Expected Results:**
- If initial generation fails quality checks:
  - Console shows "[SAMPLE] Retrying story generation"
  - Retry uses enhanced directive
  - Final story meets all quality requirements
- retryCount in admin debug shows 1

### 5. Error Handling (No Fallback)
**Test ID:** SAMPLE-005
**Description:** Verify no fallback text on API failure
**Steps:**
1. Simulate API failure (e.g., invalid API key temporarily)
2. Attempt to generate sample

**Expected Results:**
- Error message: "Story generation temporarily unavailable. Please try again in a moment."
- NO placeholder story like "Once upon a time..."
- Status shows "error" not "completed"
- User can retry after fixing issue

### 6. Conflict Detection
**Test ID:** SAMPLE-006
**Description:** Verify all samples include safe conflict
**Steps:**
1. Generate 5 sample stories with different inputs
2. Check each for conflict keywords

**Expected Results:**
- Each story contains at least one conflict keyword:
  - "lost", "stuck", "problem", "solve", "find", "tricky", "challenge", "help", "rescue", "figure out"
- Conflicts are age-appropriate and safe
- No scary or inappropriate conflicts

### 7. Ending Validation
**Test ID:** SAMPLE-007
**Description:** Verify proper ending format
**Steps:**
1. Generate sample story
2. Check last line of story

**Expected Results:**
- Story ends with EXACTLY: "The End. To be continued..."
- No variations like "To be continued" or "The End."
- Ending appears on its own line

## Validation Checklist

For each generated sample, verify:
- [ ] Word count: 180-220 words
- [ ] Child's name appears ≥4 times
- [ ] At least 2 visual descriptors woven naturally
- [ ] Safe conflict present
- [ ] Cozy resolution showing growth
- [ ] Ends with "The End. To be continued..."
- [ ] GPT-5 prose quality (warm, imaginative)
- [ ] Age-appropriate vocabulary
- [ ] No placeholder/fallback text
- [ ] No technical errors in console

## API Response Verification

Check `/api/trial-status/{storyId}` response:
```json
{
  "status": "completed",
  "storyContent": "[actual GPT-5 generated story]",
  "illustrationUrl": "[generated image URL]",
  "childName": "Oliver"
}
```

## Console Log Patterns

Expected console logs:
- `[SAMPLE] Using model gpt-5-mini for sample generation`
- `Compiled prompts: {systemLength: ..., userLength: ...}`
- `[SAMPLE] Retry response length: ...` (only if retry triggered)

Error patterns that should NOT appear:
- `Using fallback story for ... due to API quota limit`
- Any reference to placeholder content
- `generateFallbackStory` function calls

## Performance Metrics

- Generation time: < 15 seconds typical
- Retry rate: < 20% of requests
- Success rate: > 95% (excluding API outages)
- Quality score: > 80/100 in admin debug

## Notes

- Test with various ages (4-10) to ensure age-appropriate content
- Test with unusual names to verify proper integration
- Test with diverse interests to check creative adaptation
- Monitor for any regression to fallback text behavior