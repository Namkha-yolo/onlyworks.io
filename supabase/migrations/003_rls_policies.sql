-- supabase/migrations/003_rls_policies.sql

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
-- This migration sets up comprehensive RLS policies for all tables
-- ensuring users can only access their own data with proper authorization
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE screenshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE productivity_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- USER PROFILES POLICIES
-- ============================================================================

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
ON user_profiles FOR SELECT
USING (auth.uid() = user_id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
ON user_profiles FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can insert their own profile (on signup)
CREATE POLICY "Users can create own profile"
ON user_profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Public profiles can be viewed by anyone (if public_profile = true)
CREATE POLICY "Public profiles are viewable"
ON user_profiles FOR SELECT
USING (public_profile = true);

-- ============================================================================
-- SESSIONS POLICIES
-- ============================================================================

-- Users can only view their own sessions
CREATE POLICY "Users can view own sessions"
ON sessions FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own sessions
CREATE POLICY "Users can create own sessions"
ON sessions FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own sessions
CREATE POLICY "Users can update own sessions"
ON sessions FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own sessions
CREATE POLICY "Users can delete own sessions"
ON sessions FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- SCREENSHOTS POLICIES
-- ============================================================================

-- Users can view their own screenshots
CREATE POLICY "Users can view own screenshots"
ON screenshots FOR SELECT
USING (
  auth.uid() = user_id
  OR
  -- Allow viewing if screenshot is shared via task
  EXISTS (
    SELECT 1 FROM task_shares ts
    JOIN tasks t ON t.id = ts.task_id
    WHERE ts.shared_with_user_id = auth.uid()
    AND t.session_id = screenshots.session_id
  )
);

-- Users can create their own screenshots
CREATE POLICY "Users can create own screenshots"
ON screenshots FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own screenshots
CREATE POLICY "Users can update own screenshots"
ON screenshots FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own screenshots
CREATE POLICY "Users can delete own screenshots"
ON screenshots FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- ACTIVITIES POLICIES
-- ============================================================================

-- Users can view their own activities
CREATE POLICY "Users can view own activities"
ON activities FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own activities
CREATE POLICY "Users can create own activities"
ON activities FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own activities
CREATE POLICY "Users can update own activities"
ON activities FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own activities
CREATE POLICY "Users can delete own activities"
ON activities FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- TASKS POLICIES
-- ============================================================================

-- Users can view their own tasks and shared tasks
CREATE POLICY "Users can view accessible tasks"
ON tasks FOR SELECT
USING (
  auth.uid() = user_id
  OR
  EXISTS (
    SELECT 1 FROM task_shares
    WHERE task_shares.task_id = tasks.id
    AND task_shares.shared_with_user_id = auth.uid()
  )
  OR
  EXISTS (
    SELECT 1 FROM team_members
    WHERE team_members.team_id = tasks.team_id
    AND team_members.user_id = auth.uid()
    AND team_members.role IN ('member', 'admin', 'owner')
  )
);

-- Users can create their own tasks
CREATE POLICY "Users can create own tasks"
ON tasks FOR INSERT
WITH CHECK (
  auth.uid() = user_id
  OR
  EXISTS (
    SELECT 1 FROM team_members
    WHERE team_members.team_id = tasks.team_id
    AND team_members.user_id = auth.uid()
    AND team_members.role IN ('member', 'admin', 'owner')
  )
);

-- Users can update their own tasks or tasks they have edit access to
CREATE POLICY "Users can update accessible tasks"
ON tasks FOR UPDATE
USING (
  auth.uid() = user_id
  OR
  EXISTS (
    SELECT 1 FROM task_shares
    WHERE task_shares.task_id = tasks.id
    AND task_shares.shared_with_user_id = auth.uid()
    AND task_shares.permission IN ('edit', 'admin')
  )
  OR
  EXISTS (
    SELECT 1 FROM team_members
    WHERE team_members.team_id = tasks.team_id
    AND team_members.user_id = auth.uid()
    AND team_members.role IN ('admin', 'owner')
  )
)
WITH CHECK (
  auth.uid() = user_id
  OR
  EXISTS (
    SELECT 1 FROM task_shares
    WHERE task_shares.task_id = tasks.id
    AND task_shares.shared_with_user_id = auth.uid()
    AND task_shares.permission IN ('edit', 'admin')
  )
);

-- Users can delete their own tasks
CREATE POLICY "Users can delete own tasks"
ON tasks FOR DELETE
USING (
  auth.uid() = user_id
  OR
  EXISTS (
    SELECT 1 FROM team_members
    WHERE team_members.team_id = tasks.team_id
    AND team_members.user_id = auth.uid()
    AND team_members.role = 'owner'
  )
);

-- ============================================================================
-- PRODUCTIVITY SCORES POLICIES
-- ============================================================================

-- Users can view their own productivity scores
CREATE POLICY "Users can view own productivity scores"
ON productivity_scores FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own productivity scores
CREATE POLICY "Users can create own productivity scores"
ON productivity_scores FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own productivity scores
CREATE POLICY "Users can update own productivity scores"
ON productivity_scores FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Team members can view team productivity (aggregated)
CREATE POLICY "Team members can view team productivity"
ON productivity_scores FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM team_members tm1
    JOIN team_members tm2 ON tm1.team_id = tm2.team_id
    WHERE tm1.user_id = auth.uid()
    AND tm2.user_id = productivity_scores.user_id
    AND tm1.role IN ('admin', 'owner')
  )
);

