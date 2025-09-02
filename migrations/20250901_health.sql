-- Health tracking for story narration self-healing
-- This migration adds functions and tables to track and repair broken narrations

-- Function to find stories with missing narration
CREATE OR REPLACE FUNCTION find_broken_narrations(max_age_minutes INT)
RETURNS TABLE (
  id VARCHAR,
  story_content TEXT,
  created_at TIMESTAMP
)
LANGUAGE sql STABLE AS $$
  SELECT 
    id,
    story_content,
    created_at
  FROM story_orders
  WHERE created_at < NOW() - (max_age_minutes || ' minutes')::INTERVAL
    AND status = 'completed'
    AND addon_voice = true
    AND (audio_url IS NULL OR audio_url = '')
  LIMIT 100;
$$;

-- Health events tracking table
CREATE TABLE IF NOT EXISTS health_events (
  id BIGSERIAL PRIMARY KEY,
  story_id VARCHAR(255),
  event_type VARCHAR(50) NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_health_events_story_id ON health_events(story_id);
CREATE INDEX IF NOT EXISTS idx_health_events_created_at ON health_events(created_at);

-- Index for finding broken narrations faster
CREATE INDEX IF NOT EXISTS idx_story_orders_narration_check 
ON story_orders(created_at, status, addon_voice, audio_url) 
WHERE status = 'completed' AND addon_voice = true;

-- Function to log health events
CREATE OR REPLACE FUNCTION log_health_event(
  p_story_id VARCHAR,
  p_event_type VARCHAR,
  p_details JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO health_events (story_id, event_type, details)
  VALUES (p_story_id, p_event_type, p_details);
END;
$$ LANGUAGE plpgsql;

-- View for health dashboard
CREATE OR REPLACE VIEW health_dashboard AS
SELECT 
  DATE(created_at) as date,
  event_type,
  COUNT(*) as count,
  COUNT(DISTINCT story_id) as unique_stories
FROM health_events
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at), event_type
ORDER BY date DESC, count DESC;