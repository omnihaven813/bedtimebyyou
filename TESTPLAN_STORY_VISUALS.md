# Test Plan: Premium Prose + Consistent Visuals Stack

## Overview
Comprehensive test plan for the premium prose and consistent visuals system featuring GPT-5 prose, lifestyle Pixar illustrations, and 5-image sets for $7 stories.

## Model Routing Tests

### Test MR-1: GPT-5 Model Selection
**Objective**: Verify GPT-5 model usage for premium content
- **Sample stories**: Should use MODEL_TEXT_PROSE (gpt-5-mini)
- **Paid stories**: Should use MODEL_TEXT_PROSE for subscriber/finale/paid_oneoff
- **Previews**: Should use MODEL_TEXT_PROSE for enhanced quality
- **Default operations**: Should use MODEL_TEXT_DEFAULT (gpt-4o-mini)

**Test Steps**:
1. Generate free sample story → Verify model logged as gpt-5-mini
2. Generate paid story → Verify model logged as gpt-5-mini  
3. Generate preview → Verify model logged as gpt-5-mini
4. Check admin debug endpoint → Verify model usage tracking

## Free Sample Tests (200 words)

### Test FS-1: Sample Quality Standards
**Objective**: Validate free sample teaser meets premium standards
- **Word count**: 180-220 words (teaser length)
- **Name mentions**: ≥4 times naturally woven
- **Visual details**: ≥2 mentions from Character Visuals (hair/eyes/outfit)
- **Safe conflict**: Include small, safe conflict (lost item, puzzle, mix-up)
- **Ending**: Must end with "The End. To be continued..."
- **Model**: Uses GPT-5 prose for premium quality

**Test Case**: 6-year-old Emma, loves unicorns, brown curly hair, blue eyes, red dress

**Expected Output**:
```
Title: Emma and the Missing Unicorn Bell
Emma's brown curls bounced as she searched the enchanted garden. Her blue eyes sparkled with determination in her favorite red dress. The magical unicorn's bell had gone missing, and without it, the garden's flowers were losing their shimmer.

"Don't worry, Starlight," Emma whispered to the concerned unicorn, gently stroking its silvery mane. "We'll find your bell together."

They searched behind rainbow rocks and under singing mushrooms. Emma's red dress fluttered as she climbed the Whispering Willow, her curls catching the golden light. Finally, a tiny giggle led them to a family of pixies who had borrowed the bell for their morning dance.

"We're sorry!" chirped the pixies. "We just loved its beautiful sound!"

Emma smiled kindly. "You can borrow it sometimes, but Starlight needs it to keep the garden magical."

The pixies returned the bell with grateful hearts, and the garden bloomed brighter than ever. Emma had learned that sharing and understanding could solve any problem.

The End. To be continued...
```

**Quality Checks**:
- [ ] 180-220 words ✓
- [ ] Emma mentioned ≥4 times ✓
- [ ] Visual details: brown curls, blue eyes, red dress ✓
- [ ] Safe conflict: missing bell ✓
- [ ] Life lesson: kindness and sharing ✓
- [ ] Proper ending ✓
- [ ] GPT-5 model used ✓

### Test FS-2: Sample Image Generation
**Objective**: Verify lifestyle illustration quality for samples
- **Image count**: 1 lifestyle image
- **Style**: Pixar 3D animation, not headshot
- **Scene**: Full body or ¾ view, environment/props
- **Consistency**: Uses same visual descriptor as story

**Expected**: Emma with brown curls, blue eyes, red dress in enchanted garden with unicorn

## Paid Story Tests (Age-Based Word Counts)

### Test PS-1: Age 4 Story (400-600 words)
**Objective**: Validate full story quality for younger children
- **Word count**: 400-600 words
- **Complexity**: Simple sentences, easy vocabulary
- **Name mentions**: ≥4 times
- **Visual details**: ≥2 mentions naturally woven
- **Safe conflict**: Age-appropriate challenge
- **Life lesson**: Clear but gentle
- **Ending**: "The End."
- **Images**: 5-image set (cover, lifestyle, conflict, resolution, drift)

