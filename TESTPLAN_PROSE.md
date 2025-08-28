# Test Plan: Master Children's Author Prose Quality

## Overview
Test plan for validating the upgraded story generation system that produces master-level children's author quality prose using enhanced model routing, quality validation, and age-appropriate content.

## Model Routing Tests

### Test MR-1: Model Selection by Plan
**Objective**: Verify correct model selection for different story plans
- **Sample stories**: Should use MODEL_TEXT_PROSE (default: gpt-4o)
- **Paid stories**: Should use MODEL_TEXT_PROSE for subscriber/finale/paid_oneoff
- **Default operations**: Should use MODEL_TEXT_DEFAULT (gpt-4o-mini)

**Test Steps**:
1. Generate free sample story → Verify model logged as gpt-4o
2. Generate paid story → Verify model logged as gpt-4o  
3. Check admin quality endpoint → Verify model usage tracking

### Test MR-2: Environment Variable Configuration
**Objective**: Test model configuration flexibility
- Test with MODEL_TEXT_PROSE=gpt-4o (default)
- Test fallback when environment variable not set
- Verify logging shows correct model selection

## Age-Appropriate Content Tests

### Test AC-1: Age 4 Story Quality
**Objective**: Validate content for 3-5 year olds
- **Word count**: 400-600 words
- **Sentence structure**: Very short sentences
- **Vocabulary**: Simple, age-appropriate words
- **Tone**: Gentle, cozy, bedtime-safe

**Expected Output**:
```
Title: Short and charming (≤80 chars)
Story with:
- 400-600 words total
- Child name mentioned ≥4 times
- 2+ visual details woven naturally
- One clear life lesson (kindness/sharing/etc)
- Gentle rhythm, short sentences
- Ends with "The End."
```

**Test Case**: 4-year-old Emma, loves unicorns, brown hair, blue eyes

### Test AC-2: Age 7 Story Quality  
**Objective**: Validate content for 6-8 year olds
- **Word count**: 600-800 words
- **Content**: Richer vocabulary, light humor, engaging dialogue
- **Complexity**: Slightly more complex but still bedtime-safe

**Expected Output**:
- Moderate sentence complexity
- Age-appropriate humor
- Character dialogue
- 600-800 words
- All standard quality checks pass

**Test Case**: 7-year-old Alex, loves dinosaurs, red hair, green eyes

### Test AC-3: Age 9 Story Quality
**Objective**: Validate content for 9-10 year olds  
- **Word count**: 800-1000 words
- **Content**: Complex sentences allowed but bedtime-safe
- **Sophistication**: More detailed storytelling

**Expected Output**:
- Sophisticated vocabulary within bedtime bounds
- Complex sentence structures
- Rich storytelling
- 800-1000 words
- Maintains gentle bedtime tone

**Test Case**: 9-year-old Sam, loves space exploration, black hair, brown eyes

## Free Sample Tests

### Test FS-1: Sample Length and Ending
**Objective**: Validate free sample teaser format
- **Word count**: 180-220 words (teaser length)
- **Ending**: Must end with "The End. To be continued..."
- **Content**: Complete story arc in miniature

**Test Steps**:
1. Generate free sample
2. Verify word count 180-220
3. Verify ending text exactly matches requirement
4. Confirm story feels complete but encourages purchase

### Test FS-2: Sample Quality with Photo Upload
**Objective**: Test character consistency in samples
- Upload photo → Convert to Pixar style
- Generate sample story
- Verify character descriptor integration
- Check visual mentions ≥2 in sample

## Visual Descriptor Integration Tests

### Test VD-1: Natural Character Weaving
**Objective**: Ensure visual details appear naturally, not as lists
- Character: "blonde curly hair, blue eyes, red dress"
- **Invalid**: "Emma had blonde curly hair, blue eyes, and wore a red dress."
- **Valid**: "Emma's blonde curls bounced as she skipped. Her blue eyes sparkled with excitement in her favorite red dress."

**Test Method**:
1. Generate story with detailed visual descriptor
2. Manually review for natural integration
3. Verify quality system detects ≥2 visual mentions
4. Confirm no "laundry list" descriptions

### Test VD-2: Descriptor Consistency  
**Objective**: Character appearance matches throughout story
- Same visual descriptor used in story and illustration
- Character seed ensures consistent image generation
- No contradictory appearance descriptions

## Life Lesson Integration Tests

### Test LL-1: Lesson Detection
**Objective**: Verify automatic life lesson detection
- **Kindness keywords**: kind, sharing, helping, caring
- **Courage keywords**: brave, try, scared, courage  
- **Patience keywords**: wait, patient, slowly, calm
- **Gratitude keywords**: thank, grateful, lucky, blessed

**Test Cases**:
1. Story with sharing theme → Should detect kindness lesson
2. Story with trying new things → Should detect courage lesson
3. Story without clear lesson → Should fail validation and retry

### Test LL-2: Natural Lesson Integration
**Objective**: Lessons shown through story, not told directly
- **Avoid**: "Emma learned to be kind."
- **Prefer**: Show Emma helping friend, demonstrating kindness
- Lesson emerges naturally from character actions

## Quality Validation Tests