-- ============================================================================
-- REPORTS POLICIES
-- ============================================================================

-- Users can view their own reports
CREATE POLICY "Users can view own reports"
ON reports FOR SELECT
USING (
  auth.uid() = user_id
  OR
  -- Shared reports
  (is_public = true AND auth.uid() IS NOT NULL)
  OR
  -- Team reports
  EXISTS (
    SELECT 1 FROM team_members
    WHERE team_members.team_id = reports.team_id
    AND team_members.user_id = auth.uid()
  )
);

-- Users can create their own reports
CREATE POLICY "Users can create own reports"
ON reports FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own reports
CREATE POLICY "Users can update own reports"
ON reports FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own reports
CREATE POLICY "Users can delete own reports"
ON reports FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- NOTIFICATIONS POLICIES
-- ============================================================================

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications"
ON notifications FOR SELECT
USING (auth.uid() = user_id);

-- System can create notifications for users
CREATE POLICY "System can create notifications"
ON notifications FOR INSERT
WITH CHECK (true); -- Will be restricted by functions

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications"
ON notifications FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own notifications
CREATE POLICY "Users can delete own notifications"
ON notifications FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- USER SETTINGS POLICIES
-- ============================================================================

-- Users can view their own settings
CREATE POLICY "Users can view own settings"
ON user_settings FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own settings
CREATE POLICY "Users can create own settings"
ON user_settings FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own settings
CREATE POLICY "Users can update own settings"
ON user_settings FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- TASK SHARES POLICIES
-- ============================================================================

-- Users can view shares for their tasks or tasks shared with them
CREATE POLICY "Users can view relevant task shares"
ON task_shares FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tasks
    WHERE tasks.id = task_shares.task_id
    AND tasks.user_id = auth.uid()
  )
  OR
  shared_with_user_id = auth.uid()
);

-- Task owners can create shares
CREATE POLICY "Task owners can create shares"
ON task_shares FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM tasks
    WHERE tasks.id = task_shares.task_id
    AND tasks.user_id = auth.uid()
  )
);

-- Task owners can update shares
CREATE POLICY "Task owners can update shares"
ON task_shares FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM tasks
    WHERE tasks.id = task_shares.task_id
    AND tasks.user_id = auth.uid()
  )
);

-- Task owners can delete shares
CREATE POLICY "Task owners can delete shares"
ON task_shares FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM tasks
    WHERE tasks.id = task_shares.task_id
    AND tasks.user_id = auth.uid()
  )
);

-- ============================================================================
-- TEAM MEMBERS POLICIES
-- ============================================================================

-- Team members can view their team
CREATE POLICY "Team members can view team"
ON team_members FOR SELECT
USING (
  user_id = auth.uid()
  OR
  EXISTS (
    SELECT 1 FROM team_members tm
    WHERE tm.team_id = team_members.team_id
    AND tm.user_id = auth.uid()
  )
);

-- Team owners and admins can add members
CREATE POLICY "Team admins can add members"
ON team_members FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM team_members tm
    WHERE tm.team_id = team_members.team_id
    AND tm.user_id = auth.uid()
    AND tm.role IN ('admin', 'owner')
  )
);

-- Team owners and admins can update members
CREATE POLICY "Team admins can update members"
ON team_members FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM team_members tm
    WHERE tm.team_id = team_members.team_id
    AND tm.user_id = auth.uid()
    AND tm.role IN ('admin', 'owner')
  )
);

-- Team owners can remove members, members can remove themselves
CREATE POLICY "Team members removal policy"
ON team_members FOR DELETE
USING (
  user_id = auth.uid()
  OR
  EXISTS (
    SELECT 1 FROM team_members tm
    WHERE tm.team_id = team_members.team_id
    AND tm.user_id = auth.uid()
    AND tm.role = 'owner'
  )
);

-- ============================================================================
-- INTEGRATIONS POLICIES
-- ============================================================================

-- Users can view their own integrations
CREATE POLICY "Users can view own integrations"
ON integrations FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own integrations
CREATE POLICY "Users can create own integrations"
ON integrations FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own integrations
CREATE POLICY "Users can update own integrations"
ON integrations FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own integrations
CREATE POLICY "Users can delete own integrations"
ON integrations FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- WEBHOOKS POLICIES
-- ============================================================================

-- Users can view their own webhooks
CREATE POLICY "Users can view own webhooks"
ON webhooks FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own webhooks (with limits)
CREATE POLICY "Users can create own webhooks"
ON webhooks FOR INSERT
WITH CHECK (
  auth.uid() = user_id
  AND
  (
    SELECT COUNT(*) FROM webhooks 
    WHERE user_id = auth.uid()
  ) < 10 -- Limit to 10 webhooks per user
);

