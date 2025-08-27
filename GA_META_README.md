# Google Analytics 4 & Meta Pixel Integration

## Overview

Bedtime by You tracks key funnel events using GA4 and Meta Pixel for conversion optimization and audience insights.

## Tracked Events

### Google Analytics 4 Events
1. **page_view** - Fired on every page navigation
   - Automatically tracked via useAnalytics hook
   - Includes page_path parameter

2. **generate_lead** - Fired when story form is submitted
   - Triggered after successful story form submission
   - Includes currency: 'USD', value: 7.00
   - Contains form data (child name, age, story type)

3. **purchase** - Fired when order transitions to 'paid' status
   - Triggered server-side after webhook confirms payment
   - Includes transaction_id, currency, value
   - Synced to client-side buffer for admin debug

### Meta Pixel Events
1. **PageView** - Fired on every page navigation
   - Automatically tracked via useAnalytics hook
   - Standard Meta Pixel page view event

2. **Lead** - Fired when story form is submitted
   - Triggered after successful story form submission
   - Includes currency: 'USD', value: 7.00
   - Contains form data payload

3. **Purchase** - Fired when order transitions to 'paid' status
   - Triggered server-side after webhook confirms payment
   - Includes currency, value, order_id
   - Synced to client-side buffer for admin debug

## Environment Variables

### Required for GA4
```bash
VITE_GA4_ID=G-XXXXXXXXXX  # Your GA4 Measurement ID
```

### Required for Meta Pixel
```bash
VITE_META_PIXEL_ID=123456789012345  # Your Meta Pixel ID
```

## Setup Instructions

### Google Analytics 4 Setup
1. Create GA4 property at https://analytics.google.com
2. Get your Measurement ID (starts with G-)
3. Add VITE_GA4_ID to your environment variables
4. Events will appear in GA4 DebugView and Reports

### Meta Pixel Setup
1. Create Meta Pixel in Meta Business Manager
2. Copy your Pixel ID (15-digit number)
3. Add VITE_META_PIXEL_ID to your environment variables
4. Events will appear in Meta Events Manager

## Verification & Testing

### GA4 DebugView
1. Go to GA4 → Configure → DebugView
2. Visit your site in a new browser window
3. Verify events appear in real-time:
   - page_view events on navigation
   - generate_lead events after story form submission
   - purchase events after payment completion

### Meta Pixel Helper (Chrome Extension)
1. Install Meta Pixel Helper extension
2. Visit your site and check extension icon
3. Verify events fire correctly:
   - Green checkmark = events firing properly
   - Yellow/red = issues detected
   - Click extension to see event details

### Meta Events Manager
1. Go to Meta Business Manager → Events Manager
2. Select your pixel
3. Go to Test Events tab
4. Enter your browser's Test Event Code
5. Navigate site and verify events appear

## Admin Debug Tools

### GTM Debug Dump
Access the last 20 analytics events:
```bash
curl -H "x-admin-token: YOUR_ADMIN_TOKEN" \
     "https://your-domain.com/admin/gtm-dump"
```

Response includes:
- Event timestamps
- Event names (page_view, generate_lead, purchase)
- Platform (GA4, Meta, Server)
- Full event payload data

### Event Flow Verification
1. **Page View**: Visit any page → Check GA4 DebugView + Meta Pixel Helper
2. **Lead Generation**: Submit story form → Check both platforms
3. **Purchase**: Complete checkout → Verify purchase events
4. **Admin Check**: GET /admin/gtm-dump → Verify all events logged

## Troubleshooting

### Events Not Firing
- Check browser console for JavaScript errors
- Verify environment variables are set correctly
- Ensure GA4_ID starts with "G-" and Meta Pixel ID is numeric
- Check ad blockers aren't blocking analytics scripts

### Missing Purchase Events
- Verify webhook processing is working (check server logs)
- Confirm orders transition to 'paid' status correctly
- Check /admin/gtm-dump for server-side purchase events

### GA4 DebugView Empty
- Enable Debug mode by adding ?debug=1 to URLs
- Check that GA4_ID is correctly formatted
- Verify gtag script loads properly (no 404s)

### Meta Pixel Issues
- Use Meta Pixel Helper to diagnose issues
- Check Events Manager for error reports
- Verify pixel fires on page load (PageView event)

## Event Data Structure

### Lead Event Payload
```json
{
  "childName": "Emma",
  "age": 6,
  "storyType": "single",
  "orderId": "ord_abc123",
  "currency": "USD",
  "value": 7.00
}
```

### Purchase Event Payload
```json
{
  "orderId": "ord_abc123",
  "sessionId": "cs_test_xyz",
  "totalAmount": 700,
  "currency": "USD",
  "customerEmail": "parent@example.com",
  "storyType": "single",
  "hasIllustration": true,
  "hasExtraImages": false
}
```

## Best Practices

1. **Privacy Compliance**: Events don't include personally identifiable information beyond email
2. **Value Tracking**: All monetary events include currency and value for ROI analysis
3. **Funnel Analysis**: Events are structured for complete funnel tracking
4. **Debug Access**: Admin endpoints provide quick event verification without external dashboards