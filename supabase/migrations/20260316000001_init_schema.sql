-- supabase/migrations/20260316000001_init_schema.sql

-- 用户扩展信息表（Supabase Auth 已管理 auth.users）
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  display_name text,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- 场景
CREATE TABLE scenarios (
  id serial PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  sort_order int NOT NULL DEFAULT 0
);

-- 关卡
CREATE TABLE levels (
  id serial PRIMARY KEY,
  scenario_id int NOT NULL REFERENCES scenarios ON DELETE CASCADE,
  title text NOT NULL,
  system_prompt text NOT NULL,
  hints text[] NOT NULL DEFAULT '{}',
  sample_answer text,
  max_turns int NOT NULL DEFAULT 10,
  sort_order int NOT NULL DEFAULT 0
);

-- 训练会话
CREATE TABLE training_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles ON DELETE CASCADE,
  level_id int NOT NULL REFERENCES levels,
  messages jsonb NOT NULL DEFAULT '[]',
  score_overall int CHECK (score_overall BETWEEN 0 AND 100),
  score_fluency int CHECK (score_fluency BETWEEN 0 AND 100),
  score_logic int CHECK (score_logic BETWEEN 0 AND 100),
  score_relevance int CHECK (score_relevance BETWEEN 0 AND 100),
  ai_feedback text,
  created_at timestamptz DEFAULT now() NOT NULL,
  completed_at timestamptz
);

-- 用户进度
CREATE TABLE user_progress (
  user_id uuid NOT NULL REFERENCES profiles ON DELETE CASCADE,
  level_id int NOT NULL REFERENCES levels ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'locked'
    CHECK (status IN ('locked', 'available', 'completed')),
  best_score int CHECK (best_score BETWEEN 0 AND 100),
  attempt_count int NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, level_id)
);

-- 新用户注册时自动创建 profile
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, display_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'display_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
