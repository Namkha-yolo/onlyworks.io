-- supabase/migrations/002_storage_buckets.sql

-- ============================================================================
-- STORAGE BUCKETS SETUP
-- ============================================================================
-- This migration creates and configures storage buckets for:
-- 1. Screenshots (automatic captures)
-- 2. Profile avatars
-- 3. Report exports
-- 4. Task attachments
-- ============================================================================

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, avif_autodetection, file_size_limit, allowed_mime_types)
VALUES 
  (
    'screenshots',
    'screenshots',
    false,
    false,
    5242880, -- 5MB limit per screenshot
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  ),
  (
    'avatars',
    'avatars',
    true, -- Public for profile pictures
    true, -- Enable AVIF auto-detection for better compression
    1048576, -- 1MB limit for avatars
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif']
  ),
  (
    'exports',
    'exports',
    false,
    false,
    52428800, -- 50MB limit for exports
    ARRAY['application/pdf', 'text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/json']
  ),
  (
    'attachments',
    'attachments',
    false,
    false,
    10485760, -- 10MB limit for attachments
    ARRAY['image/*', 'application/pdf', 'text/*', 'application/vnd.*', 'application/zip']
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  public = EXCLUDED.public,
  avif_autodetection = EXCLUDED.avif_autodetection,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ============================================================================
-- STORAGE POLICIES
-- ============================================================================

-- Screenshots bucket policies
CREATE POLICY "Users can upload their own screenshots"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'screenshots' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own screenshots"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'screenshots' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own screenshots"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'screenshots' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own screenshots"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'screenshots' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Avatars bucket policies (public read, authenticated write)
CREATE POLICY "Anyone can view avatars"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'avatars' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'avatars' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own avatar"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'avatars' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Exports bucket policies
CREATE POLICY "Users can create their own exports"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'exports' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own exports"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'exports' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own exports"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'exports' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Attachments bucket policies
CREATE POLICY "Users can upload attachments"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'attachments' AND
  auth.uid() IS NOT NULL
);

CREATE POLICY "Users can view attachments they have access to"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'attachments' AND
  (
    -- User owns the attachment
    auth.uid()::text = (storage.foldername(name))[1]
    OR
    -- User has access through task sharing (check task_shares table)
    EXISTS (
      SELECT 1 FROM task_shares ts
      JOIN tasks t ON t.id = ts.task_id
      WHERE ts.shared_with_user_id = auth.uid()
      AND t.attachment_path = storage.filename(name)
    )
  )
);

CREATE POLICY "Users can update their own attachments"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'attachments' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own attachments"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'attachments' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- ============================================================================
-- STORAGE FUNCTIONS
-- ============================================================================

