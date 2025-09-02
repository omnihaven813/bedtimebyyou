# Production Backup & Recovery Guide

## Database Backup Strategy

### Automated Backups (Neon)
- **Point-in-time recovery**: Neon provides automatic PITR up to 7 days
- **Daily snapshots**: Automatic snapshots retained for 30 days  
- **Branch-based backups**: Create dev/staging branches from production

### Manual Backup Commands
```bash
# Export full database
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore from backup
psql $DATABASE_URL < backup_file.sql

# Schema-only backup
pg_dump --schema-only $DATABASE_URL > schema_backup.sql
```

### Critical Data Tables
Priority order for backup/recovery:
1. `story_orders` - Payment and order data
2. `user_sessions` - Active user sessions
3. `system_config` - Application configuration

### Recovery Procedures

#### Full Database Recovery
1. Stop application
2. Restore from latest backup
3. Update environment variables if needed
4. Restart application and verify

#### Partial Data Recovery
1. Identify affected tables
2. Use point-in-time recovery for specific timestamp
3. Merge data carefully to avoid conflicts

### Environment Variables Backup
Store these securely (separate from code):
- `DATABASE_URL`
- `STRIPE_SECRET_KEY`
- `OPENAI_API_KEY`
- `ELEVENLABS_API_KEY`
- `REDIS_URL`

### Application Files Backup
These files contain configuration and should be backed up:
- `config/app.config.json`
- `.env.production` (if used)
- `shared/schema.ts` (for schema recovery)

### Recovery Testing
- Monthly restore test to staging environment
- Verify order processing pipeline
- Test payment flow end-to-end
- Validate story generation queue