**Test Case**: 4-year-old Max, loves dinosaurs, blonde hair, green eyes, blue shirt

### Test PS-2: Age 7 Story (600-800 words)
**Objective**: Validate story quality for middle age group
- **Word count**: 600-800 words
- **Complexity**: Snappy dialogue, light humor, short scenes
- **Content**: Fun, adventurous, page-turning
- **Images**: Full 5-image set with role-specific scenes

**Test Case**: 7-year-old Sofia, loves art, black hair, brown eyes, purple outfit

### Test PS-3: Age 9 Story (800-1000 words)
**Objective**: Validate story quality for older children
- **Word count**: 800-1000 words
- **Complexity**: More adventurous detail, still bedtime-safe
- **Dialogue**: Lively and engaging
- **Images**: Premium 5-image set

**Test Case**: 9-year-old Alex, loves space exploration, red hair, blue eyes, astronaut outfit

## Image Generation Tests

### Test IG-1: 5-Image Set Roles
**Objective**: Verify all 5 image roles generate correctly
- **Cover**: Head-and-shoulders portrait, warm smile
- **Lifestyle**: Full body action scene with environment
- **Conflict**: Safe conflict moment with props
- **Resolution**: Problem-solving scene with positive body language
- **Drift**: Cozy nighttime wind-down scene

**Quality Checks**:
- [ ] All images use same visual descriptor
- [ ] No text appears in any image
- [ ] Lifestyle images avoid simple headshots
- [ ] Consistent Pixar 3D animation style
- [ ] Age-appropriate and bedtime-safe content

### Test IG-2: Scene Generation
**Objective**: Verify scene snippets generate from interests or story content
- **From interests**: "loves soccer" → "kicking a colorful soccer ball in an enchanted meadow"
- **From story**: Extract action scenes from generated story content
- **Quality**: Scenes should be imaginative and child-appropriate

### Test IG-3: Headshot Detection and Retry
**Objective**: Test retry logic for lifestyle images
- If lifestyle image is detected as headshot-only
- System should retry with "full-body or ¾ view, avoid simple headshot; show environment/props"
- Maximum 2 retries before accepting result

## Visual Descriptor Consistency Tests

### Test VD-1: Descriptor Storage and Reuse
**Objective**: Visual descriptors persist and remain consistent
- **One-off stories**: Store in orders.visual_descriptor + descriptor_json
- **Subscriptions**: Store in series_bible.character_sheet.visual_descriptor
- **Avatar photos**: Store orders.avatar_url or series_bible.avatar_url
- **Consistency**: Same descriptor used in both story text and image generation

**Test Process**:
1. Create character with traits or upload photo
2. Generate story → Verify descriptor in text
3. Generate images → Verify same descriptor used
4. Check database → Verify descriptor stored correctly

### Test VD-2: Natural Visual Integration
**Objective**: Visual details woven naturally, not as lists
- **Invalid**: "Emma had brown curly hair, blue eyes, and wore a red dress."
- **Valid**: "Emma's brown curls bounced as she skipped. Her blue eyes sparkled with excitement in her favorite red dress."

## Conflict Detection Tests

### Test CD-1: Safe Conflict Presence
**Objective**: Stories include age-appropriate conflicts
- **Keywords**: lost, stuck, problem, solve, fix, find, tricky, puzzle
- **Types**: Lost item, tricky puzzle, silly mix-up, friendly competition
- **Safety**: Never scary, always resolvable, builds confidence

**Test Cases**:
- Missing toy story → Should detect "lost" and "find"
- Puzzle adventure → Should detect "tricky" and "solve"
- Mix-up scenario → Should detect "problem" and "fix"

### Test CD-2: Conflict Resolution
**Objective**: Conflicts resolve with life lessons
- **Kindness**: Helping others, sharing, caring
- **Courage**: Trying new things, facing challenges
- **Patience**: Waiting, taking time, staying calm
- **Gratitude**: Appreciating what we have, saying thanks

## Quality Guardrails Tests