-- Function to get storage usage for a user
CREATE OR REPLACE FUNCTION get_user_storage_usage(user_id UUID)
RETURNS TABLE (
  bucket_name TEXT,
  file_count BIGINT,
  total_size BIGINT,
  last_uploaded TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    so.bucket_id::TEXT as bucket_name,
    COUNT(*)::BIGINT as file_count,
    COALESCE(SUM((so.metadata->>'size')::BIGINT), 0)::BIGINT as total_size,
    MAX(so.created_at) as last_uploaded
  FROM storage.objects so
  WHERE so.owner = user_id
    AND so.bucket_id IN ('screenshots', 'avatars', 'exports', 'attachments')
  GROUP BY so.bucket_id;
END;
$$;

-- Function to clean up old screenshots (retention policy)
CREATE OR REPLACE FUNCTION cleanup_old_screenshots(days_to_keep INTEGER DEFAULT 30)
RETURNS TABLE (
  deleted_count INTEGER,
  freed_space BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted_count INTEGER := 0;
  v_freed_space BIGINT := 0;
BEGIN
  -- Delete screenshots older than specified days
  WITH deleted AS (
    DELETE FROM storage.objects
    WHERE bucket_id = 'screenshots'
      AND created_at < NOW() - INTERVAL '1 day' * days_to_keep
    RETURNING (metadata->>'size')::BIGINT as size
  )
  SELECT 
    COUNT(*)::INTEGER,
    COALESCE(SUM(size), 0)::BIGINT
  INTO v_deleted_count, v_freed_space
  FROM deleted;
  
  -- Also clean up related database records
  DELETE FROM screenshots
  WHERE created_at < NOW() - INTERVAL '1 day' * days_to_keep;
  
  RETURN QUERY SELECT v_deleted_count, v_freed_space;
END;
$$;

-- Function to generate signed URL for private files
CREATE OR REPLACE FUNCTION generate_signed_url(
  p_bucket_id TEXT,
  p_path TEXT,
  p_expires_in INTEGER DEFAULT 3600
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_url TEXT;
BEGIN
  -- Check if user has access to the file
  IF NOT EXISTS (
    SELECT 1 FROM storage.objects
    WHERE bucket_id = p_bucket_id
      AND name = p_path
      AND (
        -- Public bucket
        bucket_id IN (SELECT id FROM storage.buckets WHERE public = true)
        OR
        -- User owns the file
        auth.uid()::text = (storage.foldername(name))[1]
        OR
        -- User has shared access (for attachments)
        (bucket_id = 'attachments' AND EXISTS (
          SELECT 1 FROM task_shares ts
          JOIN tasks t ON t.id = ts.task_id
          WHERE ts.shared_with_user_id = auth.uid()
          AND t.attachment_path = storage.filename(name)
        ))
      )
  ) THEN
    RAISE EXCEPTION 'Access denied to file';
  END IF;
  
  -- Generate signed URL using Supabase's internal function
  -- Note: This is a simplified version. In production, use Supabase client SDK
  v_url := format(
    '%s/storage/v1/object/sign/%s/%s?token=%s&expires_in=%s',
    current_setting('app.supabase_url'),
    p_bucket_id,
    p_path,
    encode(gen_random_bytes(32), 'base64'),
    p_expires_in
  );
  
  RETURN v_url;
END;
$$;

-- Function to copy files between buckets
CREATE OR REPLACE FUNCTION copy_storage_object(
  source_bucket TEXT,
  source_path TEXT,
  dest_bucket TEXT,
  dest_path TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_metadata JSONB;
  v_owner UUID;
BEGIN
  -- Get source file metadata
  SELECT metadata, owner
  INTO v_metadata, v_owner
  FROM storage.objects
  WHERE bucket_id = source_bucket
    AND name = source_path
    AND auth.uid() = owner;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Copy the object (simplified - in production use storage API)
  INSERT INTO storage.objects (bucket_id, name, owner, metadata)
  VALUES (dest_bucket, dest_path, v_owner, v_metadata);
  
  RETURN TRUE;
END;
$$;

-- ============================================================================
-- STORAGE TRIGGERS
-- ============================================================================

-- Trigger to update user's storage quota
CREATE OR REPLACE FUNCTION update_storage_quota()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_user_id UUID;
  v_total_usage BIGINT;
  v_quota_limit BIGINT;
BEGIN
  -- Get user ID from the path
  v_user_id := (storage.foldername(NEW.name))[1]::UUID;
  
  -- Calculate total storage usage
  SELECT COALESCE(SUM((metadata->>'size')::BIGINT), 0)
  INTO v_total_usage
  FROM storage.objects
  WHERE owner = v_user_id;
  
  -- Get user's quota limit based on subscription
  SELECT 
    CASE 
      WHEN subscription_tier = 'premium' THEN 10737418240 -- 10GB
      WHEN subscription_tier = 'pro' THEN 53687091200 -- 50GB
      ELSE 1073741824 -- 1GB for free tier
    END
  INTO v_quota_limit
  FROM user_profiles
  WHERE user_id = v_user_id;
  
  -- Check if quota exceeded
  IF v_total_usage > v_quota_limit THEN
    RAISE EXCEPTION 'Storage quota exceeded. Please upgrade your plan.';
  END IF;
  
  -- Update user's storage usage
  UPDATE user_profiles
  SET 
    storage_used = v_total_usage,
    updated_at = NOW()
  WHERE user_id = v_user_id;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER check_storage_quota
  BEFORE INSERT ON storage.objects
  FOR EACH ROW
  EXECUTE FUNCTION update_storage_quota();

-- Trigger to auto-delete old exports
CREATE OR REPLACE FUNCTION auto_cleanup_exports()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Delete exports older than 7 days
  DELETE FROM storage.objects
  WHERE bucket_id = 'exports'
    AND created_at < NOW() - INTERVAL '7 days';
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER cleanup_old_exports
  AFTER INSERT ON storage.objects
  FOR EACH ROW
  WHEN (NEW.bucket_id = 'exports')
  EXECUTE FUNCTION auto_cleanup_exports();

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Index for faster file lookups by user
CREATE INDEX IF NOT EXISTS idx_storage_objects_owner 
ON storage.objects(owner) 
WHERE bucket_id IN ('screenshots', 'avatars', 'exports', 'attachments');

-- Index for cleanup operations
CREATE INDEX IF NOT EXISTS idx_storage_objects_created_at 
ON storage.objects(created_at) 
WHERE bucket_id = 'screenshots';

-- Index for file size queries
CREATE INDEX IF NOT EXISTS idx_storage_objects_size 
ON storage.objects((metadata->>'size')::BIGINT) 
WHERE bucket_id IN ('screenshots', 'avatars', 'exports', 'attachments');

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================

-- Grant necessary permissions to authenticated users
GRANT USAGE ON SCHEMA storage TO authenticated;
GRANT ALL ON storage.objects TO authenticated;
GRANT ALL ON storage.buckets TO authenticated;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION get_user_storage_usage(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION generate_signed_url(TEXT, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION copy_storage_object(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- Admin-only functions
GRANT EXECUTE ON FUNCTION cleanup_old_screenshots(INTEGER) TO service_role;

-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON FUNCTION get_user_storage_usage IS 'Returns storage usage statistics for a specific user across all buckets';
COMMENT ON FUNCTION cleanup_old_screenshots IS 'Removes screenshots older than specified days (default 30) to manage storage';
COMMENT ON FUNCTION generate_signed_url IS 'Creates temporary signed URLs for private file access';
COMMENT ON FUNCTION copy_storage_object IS 'Copies files between storage buckets with permission checks';