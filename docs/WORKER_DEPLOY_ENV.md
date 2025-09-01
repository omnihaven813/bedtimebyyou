# Worker Deployment Environment Setup

This guide helps you sync environment variables from your Workspace to your Worker deployment on Replit.

## Quick Setup

1. **Print environment variables:**
   ```bash
   npm run print:worker-env
   ```

2. **Copy the KEY=VALUE block** from the output

3. **Configure Worker deployment:**
   - Open Replit Deploy → Your Worker → Environment Variables
   - Paste the block into the environment variables section
   - Redeploy the worker

## Verification

### Check Model Configuration
Visit `/__debug/model` on your web app to confirm `MODEL_TEXT_PROSE` is set to `gpt-5-mini`.

### Admin Environment Check (Optional)
If you have `ADMIN_TOKEN` set:
- Call `/__admin/env-status` with header `x-admin-token: <ADMIN_TOKEN>`
- This shows presence (not values) of all required environment variables

## Required Environment Variables

The script checks for:
- `OPENAI_API_KEY` - Core LLM access
- `MODEL_TEXT_PROSE` - Text model selection
- `REDIS_URL` - Queue system
- `SUPABASE_URL` / `SUPABASE_ANON_KEY` - Database access
- `AUTH_ENABLED` - Feature toggle
- Stripe Price IDs (5 variables for different products)

## Troubleshooting

If variables are missing from your Workspace:
1. Set them in the left-side Secrets panel
2. Re-run `npm run print:worker-env`
3. Update your Worker deployment environment