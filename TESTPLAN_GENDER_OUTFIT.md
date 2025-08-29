# Test Plan: Gender Field and Interest-Based Outfits

## Overview
This test plan covers the implementation of an inclusive gender field and interest-based outfit system for character generation and illustration.

## Test Scenarios

### 1. Gender Field UI Tests

#### 1.1 Free Trial Form
**Steps:**
1. Navigate to `/free-trial`
2. Check that Gender field appears after Age field
3. Verify dropdown contains 4 options:
   - Girl
   - Boy
   - Non-binary / Another
   - Prefer not to say
4. Verify default selection is "Prefer not to say"
5. Verify helper text: "This helps with pronouns and outfit style (optional)"

**Expected:** Field is optional, defaults to "Prefer not to say", all options selectable

#### 1.2 Story Wizard Form
**Steps:**
1. Navigate to story wizard after checkout
2. In "basics" step, verify Gender field appears
3. Test all 4 gender options
4. Proceed through wizard with each option

**Expected:** Gender field works consistently across all wizard steps

### 2. Pronoun Computation Tests

#### 2.1 Girl Selection
**Steps:**
1. Create free trial with gender="Girl"
2. Check admin endpoint `/api/admin/character/{orderId}`

**Expected Pronouns:**
```json
{
  "pronouns": {
    "subj": "she",
    "obj": "her",
    "possAdj": "her",
    "poss": "hers"
  }
}
```

#### 2.2 Boy Selection
**Steps:**
1. Create free trial with gender="Boy"
2. Check admin endpoint

**Expected Pronouns:**
```json
{
  "pronouns": {
    "subj": "he",
    "obj": "him",
    "possAdj": "his",
    "poss": "his"
  }
}
```

#### 2.3 Non-binary Selection
**Steps:**
1. Create free trial with gender="Non-binary / Another"
2. Check admin endpoint

**Expected Pronouns:**
```json
{
  "pronouns": {
    "subj": "they",
    "obj": "them",
    "possAdj": "their",
    "poss": "theirs"
  }
}
```

#### 2.4 Prefer Not to Say
**Steps:**
1. Create free trial with gender="Prefer not to say" or leave unselected
2. Check admin endpoint

**Expected:** Neutral pronouns (they/them/their/theirs)

### 3. Outfit Descriptor Tests

#### 3.1 Interest-Based Outfit (Golf)
**Steps:**
1. Create story with interests="golf and putting practice"
2. Generate story and check outfit descriptor

**Expected:** "sporty golf outfit with a polo and shorts; comfy sneakers"

#### 3.2 Interest-Based Outfit (Art)
**Steps:**
1. Create story with interests="painting and drawing"
2. Generate story and check outfit descriptor

**Expected:** "paint-splattered apron over comfy tee; rolled sleeves"

#### 3.3 Multiple Interests
**Steps:**
1. Create story with interests="soccer, reading, and dinosaurs"
2. Generate story and check outfit descriptor

**Expected:** First matching interest used (soccer kit) or scene-appropriate outfit

#### 3.4 Scene Override
**Steps:**
1. Create story with interests="soccer"
2. Story mentions "painting in art class"
3. Check image generation prompt

**Expected:** Outfit changes to art-appropriate when scene mentions painting

#### 3.5 Age-Appropriate Modifiers
**Steps:**
1. Test with age=4 (toddler)
2. Test with age=8 (child)
3. Test with age=11 (tween)

**Expected:** Outfit includes age-appropriate notes:
- Age 4-6: "(toddler-friendly)"
- Age 10+: "(tween style)"

### 4. Image Generation Tests

#### 4.1 Outfit in Image Prompt
**Steps:**
1. Create free trial with interests="dance"
2. Check image generation logs

**Expected:** Image prompt includes:
```
OUTFIT: stretchy dancewear and warm-up jacket (age-appropriate; playful and practical; no logos or text)
```

