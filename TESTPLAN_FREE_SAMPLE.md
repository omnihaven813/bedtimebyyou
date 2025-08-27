# Free Sample Flow Test Plan

## Prerequisites
- ALLOW_PROMO environment variable set to "true" 
- PRICE_SUB_MONTHLY environment variable with valid Stripe Price ID
- Stripe promotion codes created (e.g., BETA100 for 100% off)

## Test Scenarios

### 1. Promo Code Checkout Flow
**Steps:**
1. Navigate to /checkout
2. Verify promo code hint appears when ALLOW_PROMO=true
3. Select any package (Single Story recommended for testing)
4. Click "Complete Purchase" 
5. On Stripe checkout page, enter promo code (e.g., BETA100)
6. Complete checkout with $0.00 total

**Expected Results:**
- ✅ Promo hint shows: "Have a promo code? Use code shown in your invite (e.g., BETA100)"
- ✅ Stripe allows promotion code entry
- ✅ Total becomes $0.00 after applying 100% off code
- ✅ Payment processes successfully
- ✅ Redirected to story form

### 2. Free Sample Upsell Detection
**Steps:**
1. Complete story form after free sample checkout
2. Wait for story generation to complete
3. On download page, wait 2 seconds after story completion

**Expected Results:**
- ✅ Upsell modal appears automatically
- ✅ Modal shows: "Loved the story? Continue the 30-day bedtime adventure"
- ✅ "Start the nightly adventure ($19.99/mo)" button present
- ✅ "Maybe later" option available

### 3. Upsell Subscription Flow
**Steps:**
1. Click "Start the nightly adventure" button in upsell modal
2. Complete subscription checkout on Stripe
3. Verify subscription creation

**Expected Results:**
- ✅ Redirected to Stripe subscription checkout
- ✅ Price shows $19.99/month
- ✅ Success redirect to /episodes-today
- ✅ Active subscription created in Stripe

### 4. Duplicate Subscription Prevention
**Steps:**
1. Complete free sample flow
2. Try upsell flow again with same customer
3. Verify no duplicate subscriptions

**Expected Results:**
- ✅ System detects existing subscription
- ✅ Shows "Already Subscribed" message
- ✅ Modal closes automatically

### 5. Non-Free Orders (Control)
**Steps:**
1. Complete regular paid checkout (no promo code)
2. Complete story form and generation
3. Visit download page

**Expected Results:**
- ✅ NO upsell modal appears
- ✅ Standard download experience only

### 6. Email Follow-up
**Steps:**
1. Complete free sample checkout with valid email
2. Wait 5 minutes after story completion

**Expected Results:**
- ✅ Follow-up email sent: "Want a new episode every night? 🌙"
- ✅ Email contains subscription link
- ✅ Professional Bedtime By You branding

## Admin Testing Endpoints

### Debug Free Sample Status
```bash
curl -H "x-admin-token: $ADMIN_TOKEN" \
     "https://www.bedtimebyyou.com/admin/free-sample-debug?session_id=cs_test_xyz123"
```

**Expected Response:**
```json
{
  "sessionId": "cs_test_xyz123",
  "totalAmount": 0,
  "discountAmount": 700,
  "wasPromoApplied": true,
  "eligibleForUpsell": true,
  "hasActiveSubscription": false,
  "customerEmail": "test@example.com"
}
```

### Test Email Preview
```bash
curl -H "x-admin-token: $ADMIN_TOKEN" \
     "https://www.bedtimebyyou.com/admin/email-preview?type=episode1&demo=1"
```

**Expected:** HTML email renders with upsell messaging

## Environment Variables Required
- `ALLOW_PROMO=true` - Enables promo code hint on checkout
- `PRICE_SUB_MONTHLY=price_xxx` - Stripe Price ID for $19.99/month
- `ADMIN_TOKEN=xxx` - For admin endpoints access

## Key Success Metrics
1. **Free Sample Conversion:** Promo codes reduce checkout friction
2. **Upsell Effectiveness:** Modal appears at optimal moment (post-story completion)
3. **Subscription Growth:** Seamless upgrade path to monthly recurring revenue
4. **Email Engagement:** Follow-up nurtures free users toward subscription

## Analytics Testing

### GA4 Event Verification
**Steps:**
1. Enable GA4 DebugView in Google Analytics
2. Navigate through funnel with GA4_ID configured
3. Submit story form and complete checkout

**Expected GA4 Events:**
- ✅ `page_view` events on /checkout, /story-form, /download
- ✅ `generate_lead` event after story form submission
- ✅ `purchase` event after payment webhook processing

### Meta Pixel Event Verification
**Steps:**
1. Install Meta Pixel Helper Chrome extension
2. Navigate through funnel with META_PIXEL_ID configured
3. Check extension icon for event confirmations

**Expected Meta Events:**
- ✅ `PageView` events on all pages
- ✅ `Lead` event after story form submission
- ✅ `Purchase` event after payment completion

### Admin Analytics Debug
**Steps:**
```bash
# Check last 20 analytics events
curl -H "x-admin-token: $ADMIN_TOKEN" \
     "https://your-domain.com/admin/gtm-dump"
```

**Expected Response:**
- ✅ Mix of GA4, Meta, and Server platform events
- ✅ Recent timestamps and event payloads
- ✅ Purchase events with order IDs and amounts

## Common Issues & Solutions
- **Upsell not showing:** Check session_id in URL, verify free sample detection
- **Subscription errors:** Verify PRICE_SUB_MONTHLY environment variable
- **Email delays:** Follow-up emails send after 5-minute delay
- **Duplicate subscriptions:** System checks existing subscriptions before upsell
- **Analytics not firing:** Check VITE_GA4_ID and VITE_META_PIXEL_ID environment variables
- **Debug endpoint empty:** Verify analytics events are being synced from client to server