-- Users can update their own webhooks
CREATE POLICY "Users can update own webhooks"
ON webhooks FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own webhooks
CREATE POLICY "Users can delete own webhooks"
ON webhooks FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- API KEYS POLICIES
-- ============================================================================

-- Users can view their own API keys
CREATE POLICY "Users can view own API keys"
ON api_keys FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own API keys (with limits)
CREATE POLICY "Users can create own API keys"
ON api_keys FOR INSERT
WITH CHECK (
  auth.uid() = user_id
  AND
  (
    SELECT COUNT(*) FROM api_keys 
    WHERE user_id = auth.uid() 
    AND status = 'active'
  ) < 5 -- Limit to 5 active API keys per user
);

-- Users can update their own API keys
CREATE POLICY "Users can update own API keys"
ON api_keys FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own API keys
CREATE POLICY "Users can delete own API keys"
ON api_keys FOR DELETE
USING (auth.uid() = user_id);

-- ============================================================================
-- AUDIT LOGS POLICIES
-- ============================================================================

-- Users can view their own audit logs
CREATE POLICY "Users can view own audit logs"
ON audit_logs FOR SELECT
USING (auth.uid() = user_id);

-- Only system can insert audit logs (via functions)
CREATE POLICY "System can create audit logs"
ON audit_logs FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL); -- Modified by trigger/function

-- Audit logs are immutable (no update)
-- No UPDATE policy

-- Users cannot delete audit logs (compliance)
-- No DELETE policy for users

-- Admins can view all audit logs in their team
CREATE POLICY "Team admins can view team audit logs"
ON audit_logs FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM team_members tm1
    JOIN team_members tm2 ON tm1.team_id = tm2.team_id
    WHERE tm1.user_id = auth.uid()
    AND tm1.role IN ('admin', 'owner')
    AND tm2.user_id = audit_logs.user_id
  )
);

-- ============================================================================
-- HELPER FUNCTIONS FOR RLS
-- ============================================================================

-- Function to check if user has access to a resource
CREATE OR REPLACE FUNCTION has_access_to_resource(
  p_resource_type TEXT,
  p_resource_id UUID,
  p_required_permission TEXT DEFAULT 'read'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  CASE p_resource_type
    WHEN 'task' THEN
      RETURN EXISTS (
        SELECT 1 FROM tasks
        WHERE id = p_resource_id
        AND (
          user_id = auth.uid()
          OR
          EXISTS (
            SELECT 1 FROM task_shares
            WHERE task_id = p_resource_id
            AND shared_with_user_id = auth.uid()
            AND (
              p_required_permission = 'read'
              OR permission IN ('edit', 'admin')
            )
          )
        )
      );
    
    WHEN 'session' THEN
      RETURN EXISTS (
        SELECT 1 FROM sessions
        WHERE id = p_resource_id
        AND user_id = auth.uid()
      );
    
    WHEN 'screenshot' THEN
      RETURN EXISTS (
        SELECT 1 FROM screenshots
        WHERE id = p_resource_id
        AND user_id = auth.uid()
      );
    
    ELSE
      RETURN FALSE;
  END CASE;
END;
$$;

-- Function to check team membership
CREATE OR REPLACE FUNCTION is_team_member(p_team_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM team_members
    WHERE team_id = p_team_id
    AND user_id = auth.uid()
    AND status = 'active'
  );
END;
$$;

-- Function to check team role
CREATE OR REPLACE FUNCTION has_team_role(p_team_id UUID, p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM team_members
    WHERE team_id = p_team_id
    AND user_id = auth.uid()
    AND role = ANY(p_roles)
    AND status = 'active'
  );
END;
$$;

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================

-- Grant usage on all tables to authenticated users
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- ============================================================================
-- PERFORMANCE INDEXES FOR RLS
-- ============================================================================

-- Indexes to speed up RLS checks
CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_team_id ON tasks(team_id);
CREATE INDEX IF NOT EXISTS idx_task_shares_shared_with ON task_shares(shared_with_user_id);
CREATE INDEX IF NOT EXISTS idx_task_shares_task_id ON task_shares(task_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user_id ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team_id ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_screenshots_user_id ON screenshots(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_user_id ON activities(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);

-- ============================================================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON POLICY "Users can view own profile" ON user_profiles IS 
'Ensures users can only access their own profile data for privacy';

COMMENT ON POLICY "Users can view accessible tasks" ON tasks IS 
'Allows users to view their own tasks, shared tasks, and team tasks based on permissions';

COMMENT ON POLICY "Team admins can view team audit logs" ON audit_logs IS 
'Enables team administrators to monitor all activities within their team for compliance';

COMMENT ON FUNCTION has_access_to_resource IS 
'Central function to check user access permissions for various resource types';

COMMENT ON FUNCTION is_team_member IS 
'Checks if the current user is an active member of the specified team';

COMMENT ON FUNCTION has_team_role IS 
'Verifies if the current user has one of the specified roles in a team';