#### 4.2 Outfit Consistency Across Images
**Steps:**
1. Generate story with multiple illustrations
2. Check all image prompts

**Expected:** Same outfit descriptor used across all images for consistency

### 5. Story Prompt Integration Tests

#### 5.1 Pronouns in Story
**Steps:**
1. Generate story with gender="Girl", name="Emma"
2. Check story content

**Expected:** Story uses she/her pronouns naturally for Emma

#### 5.2 Outfit Mentions in Story
**Steps:**
1. Generate story with specific outfit descriptor
2. Check story content

**Expected:** Story may naturally mention outfit details without forcing them

### 6. Safety Filter Tests

#### 6.1 Safe Outfit Terms
**Steps:**
1. Attempt to inject inappropriate outfit terms
2. Check outfit descriptor output

**Expected:** System detects unsafe terms and falls back to:
```
"play-friendly outfit with comfy sneakers; age-appropriate fit"
```

### 7. Admin Endpoint Tests

#### 7.1 View Character Data
**Steps:**
1. Access `/api/admin/character/{orderId}` with admin token
2. Verify response includes:
   - gender
   - pronouns
   - outfitDescriptor
   - availableOutfits

**Expected:** Complete character data with editable fields

#### 7.2 Update Character Gender
**Steps:**
1. POST to `/api/admin/character/{orderId}` with:
```json
{
  "gender": "non-binary"
}
```
2. Verify pronouns updated automatically

**Expected:** Gender and pronouns updated successfully

#### 7.3 Update Outfit Descriptor
**Steps:**
1. POST to `/api/admin/character/{orderId}` with:
```json
{
  "outfitDescriptor": "astronaut outfit with space helmet"
}
```
2. Regenerate image with new outfit

**Expected:** New outfit reflected in subsequent image generation

### 8. Backward Compatibility Tests

#### 8.1 No Gender Provided
**Steps:**
1. Submit form without selecting gender
2. Generate story

**Expected:** 
- Uses neutral pronouns (they/them)
- Outfit based on interests only
- Story generates successfully

#### 8.2 Existing Orders
**Steps:**
1. Check existing orders created before gender field
2. Access via admin endpoint

**Expected:** 
- Gender defaults to "prefer-not-to-say"
- Pronouns default to neutral
- No errors or crashes

### 9. Database Schema Tests

#### 9.1 Storage Verification
**Steps:**
1. Create story order with gender
2. Check database record

**Expected Fields:**
- `childGender`: "girl" | "boy" | "non-binary" | "prefer-not-to-say"
- `childPronouns`: JSON object with pronouns
- `outfitDescriptor`: Text description

#### 9.2 Series Bible Updates
**Steps:**
1. Create subscription series
2. Check series_bible table

**Expected:**
- `child_profile.gender` field populated
- `character_sheet.visual.outfitDescriptor` field populated

### 10. End-to-End Flow Tests

#### 10.1 Complete Free Trial Flow
**Steps:**
1. Navigate to `/free-trial`
2. Fill form with:
   - Name: "Alex"
   - Age: 7
   - Gender: "Non-binary / Another"
   - Interests: "robots and coding"
3. Submit and wait for generation
4. Check story uses they/them pronouns
5. Check illustration shows tech-themed outfit

**Expected:** Complete flow works with proper pronouns and outfit

#### 10.2 Complete Paid Story Flow
**Steps:**
1. Complete checkout
2. Fill story wizard with gender selection
3. Generate story with pronouns and outfit
4. Download PDF

**Expected:** PDF contains story with correct pronouns and character appearance

## Success Criteria
- [ ] All 4 gender options available and selectable
- [ ] Pronouns computed correctly for each option
- [ ] Outfit descriptors match interests
- [ ] Scene overrides work for outfits
- [ ] Safety filter prevents inappropriate outfits
- [ ] Images include outfit in prompts
- [ ] Admin can view and edit gender/outfit
- [ ] Backward compatibility maintained
- [ ] No regressions in existing flows