### Test QG-1: Enhanced Quality Validation
**Objective**: Comprehensive quality checks with scoring
- **Word count** (20pts): Age-appropriate range
- **Name mentions** (15pts): ≥4 natural uses
- **Visual mentions** (20pts): ≥2 natural integrations
- **Life lesson** (20pts): Clear lesson keyword detection
- **Conflict presence** (10pts): Safe conflict detected
- **Proper ending** (15pts): Correct ending format

**Target Score**: ≥85 for premium quality

### Test QG-2: Retry Logic
**Objective**: System retries low-quality outputs
- If quality score <85 or missing requirements
- Retry with enhanced directive: "Tighten to age-appropriate length; include safe conflict and 2 visual details; bedtime cadence."
- Maximum 1 retry attempt
- Log retry reason and improved score

## Subscription Image Tests

### Test SI-1: Daily Image Counts
**Objective**: Correct image counts for subscription days
- **Default days**: 2 images (lifestyle + drift)
- **Milestone days** (7,14,21,30): 5 images (full set)
- **Consistency**: Visual descriptor maintained across all episodes

### Test SI-2: Milestone Image Quality
**Objective**: Milestone days get premium 5-image treatment
- Day 7 story → 5 images with all roles
- Day 14 story → 5 images with all roles
- Day 21 story → 5 images with all roles
- Day 30 story → 5 images with all roles

## Admin Debug Tests

### Test AD-1: Story Debug Endpoint
**Objective**: `/admin/story-debug?orderId=...` provides comprehensive info
- Shows compiled system + user prompts
- Displays model used (should be gpt-5-mini for premium)
- Provides quality analysis breakdown
- Shows word count vs target range
- Lists any retry attempts and reasons

### Test AD-2: Image Prompt Preview
**Objective**: `/admin/image-prompt-preview?orderId=...` shows image generation details
- Compiled prompts for each image role
- Visual descriptor used
- Scene snippet generated
- Retry/quality information
- Similarity scores (if avatar baseline exists)

## Integration Tests

### Test IT-1: End-to-End Premium Flow
**Objective**: Complete premium story creation
1. User selects traits or uploads photo
2. System generates visual descriptor
3. Story generated with GPT-5 prose
4. Quality validation ensures standards
5. 5 images generated with different roles
6. All content uses consistent visual descriptor
7. Final delivery includes story + images

### Test IT-2: Free Sample to Paid Conversion
**Objective**: Consistent experience from sample to purchase
1. Generate free sample with visual descriptor
2. User purchases full story
3. Paid story uses same visual descriptor
4. Images match sample illustration style
5. Character appearance consistent throughout

## Performance Tests

### Test PT-1: Generation Speed
**Objective**: Acceptable generation times despite quality focus
- Sample generation: <45 seconds
- Full story + 5 images: <5 minutes
- Quality validation: <3 seconds per check

### Test PT-2: Model Cost Optimization
**Objective**: Appropriate model usage for value
- Premium content (samples, paid) uses GPT-5
- Admin/internal operations use GPT-4o-mini
- Track token usage and costs per story type

## Success Criteria

### Minimum Acceptance Criteria
- [ ] GPT-5 prose for all premium content
- [ ] Age-appropriate word counts enforced
- [ ] Safe conflicts included in all stories
- [ ] Life lessons naturally integrated
- [ ] Visual descriptors woven naturally (≥2 mentions)
- [ ] 5-image sets for $7 stories
- [ ] Lifestyle images avoid headshots
- [ ] Quality scoring ≥85 for premium content
- [ ] Admin debug tools functional

### Excellence Criteria
- [ ] Stories feel written by master children's author
- [ ] Page-turning quality with lively dialogue
- [ ] Parents find stories engaging and meaningful
- [ ] Children request rereads
- [ ] Images enhance story experience
- [ ] Visual consistency maintained across all content
- [ ] Quality scores consistently >90
- [ ] Zero manual intervention needed

## Test Execution Notes
- Test with real character data, not placeholders
- Use actual story content for validation
- Monitor admin logs for model usage tracking
- Validate both text and image quality together
- Test edge cases (very young/old ages, unusual interests)
- Verify retry logic triggers and improves quality