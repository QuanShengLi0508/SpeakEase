-- supabase/migrations/20260316000002_rls_policies.sql

-- profiles: 用户只能读写自己的数据
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles: owner access"
  ON profiles FOR ALL
  USING (id = auth.uid());

-- scenarios: 公开可读，仅 service_role 可写
ALTER TABLE scenarios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scenarios: public read"
  ON scenarios FOR SELECT
  USING (true);

-- levels: 公开可读
ALTER TABLE levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "levels: public read"
  ON levels FOR SELECT
  USING (true);

-- training_sessions: 用户只能读写自己的会话
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "training_sessions: owner access"
  ON training_sessions FOR ALL
  USING (user_id = auth.uid());

-- user_progress: 用户只能读写自己的进度
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_progress: owner access"
  ON user_progress FOR ALL
  USING (user_id = auth.uid());