### Test QV-1: Comprehensive Quality Check
**Objective**: Test all quality validation criteria
- Word count within age range ✓
- Name mentions ≥4 ✓  
- Visual mentions ≥2 ✓
- Life lesson present ✓
- Proper ending ✓
- Age-appropriate vocabulary ✓

**Test Process**:
1. Generate story with known parameters
2. Run validateStoryQuality function
3. Verify all criteria pass
4. Test edge cases (exact boundaries)

### Test QV-2: Quality Score Calculation  
**Objective**: Verify 0-100 quality scoring
- Perfect story: 100 points
- Word count (20pts) + Name mentions (15pts) + Visual mentions (20pts) + Life lesson (20pts) + Proper ending (15pts) + Age appropriate (10pts)
- Partial compliance: Proportional scoring

### Test QV-3: Retry Logic
**Objective**: Test story regeneration on quality failure
- Generate intentionally poor story
- Verify system detects issues
- Confirm retry with enhanced directive
- Check improved quality on second attempt

## Parent/Grandparent Appeal Tests

### Test PA-1: Emotional Resonance
**Objective**: Stories delight children AND touch adult hearts
- Read story aloud to test flow and rhythm
- Check for cozy, memorable imagery
- Verify whimsical metaphors and gentle humor
- Confirm rereadability factor

**Evaluation Criteria**:
- Adult finds story charming and meaningful
- Child remains engaged throughout
- Story creates warm family bonding moment
- Content memorable and quotable

### Test PA-2: Rereadability Factor
**Objective**: Stories remain engaging on multiple readings
- Test same story read 3+ times
- Check for layered meaning adults appreciate
- Verify rhythm remains pleasant
- Confirm details children notice on rereads

## Admin Debug Tools Tests

### Test AD-1: Quality Dashboard (/api/admin/quality)
**Objective**: Admin can monitor story quality metrics
- Shows model usage statistics
- Displays average quality scores
- Lists common quality issues
- Tracks validation success rates

**Expected Data**:
```json
{
  "summary": {
    "totalAnalyzed": 25,
    "averageScore": 87,
    "modelsUsed": ["gpt-4o", "gpt-4o-mini"],
    "validStories": 22,
    "commonIssues": {
      "Not enough visual details": 3,
      "Story missing proper ending": 1
    }
  },
  "results": [...]
}
```

### Test AD-2: Story Debug (/api/admin/story-debug?orderId=...)
**Objective**: Deep story analysis for debugging
- Shows compiled prompt used
- Displays model selection reasoning  
- Provides quality analysis breakdown
- Shows word count vs. target range

**Test Steps**:
1. Generate sample story
2. Call debug endpoint with orderId
3. Verify all debug information present
4. Test with both free trials and paid orders

## Integration Tests

### Test IT-1: End-to-End Free Sample Flow
**Objective**: Complete free sample generation with quality
1. User fills out form (name, age, interests)
2. Optional: Upload photo for character
3. System generates master-quality sample
4. Quality validation passes
5. Sample meets all requirements
6. Character image matches story descriptor

### Test IT-2: End-to-End Paid Story Flow  
**Objective**: Complete paid story generation with quality
1. Customer completes purchase
2. Story generation uses enhanced model
3. Quality validation ensures excellence
4. Final story meets master author standards
5. All quality metrics tracked in admin panel

## Performance Tests

### Test PT-1: Model Response Time
**Objective**: Ensure acceptable generation speed
- Measure time for sample generation (target: <30s)
- Measure time for full story generation (target: <60s)
- Test with quality retry scenarios

### Test PT-2: Quality Validation Speed
**Objective**: Quality checks don't significantly impact performance
- Measure quality validation time (target: <2s)
- Test with various story lengths
- Verify admin endpoints respond quickly

## Regression Tests

### Test RT-1: Existing Features Preserved
**Objective**: Ensure upgrades don't break existing functionality
- Character consistency still works
- Photo upload pipeline intact
- PDF generation unaffected
- Email delivery functional

### Test RT-2: Backward Compatibility
**Objective**: Existing stories and data remain accessible
- Old story orders still viewable
- Existing admin features work
- Historical data preserved

## Success Criteria

### Minimum Acceptance Criteria
- [ ] Age-appropriate word counts enforced
- [ ] Life lessons naturally integrated  
- [ ] Visual descriptors woven naturally
- [ ] Proper endings enforced
- [ ] Model routing works correctly
- [ ] Quality scoring accurate
- [ ] Admin tools functional
- [ ] Free samples are compelling teasers

### Excellence Criteria  
- [ ] Stories feel written by master children's author
- [ ] Parents/grandparents find stories charming
- [ ] Children request rereads
- [ ] Quality scores consistently >85
- [ ] Zero stories require manual intervention
- [ ] Admin tools provide actionable insights

## Test Execution Schedule

1. **Phase 1**: Model routing and basic quality validation
2. **Phase 2**: Age-appropriate content validation  
3. **Phase 3**: Character descriptor integration
4. **Phase 4**: Life lesson detection and integration
5. **Phase 5**: Admin tools testing
6. **Phase 6**: End-to-end integration testing
7. **Phase 7**: Performance and regression testing

## Notes
- Test with real children and parents for authentic feedback
- Monitor quality scores over time for continuous improvement
- Use admin tools to identify and address common issues
- Regular review of generated content for master author quality