# Email Template System Test Plan

## Prerequisites
- ADMIN_TOKEN environment variable set for admin endpoints
- SendGrid API key configured
- All email templates created in /emails/ directory
- Template renderer working in /lib/template.js

## Test Checklist

### 1. Preview Endpoints
Test that all email previews render correctly:

```bash
# Story Ready email preview
curl -H "x-admin-token: $ADMIN_TOKEN" "https://<APP_URL>/admin/email-preview?type=storyReady&demo=1"

# Episode 1 email preview  
curl -H "x-admin-token: $ADMIN_TOKEN" "https://<APP_URL>/admin/email-preview?type=episode1&demo=1"

# Magic Link email preview
curl -H "x-admin-token: $ADMIN_TOKEN" "https://<APP_URL>/admin/email-preview?type=magicLink&demo=1"

# Finale email preview
curl -H "x-admin-token: $ADMIN_TOKEN" "https://<APP_URL>/admin/email-preview?type=finale&demo=1"
```

**Expected**: HTML email renders with sample data populated in template variables.

### 2. Admin Email Send
Test sending emails to your inbox:

```bash
curl -X POST \
  -H "x-admin-token: $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"to":"your-email@example.com","type":"storyReady","data":{"parentName":"Test Parent","childName":"Test Child","downloadUrl":"https://example.com/download","accountUrl":"https://example.com/account"}}' \
  "https://<APP_URL>/admin/email-send"
```

**Expected**: Email received in inbox with proper formatting and Bedtime By You branding.

### 3. Stripe Webhook Email Triggers
Use Stripe CLI to trigger webhook events:

```bash
# Trigger one-time purchase completion (should send Story Ready email)
stripe trigger checkout.session.completed

# Trigger subscription payment (should send Episode 1 email)  
stripe trigger invoice.payment_succeeded
```

**Expected**: 
- Story Ready email sent after checkout completion
- Episode 1 email sent after subscription payment
- Emails contain correct child names and URLs

### 4. Series Finale Email
Test finale email when 30-day series completes:

```bash
# Manual trigger via admin endpoint or test data
curl -X POST \
  -H "x-admin-token: $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"to":"your-email@example.com","type":"finale","data":{"childName":"Emma","finalePdfUrl":"https://example.com/finale.pdf","lessonsUrl":"https://example.com/lessons","subscribeUrl":"https://example.com/subscribe"}}' \
  "https://<APP_URL>/admin/email-send"
```

**Expected**: Finale email with celebration messaging and keepsake PDF download.

### 5. Environment & Links Validation
Verify critical elements:

- [ ] APP_URL environment variable is set correctly
- [ ] All email links open to correct pages (download, account, episodes, etc.)
- [ ] Email footer shows "© Bedtime By You"
- [ ] FROM_EMAIL shows "no-reply@bedtimebyyou.com" 
- [ ] REPLY_TO routes to "support@bedtimebyyou.com"

### 6. Error Handling
Test webhook resilience:

- [ ] Webhook continues processing if SendGrid API is unavailable
- [ ] Email errors are logged but don't fail payment processing
- [ ] Invalid template types return appropriate error messages

### 7. Manual Preview Test
Quick manual test:

```bash
curl -H "x-admin-token: $ADMIN_TOKEN" "https://<APP_URL>/admin/email-preview?type=storyReady&demo=1"
```

**Expected**: Returns HTML email that displays properly in browser.

## Success Criteria
- ✅ All four email types preview correctly with sample data
- ✅ Admin send delivers emails to test inbox
- ✅ Stripe webhooks trigger appropriate emails automatically  
- ✅ Finale emails fire when series completes
- ✅ All URLs in emails link to correct app pages
- ✅ Email failures don't break webhook processing
- ✅ Professional Bedtime By You branding throughout