# 社恐沟通演讲训练器 MVP 实施计划

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建社恐沟通演讲训练器 MVP，支持用户注册登录、场景关卡选择、AI 文字对话训练、结构化评分反馈、个人训练记录。

**Architecture:** Next.js 14 App Router 前端 + Supabase（PostgreSQL + Auth + Edge Functions）后端。前端通过 SSE 接收 AI 流式回复，所有 AI API Key 仅存于 Edge Function 环境变量中，不暴露给客户端。

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, Zustand, Supabase, DeepSeek V3, Vitest, Playwright

---

## Chunk 1: 项目初始化与基础配置

### Task 1: 初始化 Next.js 项目

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tailwind.config.ts`
- Create: `next.config.ts`
- Create: `.env.local.example`
- Create: `.gitignore`

- [ ] **Step 1: 创建 Next.js 项目**

```bash
cd "/Users/lqs1314/Desktop/社恐沟通演讲训练器"
npx create-next-app@latest . \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*" \
  --no-turbopack
```

- [ ] **Step 2: 安装依赖**

```bash
npm install @supabase/supabase-js @supabase/ssr zustand
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @playwright/test
```

- [ ] **Step 3: 创建环境变量模板**

创建 `.env.local.example`：
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

创建 `.env.local`（填入真实值，不提交 git）

- [ ] **Step 4: 更新 .gitignore**

确认 `.env.local` 在 `.gitignore` 中（create-next-app 默认已添加）

- [ ] **Step 5: 验证项目启动**

```bash
npm run dev
```
Expected: 浏览器打开 http://localhost:3000 可以看到默认 Next.js 页面

- [ ] **Step 6: 提交**

```bash
git add -A
git commit -m "chore: initialize Next.js project with TypeScript and Tailwind"
```

---

### Task 2: 配置 Vitest 与全局样式

**Files:**
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Modify: `src/app/globals.css`
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`

- [ ] **Step 1: 创建 vitest.config.ts**

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
})
```

- [ ] **Step 2: 创建 vitest.setup.ts**

```typescript
// vitest.setup.ts
import '@testing-library/jest-dom'
```

- [ ] **Step 3: 更新 package.json 的 scripts**

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test"
}
```

- [ ] **Step 4: 替换 globals.css，设定全局字体与基础样式**

```css
/* src/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html {
    font-family: -apple-system, 'PingFang SC', 'Helvetica Neue', sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  body {
    @apply bg-white text-[#0d0d0d];
  }
}
```

- [ ] **Step 5: 创建 Supabase 浏览器端客户端**

```typescript
// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

- [ ] **Step 6: 创建 Supabase 服务端客户端**

```typescript
// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {}
        },
      },
    }
  )
}
```

- [ ] **Step 7: 写一个冒烟测试确认配置可用**

```typescript
// src/lib/supabase/__tests__/client.test.ts
import { describe, it, expect, vi } from 'vitest'

vi.mock('@supabase/ssr', () => ({
  createBrowserClient: vi.fn(() => ({ from: vi.fn() })),
}))

describe('supabase client', () => {
  it('creates a browser client without throwing', async () => {
    const { createClient } = await import('../client')
    expect(() => createClient()).not.toThrow()
  })
})
```

- [ ] **Step 8: 运行测试**

```bash
npm test
```
Expected: 1 passed

- [ ] **Step 9: 提交**

```bash
git add -A
git commit -m "chore: configure Vitest, Supabase clients and global styles"
```

---

## Chunk 2: 数据库设计与种子数据

### Task 3: Supabase 数据库 Migration

**Files:**
- Create: `supabase/migrations/20260316000001_init_schema.sql`
- Create: `supabase/migrations/20260316000002_rls_policies.sql`
- Create: `supabase/seed.sql`

- [ ] **Step 1: 在 Supabase 控制台或 CLI 创建项目，获取连接信息**

```bash
# 如果使用 Supabase CLI
npx supabase init
npx supabase link --project-ref <your-project-ref>
```

- [ ] **Step 2: 创建 Schema Migration**

```sql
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
  completed_at timestamptz DEFAULT now() NOT NULL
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
```

- [ ] **Step 3: 创建 RLS 策略 Migration**

```sql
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
```

- [ ] **Step 4: 推送 Migration 到 Supabase**

```bash
npx supabase db push
```
Expected: Migration applied successfully

- [ ] **Step 5: 提交**

```bash
git add supabase/
git commit -m "feat(db): add schema migrations and RLS policies"
```

---

### Task 4: 种子数据（10 个 MVP 关卡）

**Files:**
- Create: `supabase/seed.sql`
- Create: `src/types/database.ts`

- [ ] **Step 1: 创建 TypeScript 类型定义**

```typescript
// src/types/database.ts
export type ScenarioRow = {
  id: number
  name: string
  description: string
  sort_order: number
}

export type LevelRow = {
  id: number
  scenario_id: number
  title: string
  system_prompt: string
  hints: string[]
  sample_answer: string | null
  max_turns: number
  sort_order: number
}

export type TrainingSessionRow = {
  id: string
  user_id: string
  level_id: number
  messages: ChatMessage[]
  score_overall: number | null
  score_fluency: number | null
  score_logic: number | null
  score_relevance: number | null
  ai_feedback: string | null
  completed_at: string
}

export type UserProgressRow = {
  user_id: string
  level_id: number
  status: 'locked' | 'available' | 'completed'
  best_score: number | null
  attempt_count: number
}

export type ChatMessage = {
  role: 'assistant' | 'user'
  content: string
  ts: number
}

export type EvaluationResult = {
  score_overall: number
  score_fluency: number
  score_logic: number
  score_relevance: number
  feedback: string
  sample_answer: string
}
```

- [ ] **Step 2: 创建种子数据**

```sql
-- supabase/seed.sql

INSERT INTO scenarios (name, description, sort_order) VALUES
('升学复试', '保研、考研面试，模拟导师追问、英文面试、自我介绍等真实复试流程。', 1),
('职场沟通', '求职面试、工作汇报、会议发言，覆盖职场高频沟通场景。', 2),
('公开演讲', '从即兴发言到主题演讲，训练结构化表达和临场应变能力。', 3),
('社交场景', '破冰、闲聊、拒绝请求，练习日常社交中最容易卡壳的时刻。', 4),
('突发社恐时刻', '随机触发意外场景，练习在意外中保持冷静。', 5);

-- 升学复试关卡（scenario_id = 1）
INSERT INTO levels (scenario_id, title, system_prompt, hints, sample_answer, sort_order) VALUES
(1, '自我介绍', '你是一位严谨友善的研究生导师，正在对申请保研的学生进行面试。请先请学生做3分钟自我介绍。每轮说1-2句话，给学生留足发挥空间。不要跳出角色，不要自我介绍为AI。', ARRAY['建议结构：背景→研究方向→代表成果→未来规划', '时间控制在3分钟以内，不要超时', '可以适当提及1-2个具体项目来增强说服力'], '您好，我叫李明，本科就读于北京大学新闻与传播学院。我的主要研究方向是数字媒体与公众舆论，在校期间以第一作者身份发表了一篇CSSCI论文，主要探讨社交媒体算法对政治信息传播的影响。同时我参与了导师主持的国家社科基金项目，负责数据采集与分析工作。未来希望在贵院继续深耕这一方向，期待能在更大的学术平台上推进相关研究。', 1),

(1, '导师专业问题问答', '你是复旦大学新闻学院的一位严谨但友善的导师，正在对申请保研的学生进行面试。你的任务是通过提问考察学生的专业深度、研究能力和学术潜力。请用中文对话，语气专业但不刁难。每轮最多说2-3句话，并以一个追问结尾。不要跳出角色，不要自我介绍为AI。', ARRAY['先给结论，再展开细节，避免绕圈子', '可以引用具体论文名或研究项目支撑观点', '面试官在测试研究深度，保持自信但不夸大'], null, 2),

(1, '研究经历讲解', '你是一位学术面试官，正在询问学生的本科研究经历。你需要了解学生具体做了什么、解决了什么问题、有哪些收获。每轮提一个具体问题。不要跳出角色。', ARRAY['按照"背景→方法→结果→反思"的框架组织回答', '用具体数据支撑，比如样本量、分析方法、结论', '如实回答，不要夸大，面试官会继续追问细节'], null, 3);

-- 职场沟通关卡（scenario_id = 2）
INSERT INTO levels (scenario_id, title, system_prompt, hints, sample_answer, sort_order) VALUES
(2, '求职面试自我介绍', '你是一家互联网公司的HR面试官，正在对候选人进行初面。请先请候选人做自我介绍。语气专业友好，每轮说1-2句引导性的话。不要跳出角色。', ARRAY['控制在2分钟以内，突出与岗位最相关的经历', '结构：现在（当前状态）→过去（核心经历）→未来（为什么选择这家公司）', '结尾主动表达对这个岗位的兴趣'], '您好，我叫王芳，目前是应届毕业生，本科学习计算机科学。在校期间我主要做后端开发，实习经历是在字节跳动的推荐系统团队，主要负责A/B测试框架的优化，上线后使实验迭代效率提升了30%。我选择贵公司是因为贵司在内容推荐方向有很深的技术积累，希望能在这里继续深耕。', 1),

(2, '行为面试题（STAR法则）', '你是一位有经验的面试官，正在用行为面试法考察候选人。请用STAR框架相关的追问来深入了解候选人过去的经历。每次提一个具体的行为问题，根据回答进行追问。不要跳出角色。', ARRAY['用STAR结构回答：情境(Situation)→任务(Task)→行动(Action)→结果(Result)', '结果部分尽量量化，说明具体影响', '如果一时想不起来，可以说"我想一个具体的例子"，不要编造'], null, 2),

(2, '会议中被点名发言', '你正在主持一个部门周会。会议进行到一半，你突然点名让一位平时不太发言的同事分享他对某项目的看法。你的语气是友善但期待的。每轮说1-2句。不要跳出角色。', ARRAY['先表示感谢被点名，然后简短说出自己的核心观点', '不需要面面俱到，抓住1-2个最重要的点', '结尾可以提出一个问题或邀请大家讨论，转移焦点'], null, 3);

-- 公开演讲关卡（scenario_id = 3）
INSERT INTO levels (scenario_id, title, system_prompt, hints, sample_answer, sort_order) VALUES
(3, '即兴发言', '你是一个演讲培训老师，会随机给出一个话题，让学生进行1-2分钟即兴发言。发言结束后给出简要点评。话题应该是日常生活相关的，不要太专业。先给出话题，然后等学生发言。不要跳出角色。', ARRAY['用"观点→理由→例子→结论"的结构组织发言', '开头直接说你的核心观点，不要铺垫太多', '控制在1-2分钟，宁可短而精，不要为了凑时间说废话'], null, 1);

-- 社交场景关卡（scenario_id = 4）
INSERT INTO levels (scenario_id, title, system_prompt, hints, sample_answer, sort_order) VALUES
(4, '初次见面破冰', '你是一个在公司新员工入职交流会上认识的同事，刚和用户交换了名片。你性格友善外向，主动聊天。对话自然随意，就像真实的初次见面一样。每轮说1-2句，等对方回应。不要跳出角色，不要自我介绍为AI。', ARRAY['找到共同话题是破冰的关键：工作、城市、爱好都可以', '适当分享自己的信息，让对方更放松', '不需要非常"有趣"，真诚、自然就够了'], null, 1),

(4, '礼貌拒绝请求', '你是用户的同事，你要向用户提出一个比较难以拒绝的请求（比如周末帮忙加班完成紧急项目）。语气是请求而不是命令。如果用户拒绝，你会尝试再说服一次。不要跳出角色。', ARRAY['拒绝时先表示理解对方的难处，再说明自己的情况', '给出一个替代方案，比如"我可以周一早上优先处理"', '语气坚定但不强硬，不需要过度道歉'], null, 2);

-- 突发时刻关卡（scenario_id = 5）
INSERT INTO levels (scenario_id, title, system_prompt, hints, sample_answer, sort_order) VALUES
(5, '被意外叫起来回答问题', '你是一位大学教授，正在给一个大教室的学生上课。你突然点名让一位学生回答刚才讲到的知识点。语气是随机抽到的感觉，不是针对某人。提问要具体，等学生回答后给出反馈。不要跳出角色。', ARRAY['先争取一点时间："让我想一下……"', '如果完全不会，诚实说不太确定，然后说说你知道的相关内容', '回答完可以反问老师是否理解正确，展示积极态度'], null, 1);
```

- [ ] **Step 3: 执行种子数据**

```bash
npx supabase db reset  # 重置并重新应用 migrations + seed
# 或者直接在 Supabase SQL Editor 粘贴执行 seed.sql
```

- [ ] **Step 4: 在 Supabase Studio 验证数据**

打开 Supabase 控制台 → Table Editor，确认：
- scenarios 表有 5 行
- levels 表有 10 行
- 每个 level 都有 system_prompt 和 hints

- [ ] **Step 5: 提交**

```bash
git add supabase/ src/types/
git commit -m "feat(db): add seed data for 10 MVP levels and TypeScript types"
```

---

## Chunk 3: 认证系统

### Task 5: 认证工具函数与中间件

**Files:**
- Create: `src/lib/auth/actions.ts`
- Create: `src/middleware.ts`
- Create: `src/lib/auth/__tests__/actions.test.ts`

- [ ] **Step 1: 写测试（先失败）**

```typescript
// src/lib/auth/__tests__/actions.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockSignUp = vi.fn()
const mockSignIn = vi.fn()
const mockSignOut = vi.fn()

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => ({
    auth: {
      signUp: mockSignUp,
      signInWithPassword: mockSignIn,
      signOut: mockSignOut,
    },
  })),
}))

vi.mock('next/navigation', () => ({ redirect: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

describe('auth actions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('signUp returns error when passwords do not match', async () => {
    const { signUp } = await import('../actions')
    const formData = new FormData()
    formData.set('email', 'test@example.com')
    formData.set('password', 'pass1')
    formData.set('confirmPassword', 'pass2')
    const result = await signUp(formData)
    expect(result).toEqual({ error: '两次密码不一致' })
    expect(mockSignUp).not.toHaveBeenCalled()
  })

  it('signUp calls supabase.auth.signUp with correct params', async () => {
    mockSignUp.mockResolvedValue({ error: null })
    const { signUp } = await import('../actions')
    const formData = new FormData()
    formData.set('email', 'test@example.com')
    formData.set('password', 'password123')
    formData.set('confirmPassword', 'password123')
    await signUp(formData)
    expect(mockSignUp).toHaveBeenCalledWith({
      email: 'test@example.com',
      password: 'password123',
    })
  })

  it('signIn returns error on failure', async () => {
    mockSignIn.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    const { signIn } = await import('../actions')
    const formData = new FormData()
    formData.set('email', 'test@example.com')
    formData.set('password', 'wrongpass')
    const result = await signIn(formData)
    expect(result).toEqual({ error: '邮箱或密码错误' })
  })
})
```

- [ ] **Step 2: 运行测试确认失败**

```bash
npm test src/lib/auth/__tests__/actions.test.ts
```
Expected: FAIL — cannot find module

- [ ] **Step 3: 实现 auth actions**

```typescript
// src/lib/auth/actions.ts
'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function signUp(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const confirmPassword = formData.get('confirmPassword') as string

  if (password !== confirmPassword) {
    return { error: '两次密码不一致' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({ email, password })

  if (error) {
    return { error: '注册失败，请稍后重试' }
  }

  revalidatePath('/', 'layout')
  redirect('/scenarios')
}

export async function signIn(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: '邮箱或密码错误' }
  }

  revalidatePath('/', 'layout')
  redirect('/scenarios')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/')
}
```

- [ ] **Step 4: 运行测试确认通过**

```bash
npm test src/lib/auth/__tests__/actions.test.ts
```
Expected: 3 passed

- [ ] **Step 5: 创建路由中间件（保护 /scenarios, /train, /profile 等路径）**

```typescript
// src/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const PROTECTED_PATHS = ['/scenarios', '/train', '/profile']

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const pathname = request.nextUrl.pathname

  const isProtected = PROTECTED_PATHS.some(p => pathname.startsWith(p))
  if (isProtected && !user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
```

- [ ] **Step 6: 提交**

```bash
git add src/lib/auth/ src/middleware.ts
git commit -m "feat(auth): add sign up, sign in, sign out actions and route middleware"
```

---

### Task 6: 登录/注册页面

**Files:**
- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/app/(auth)/register/page.tsx`
- Create: `src/app/(auth)/layout.tsx`
- Create: `src/components/auth/AuthForm.tsx`

- [ ] **Step 1: 创建 auth layout（居中显示）**

```tsx
// src/app/(auth)/layout.tsx
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-sm px-6">
        {children}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: 创建 AuthForm 组件**

```tsx
// src/components/auth/AuthForm.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'

type AuthFormProps = {
  mode: 'login' | 'register'
  action: (formData: FormData) => Promise<{ error: string } | void>
}

export function AuthForm({ mode, action }: AuthFormProps) {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    const result = await action(formData)
    if (result?.error) {
      setError(result.error)
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <div className="text-2xl font-bold tracking-tight mb-1">
          {mode === 'login' ? '欢迎回来' : '创建账号'}
        </div>
        <p className="text-sm text-gray-400">
          {mode === 'login' ? '登录后保存你的训练进度' : '免费注册，开始训练'}
        </p>
      </div>

      {error && (
        <div className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">
          {error}
        </div>
      )}

      <input
        name="email"
        type="email"
        placeholder="邮箱"
        required
        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-black transition-colors"
      />
      <input
        name="password"
        type="password"
        placeholder="密码"
        required
        minLength={6}
        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-black transition-colors"
      />
      {mode === 'register' && (
        <input
          name="confirmPassword"
          type="password"
          placeholder="确认密码"
          required
          className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:border-black transition-colors"
        />
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-black text-white text-sm font-medium rounded-xl disabled:opacity-50 transition-opacity"
      >
        {loading ? '处理中...' : mode === 'login' ? '登录' : '注册'}
      </button>

      <p className="text-center text-sm text-gray-400">
        {mode === 'login' ? (
          <>还没有账号？<Link href="/register" className="text-black underline">注册</Link></>
        ) : (
          <>已有账号？<Link href="/login" className="text-black underline">登录</Link></>
        )}
      </p>
    </form>
  )
}
```

- [ ] **Step 3: 创建登录页**

```tsx
// src/app/(auth)/login/page.tsx
import { AuthForm } from '@/components/auth/AuthForm'
import { signIn } from '@/lib/auth/actions'

export default function LoginPage() {
  return <AuthForm mode="login" action={signIn} />
}
```

- [ ] **Step 4: 创建注册页**

```tsx
// src/app/(auth)/register/page.tsx
import { AuthForm } from '@/components/auth/AuthForm'
import { signUp } from '@/lib/auth/actions'

export default function RegisterPage() {
  return <AuthForm mode="register" action={signUp} />
}
```

- [ ] **Step 5: 手动测试**

```bash
npm run dev
```
访问 http://localhost:3000/register → 注册一个测试账号
访问 http://localhost:3000/login → 使用该账号登录
Expected: 登录后跳转到 /scenarios（目前会 404，下一任务实现）

- [ ] **Step 6: 提交**

```bash
git add src/app/\(auth\)/ src/components/auth/
git commit -m "feat(auth): add login and register pages"
```

---

## Chunk 4: 核心 UI 页面（首页、场景选择、关卡列表）

### Task 7: 全局布局与首页

**Files:**
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/components/layout/Topbar.tsx`

- [ ] **Step 1: 创建全局 Layout**

```tsx
// src/app/layout.tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '社恐训练器',
  description: '用 AI 模拟真实对话场景，帮你在面试、演讲、社交中不再卡壳',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh">
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 2: 创建 Topbar 组件**

```tsx
// src/components/layout/Topbar.tsx
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { signOut } from '@/lib/auth/actions'

export async function Topbar() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <nav className="flex justify-between items-center px-16 py-5 border-b border-gray-100">
      <Link href="/" className="text-[15px] font-semibold tracking-tight">
        社恐训练器
      </Link>
      <div className="flex gap-8 items-center text-sm text-gray-500">
        {user ? (
          <>
            <Link href="/scenarios" className="hover:text-black transition-colors">训练</Link>
            <Link href="/profile" className="hover:text-black transition-colors">个人中心</Link>
            <form action={signOut}>
              <button type="submit" className="hover:text-black transition-colors">退出</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/login" className="hover:text-black transition-colors">登录</Link>
            <Link href="/register" className="bg-black text-white px-4 py-2 rounded-lg text-sm font-medium">
              免费开始
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}
```

- [ ] **Step 3: 创建首页**

```tsx
// src/app/page.tsx
import Link from 'next/link'
import { Topbar } from '@/components/layout/Topbar'
import { createClient } from '@/lib/supabase/server'

const SCENE_BAR = [
  { name: '升学复试', count: '8 个关卡' },
  { name: '职场沟通', count: '10 个关卡' },
  { name: '公开演讲', count: '6 个关卡' },
  { name: '社交场景', count: '8 个关卡' },
  { name: '突发时刻', count: '5 个关卡' },
]

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1 flex flex-col">
        {/* Hero */}
        <section className="flex-1 flex flex-col items-center justify-center text-center px-8 py-24">
          <p className="text-xs text-gray-400 uppercase tracking-widest mb-6">
            AI 沟通训练工具
          </p>
          <h1 className="text-6xl font-bold tracking-[-2.5px] leading-[1.1] mb-5">
            开口，<br />从这里练起
          </h1>
          <p className="text-lg text-gray-500 leading-relaxed max-w-lg mb-9">
            用 AI 模拟真实对话场景，即时反馈，帮你在面试、演讲、社交中不再卡壳。
          </p>
          <div className="flex gap-3">
            <Link
              href={user ? '/scenarios' : '/register'}
              className="bg-black text-white px-7 py-3 rounded-lg text-[15px] font-medium"
            >
              免费开始训练
            </Link>
            <Link
              href="#scenes"
              className="border border-gray-200 text-black px-7 py-3 rounded-lg text-[15px] font-medium"
            >
              了解更多
            </Link>
          </div>
        </section>

        {/* Scene Bar */}
        <section id="scenes" className="border-t border-gray-100 grid grid-cols-5">
          {SCENE_BAR.map((scene, i) => (
            <div
              key={scene.name}
              className={`px-6 py-7 ${i < SCENE_BAR.length - 1 ? 'border-r border-gray-100' : ''}`}
            >
              <p className="text-sm font-semibold mb-1">{scene.name}</p>
              <p className="text-xs text-gray-400">{scene.count}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
```

- [ ] **Step 4: 手动验证首页效果**

```bash
npm run dev
```
访问 http://localhost:3000
Expected: 大标题 + 两个按钮 + 底部场景栏，与设计稿一致

- [ ] **Step 5: 提交**

```bash
git add src/app/layout.tsx src/app/page.tsx src/components/layout/
git commit -m "feat(ui): add homepage and topbar"
```

---

### Task 8: 场景选择页与关卡列表页

**Files:**
- Create: `src/app/(app)/scenarios/page.tsx`
- Create: `src/app/(app)/scenarios/[scenarioId]/page.tsx`
- Create: `src/app/(app)/layout.tsx`
- Create: `src/lib/data/scenarios.ts`

- [ ] **Step 1: 创建数据获取函数**

```typescript
// src/lib/data/scenarios.ts
import { createClient } from '@/lib/supabase/server'
import type { ScenarioRow, LevelRow, UserProgressRow } from '@/types/database'

export async function getScenarios(): Promise<ScenarioRow[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('scenarios')
    .select('*')
    .order('sort_order')
  if (error) throw error
  return data
}

export async function getLevelsWithProgress(
  scenarioId: number,
  userId: string
): Promise<(LevelRow & { progress: UserProgressRow | null })[]> {
  const supabase = await createClient()
  const { data: levels, error } = await supabase
    .from('levels')
    .select('*')
    .eq('scenario_id', scenarioId)
    .order('sort_order')
  if (error) throw error

  const { data: progressRows } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .in('level_id', levels.map(l => l.id))

  const progressMap = new Map(progressRows?.map(p => [p.level_id, p]) ?? [])

  return levels.map(level => ({
    ...level,
    progress: progressMap.get(level.id) ?? null,
  }))
}
```

- [ ] **Step 2: 创建 app layout（带 Topbar）**

```tsx
// src/app/(app)/layout.tsx
import { Topbar } from '@/components/layout/Topbar'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Topbar />
      <main className="flex-1">{children}</main>
    </div>
  )
}
```

- [ ] **Step 3: 创建场景选择页**

```tsx
// src/app/(app)/scenarios/page.tsx
import Link from 'next/link'
import { getScenarios } from '@/lib/data/scenarios'

export default async function ScenariosPage() {
  const scenarios = await getScenarios()

  return (
    <div className="px-16 py-14">
      <h1 className="text-4xl font-bold tracking-tight mb-3">选择训练场景</h1>
      <p className="text-gray-400 text-base mb-12">
        选择你当前最需要提升的场景，从第一个关卡开始。
      </p>

      <div className="grid grid-cols-3 gap-4">
        {scenarios.slice(0, 4).map(scenario => (
          <Link
            key={scenario.id}
            href={`/scenarios/${scenario.id}`}
            className="border border-gray-200 rounded-xl p-7 hover:border-black transition-colors group"
          >
            <h2 className="text-lg font-semibold mb-2">{scenario.name}</h2>
            <p className="text-sm text-gray-500 leading-relaxed mb-4">
              {scenario.description}
            </p>
          </Link>
        ))}

        {/* 突发时刻：宽格 */}
        {scenarios[4] && (
          <Link
            href={`/scenarios/${scenarios[4].id}`}
            className="col-span-3 border border-gray-200 rounded-xl px-7 py-6 flex justify-between items-center hover:border-black transition-colors"
          >
            <div>
              <h2 className="text-lg font-semibold mb-1">{scenarios[4].name}</h2>
              <p className="text-sm text-gray-400">{scenarios[4].description}</p>
            </div>
            <span className="text-sm text-gray-400">5 个关卡 · 随机触发 →</span>
          </Link>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 4: 创建关卡列表页**

```tsx
// src/app/(app)/scenarios/[scenarioId]/page.tsx
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getLevelsWithProgress } from '@/lib/data/scenarios'

export default async function LevelsPage({
  params,
}: {
  params: Promise<{ scenarioId: string }>
}) {
  const { scenarioId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()

  const { data: scenario } = await supabase
    .from('scenarios')
    .select('*')
    .eq('id', Number(scenarioId))
    .single()
  if (!scenario) notFound()

  const levels = await getLevelsWithProgress(Number(scenarioId), user.id)

  // 如果该用户没有任何进度，默认第一个关卡 available
  const hasAnyProgress = levels.some(l => l.progress !== null)
  const displayLevels = levels.map((level, i) => {
    if (level.progress) return level
    if (!hasAnyProgress && i === 0) return { ...level, progress: { status: 'available' as const, best_score: null, attempt_count: 0, user_id: user.id, level_id: level.id } }
    return level
  })

  return (
    <div className="px-16 py-14 max-w-2xl">
      <Link href="/scenarios" className="text-sm text-gray-400 hover:text-black mb-8 inline-block">
        ← 返回场景
      </Link>
      <h1 className="text-4xl font-bold tracking-tight mb-2">{scenario.name}</h1>
      <p className="text-gray-400 text-sm mb-10">{levels.length} 个关卡</p>

      <div className="space-y-2">
        {displayLevels.map((level, i) => {
          const status = level.progress?.status ?? 'locked'
          const isLocked = status === 'locked'
          const isCompleted = status === 'completed'

          return (
            <div key={level.id}>
              {isLocked ? (
                <div className="flex items-center gap-4 py-5 border-b border-gray-100 opacity-40">
                  <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-300 text-xs flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-400">{level.title}</p>
                    <p className="text-xs text-gray-300 mt-0.5">完成上一关后解锁</p>
                  </div>
                  <span className="text-gray-300 text-sm">—</span>
                </div>
              ) : (
                <Link
                  href={`/train/${level.id}`}
                  className="flex items-center gap-4 py-5 border-b border-gray-100 group hover:bg-gray-50 -mx-4 px-4 rounded-lg transition-colors"
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 ${isCompleted ? 'bg-black text-white' : 'border-2 border-black text-black'}`}>
                    {isCompleted ? '✓' : '▶'}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{level.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {isCompleted ? `已完成 · 尝试 ${level.progress?.attempt_count} 次` : '待练习'}
                    </p>
                  </div>
                  {isCompleted && level.progress?.best_score != null && (
                    <span className="text-sm font-bold">{level.progress.best_score}</span>
                  )}
                </Link>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
```

- [ ] **Step 5: 手动验证**

```bash
npm run dev
```
登录后访问 http://localhost:3000/scenarios
Expected: 5 个场景卡片，点击进入关卡列表，第一个关卡可点击，其余锁定

- [ ] **Step 6: 提交**

```bash
git add src/app/\(app\)/ src/lib/data/
git commit -m "feat(ui): add scenario selection and level list pages"
```

---

## Chunk 5: 训练对话核心

### Task 9: Chat Edge Function（SSE 流式）

**Files:**
- Create: `supabase/functions/chat/index.ts`

- [ ] **Step 1: 创建 Edge Function 目录**

```bash
mkdir -p supabase/functions/chat
```

- [ ] **Step 2: 实现 chat Edge Function**

```typescript
// supabase/functions/chat/index.ts
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions'
const QWEN_API_URL = 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'
const TIMEOUT_MS = 10000

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  // 验证 JWT，确保只有已登录用户可调用
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  )
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  // 检查必要的环境变量
  const deepseekKey = Deno.env.get('DEEPSEEK_API_KEY')
  const qwenKey = Deno.env.get('QWEN_API_KEY')
  if (!deepseekKey || !qwenKey) {
    return new Response(JSON.stringify({ error: 'AI service not configured' }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  try {
    const { messages, systemPrompt } = await req.json()

    if (!Array.isArray(messages) || !systemPrompt) {
      return new Response(JSON.stringify({ error: 'Invalid request' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }

    const apiMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role,
        content: m.content,
      })),
    ]

    const stream = await callAIWithFallback(apiMessages, deepseekKey, qwenKey)
    return new Response(stream, {
      headers: {
        ...CORS_HEADERS,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
      },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }
})

async function callAIWithFallback(
  messages: object[],
  deepseekKey: string,
  qwenKey: string
): Promise<ReadableStream> {
  try {
    return await callDeepSeek(messages, deepseekKey)
  } catch {
    // 降级到通义 Qwen
    return await callQwen(messages, qwenKey)
  }
}

async function callDeepSeek(messages: object[], apiKey: string): Promise<ReadableStream> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: 'deepseek-chat', messages, stream: true }),
    signal: controller.signal,
  })
  clearTimeout(timer)

  if (!response.ok) throw new Error(`DeepSeek error: ${response.status}`)
  return response.body!
}

async function callQwen(messages: object[], apiKey: string): Promise<ReadableStream> {
  const response = await fetch(QWEN_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: 'qwen-plus', messages, stream: true }),
  })
  if (!response.ok) throw new Error(`Qwen error: ${response.status}`)
  return response.body!
}
```

- [ ] **Step 3: 在 Supabase 控制台设置环境变量**

```
DEEPSEEK_API_KEY=<your key>
QWEN_API_KEY=<your key>
```

- [ ] **Step 4: 部署 Edge Function**

```bash
npx supabase functions deploy chat
```
Expected: Function deployed successfully

- [ ] **Step 5: 用 curl 测试 Edge Function**

```bash
curl -X POST https://<project>.supabase.co/functions/v1/chat \
  -H "Authorization: Bearer <anon_key>" \
  -H "Content-Type: application/json" \
  -d '{"systemPrompt":"你是一个友善的测试助手","messages":[{"role":"user","content":"你好"}]}'
```
Expected: SSE 流式输出 `data: {"choices":[...` 格式的内容

- [ ] **Step 6: 提交**

```bash
git add supabase/functions/chat/
git commit -m "feat(edge): add chat edge function with DeepSeek + Qwen fallback"
```

---

### Task 10: 训练对话页面

**Files:**
- Create: `src/app/(app)/train/[levelId]/page.tsx`
- Create: `src/stores/trainingStore.ts`
- Create: `src/components/train/ChatMessages.tsx`
- Create: `src/components/train/ChatInput.tsx`
- Create: `src/components/train/HintPanel.tsx`
- Create: `src/lib/api/chat.ts`

- [ ] **Step 1: 创建 Zustand 训练状态 store**

```typescript
// src/stores/trainingStore.ts
import { create } from 'zustand'
import type { ChatMessage } from '@/types/database'

type TrainingState = {
  messages: ChatMessage[]
  isStreaming: boolean
  streamingContent: string
  addUserMessage: (content: string) => void
  startStreaming: () => void
  appendStreamChunk: (chunk: string) => void
  finishStreaming: () => void
  reset: () => void
}

export const useTrainingStore = create<TrainingState>((set) => ({
  messages: [],
  isStreaming: false,
  streamingContent: '',

  addUserMessage: (content) =>
    set((s) => ({
      messages: [...s.messages, { role: 'user', content, ts: Date.now() }],
    })),

  startStreaming: () => set({ isStreaming: true, streamingContent: '' }),

  appendStreamChunk: (chunk) =>
    set((s) => ({ streamingContent: s.streamingContent + chunk })),

  finishStreaming: () =>
    set((s) => ({
      isStreaming: false,
      streamingContent: '',
      messages: [
        ...s.messages,
        { role: 'assistant', content: s.streamingContent, ts: Date.now() },
      ],
    })),

  reset: () => set({ messages: [], isStreaming: false, streamingContent: '' }),
}))
```

- [ ] **Step 2: 创建 chat API 客户端函数**

```typescript
// src/lib/api/chat.ts
import { createClient } from '@/lib/supabase/client'

export async function sendMessage(
  systemPrompt: string,
  messages: Array<{ role: string; content: string }>,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (err: string) => void
) {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) { onError('未登录'); return }

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/chat`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ systemPrompt, messages }),
    }
  )

  if (!response.ok || !response.body) {
    onError('AI 服务暂时不可用，请稍后重试')
    return
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) { onDone(); break }

    const chunk = decoder.decode(value, { stream: true })
    // 解析 SSE data 行
    const lines = chunk.split('\n').filter(l => l.startsWith('data: '))
    for (const line of lines) {
      const data = line.slice(6)
      if (data === '[DONE]') { onDone(); return }
      try {
        const parsed = JSON.parse(data)
        const text = parsed.choices?.[0]?.delta?.content
        if (text) onChunk(text)
      } catch {}
    }
  }
}
```

- [ ] **Step 3: 创建消息列表组件**

```tsx
// src/components/train/ChatMessages.tsx
'use client'

import { useTrainingStore } from '@/stores/trainingStore'

export function ChatMessages() {
  const { messages, isStreaming, streamingContent } = useTrainingStore()

  return (
    <div className="flex-1 overflow-y-auto px-16 py-10 space-y-8">
      {messages.map((msg, i) => (
        <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''} max-w-2xl ${msg.role === 'user' ? 'ml-auto' : ''}`}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${msg.role === 'assistant' ? 'bg-black text-white' : 'bg-gray-100 text-gray-500'}`}>
            {msg.role === 'assistant' ? 'AI' : '我'}
          </div>
          <div>
            <p className={`text-xs text-gray-400 mb-2 ${msg.role === 'user' ? 'text-right' : ''}`}>
              {msg.role === 'assistant' ? '面试官' : '我'}
            </p>
            <p className="text-sm leading-relaxed text-[#0d0d0d]">{msg.content}</p>
          </div>
        </div>
      ))}

      {isStreaming && streamingContent && (
        <div className="flex gap-4 max-w-2xl">
          <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
            AI
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-2">面试官</p>
            <p className="text-sm leading-relaxed text-[#0d0d0d]">
              {streamingContent}<span className="animate-pulse">▋</span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 4: 创建输入框组件**

```tsx
// src/components/train/ChatInput.tsx
'use client'

import { useState, useRef } from 'react'

type ChatInputProps = {
  onSend: (text: string) => void
  disabled: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const text = value.trim()
    if (!text || disabled) return
    onSend(text)
    setValue('')
  }

  return (
    <form onSubmit={handleSubmit} className="px-16 py-5 border-t border-gray-100">
      <div className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
        <input
          ref={inputRef}
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="输入你的回复…"
          disabled={disabled}
          className="flex-1 bg-transparent text-sm outline-none placeholder-gray-400 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="w-8 h-8 bg-black text-white rounded-lg text-base disabled:opacity-30 flex items-center justify-center"
        >
          ↑
        </button>
      </div>
    </form>
  )
}
```

- [ ] **Step 5: 创建提示面板组件**

```tsx
// src/components/train/HintPanel.tsx
type HintPanelProps = { hints: string[] }

export function HintPanel({ hints }: HintPanelProps) {
  return (
    <div className="w-64 border-l border-gray-100 px-6 py-8 flex flex-col gap-4">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">训练提示</p>
      {hints.map((hint, i) => (
        <div key={i} className="bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-xs text-gray-500 leading-relaxed">
          {hint}
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 6: 创建训练对话页**

```tsx
// src/app/(app)/train/[levelId]/page.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTrainingStore } from '@/stores/trainingStore'
import { sendMessage } from '@/lib/api/chat'
import { ChatMessages } from '@/components/train/ChatMessages'
import { ChatInput } from '@/components/train/ChatInput'
import { HintPanel } from '@/components/train/HintPanel'
import type { LevelRow } from '@/types/database'

// Next.js 14 Client Component: params 以 props 直接传入（非 Promise）
export default function TrainPage({ params }: { params: { levelId: string } }) {
  const levelId = params.levelId
  const [level, setLevel] = useState<LevelRow | null>(null)
  const [sessionId] = useState(() => crypto.randomUUID())
  const router = useRouter()
  const store = useTrainingStore()
  const initialized = useRef(false)
  // 用 ref 追踪最新消息，避免 Zustand 快照竞态
  const messagesRef = useRef(store.messages)

  useEffect(() => {
    messagesRef.current = store.messages
  }, [store.messages])

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    store.reset()
    loadLevelAndStart()
  }, [])

  async function loadLevelAndStart() {
    const supabase = createClient()
    const { data } = await supabase
      .from('levels')
      .select('*')
      .eq('id', Number(levelId))
      .single()
    if (!data) { router.push('/scenarios'); return }
    setLevel(data)
    // AI 发送第一句话
    await getAIResponse(data, [])
  }

  async function getAIResponse(lvl: LevelRow, currentMessages: typeof store.messages) {
    store.startStreaming()
    await sendMessage(
      lvl.system_prompt,
      currentMessages,
      store.appendStreamChunk,
      store.finishStreaming,
      (err) => { store.finishStreaming(); console.error(err) }
    )
  }

  async function handleSend(text: string) {
    if (!level || store.isStreaming) return
    // 先构造新消息列表（不依赖 Zustand 状态更新后的快照）
    const newMessage = { role: 'user' as const, content: text, ts: Date.now() }
    const updatedMessages = [...messagesRef.current, newMessage]
    store.addUserMessage(text)
    messagesRef.current = updatedMessages

    if (updatedMessages.filter(m => m.role === 'user').length >= level.max_turns) {
      // 达到轮次上限，跳转评分
      router.push(`/train/${levelId}/result?session=${sessionId}`)
      return
    }

    await getAIResponse(level, updatedMessages)
  }

  function handleEnd() {
    router.push(`/train/${levelId}/result?session=${sessionId}`)
  }

  if (!level) return <div className="flex items-center justify-center h-screen text-sm text-gray-400">加载中…</div>

  return (
    <div className="flex flex-col h-screen">
      {/* 顶栏 */}
      <div className="flex justify-between items-center px-16 py-4 border-b border-gray-100">
        <div>
          <p className="text-sm font-semibold">{level.title}</p>
          <p className="text-xs text-gray-400 mt-0.5">训练对话进行中</p>
        </div>
        <button
          onClick={handleEnd}
          className="text-sm text-gray-500 border border-gray-200 px-4 py-2 rounded-lg"
        >
          结束训练
        </button>
      </div>

      {/* 主体 */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex flex-col flex-1 overflow-hidden">
          <ChatMessages />
          <ChatInput onSend={handleSend} disabled={store.isStreaming} />
        </div>
        <HintPanel hints={level.hints} />
      </div>
    </div>
  )
}
```

- [ ] **Step 7: 手动验证训练流程**

```bash
npm run dev
```
登录 → 选场景 → 选关卡 → 进入训练页
Expected: AI 主动发出第一句话，用户输入后 AI 流式回复，右侧显示提示

- [ ] **Step 8: 提交**

```bash
git add src/stores/ src/components/train/ src/app/\(app\)/train/ src/lib/api/
git commit -m "feat(train): add training dialogue page with SSE streaming"
```

---

## Chunk 6: 评分与结果页

### Task 11: Evaluate Edge Function

**Files:**
- Create: `supabase/functions/evaluate/index.ts`

- [ ] **Step 1: 实现 evaluate Edge Function**

```typescript
// supabase/functions/evaluate/index.ts
import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// 注意：Access-Control-Allow-Origin: '*' 仅用于开发阶段，上线前应限定为实际前端域名
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const EVALUATE_SYSTEM_PROMPT = `你是一个专业的沟通训练评估专家。
根据用户的对话表现，从以下三个维度评分（每项0-100分）：
1. 流畅度：表达是否顺畅，无过多停顿/重复/语气词
2. 逻辑性：回答是否有结构，观点是否清晰有条理
3. 针对性：是否切题，是否直接回应了对方的问题

综合评分 = (流畅度 × 0.33 + 逻辑性 × 0.33 + 针对性 × 0.34)，四舍五入为整数。

必须返回以下 JSON 格式（不要有其他内容）：
{
  "score_overall": <number>,
  "score_fluency": <number>,
  "score_logic": <number>,
  "score_relevance": <number>,
  "feedback": "<针对本次对话的具体改进建议，2-3句话>",
  "sample_answer": "<针对第一个问题的范例回答，展示更好的表达方式>"
}`

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  // JWT 鉴权，与 chat 函数保持一致
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader } } }
  )
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  // 检查 API Key
  const apiKey = Deno.env.get('DEEPSEEK_API_KEY')
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'AI service not configured' }), {
      status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  try {
    const { messages } = await req.json()
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(JSON.stringify({ error: 'Invalid messages' }), {
        status: 400,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }
    const conversationText = messages
      .map((m: { role: string; content: string }) =>
        `${m.role === 'assistant' ? '面试官' : '用户'}：${m.content}`
      )
      .join('\n')

    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: EVALUATE_SYSTEM_PROMPT },
          { role: 'user', content: `请评估以下对话：\n\n${conversationText}` },
        ],
        response_format: { type: 'json_object' },
      }),
    })

    if (!response.ok) throw new Error(`DeepSeek error: ${response.status}`)
    const data = await response.json()
    const result = JSON.parse(data.choices[0].message.content)

    return new Response(JSON.stringify(result), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }
})
```

- [ ] **Step 2: 部署 Edge Function**

```bash
npx supabase functions deploy evaluate
```

- [ ] **Step 3: 提交**

```bash
git add supabase/functions/evaluate/
git commit -m "feat(edge): add evaluate edge function for structured scoring"
```

---

### Task 12: 训练结果页

**Files:**
- Create: `src/app/(app)/train/[levelId]/result/page.tsx`
- Create: `src/lib/api/evaluate.ts`
- Create: `src/lib/data/progress.ts`

- [ ] **Step 1: 创建评分 API 客户端**

```typescript
// src/lib/api/evaluate.ts
import { createClient } from '@/lib/supabase/client'
import type { ChatMessage, EvaluationResult } from '@/types/database'

export async function evaluateSession(
  messages: ChatMessage[]
): Promise<EvaluationResult> {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('未登录')

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/evaluate`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ messages }),
    }
  )
  if (!response.ok) throw new Error('评分服务暂时不可用')
  return response.json()
}
```

- [ ] **Step 2: 创建进度更新函数**

```typescript
// src/lib/data/progress.ts
import { createClient } from '@/lib/supabase/client'
import type { EvaluationResult } from '@/types/database'

export async function saveSessionAndUpdateProgress(
  levelId: number,
  messages: object[],
  evaluation: EvaluationResult
): Promise<{ nextLevelId: number | null }> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('未登录')

  // 一次查询获取当前关卡的 scenario_id 和 sort_order
  const { data: currentLevel, error: levelErr } = await supabase
    .from('levels')
    .select('id, scenario_id, sort_order')
    .eq('id', levelId)
    .single()
  if (levelErr || !currentLevel) throw new Error('关卡数据异常')

  // 保存训练会话
  await supabase.from('training_sessions').insert({
    user_id: user.id,
    level_id: levelId,
    messages,
    score_overall: evaluation.score_overall,
    score_fluency: evaluation.score_fluency,
    score_logic: evaluation.score_logic,
    score_relevance: evaluation.score_relevance,
    ai_feedback: evaluation.feedback,
  })

  // 更新用户进度
  const { data: existing } = await supabase
    .from('user_progress')
    .select('best_score, attempt_count')
    .eq('user_id', user.id)
    .eq('level_id', levelId)
    .single()

  await supabase.from('user_progress').upsert({
    user_id: user.id,
    level_id: levelId,
    status: 'completed',
    best_score: Math.max(existing?.best_score ?? 0, evaluation.score_overall),
    attempt_count: (existing?.attempt_count ?? 0) + 1,
  })

  // 查询下一关（同场景，sort_order 更大的第一个）
  const { data: nextLevel } = await supabase
    .from('levels')
    .select('id')
    .eq('scenario_id', currentLevel.scenario_id)
    .gt('sort_order', currentLevel.sort_order)
    .order('sort_order')
    .limit(1)
    .single()

  if (nextLevel) {
    // 仅在用户尚无该关卡进度时解锁（避免覆盖已 completed 的状态）
    await supabase.from('user_progress').upsert({
      user_id: user.id,
      level_id: nextLevel.id,
      status: 'available',
      attempt_count: 0,
    }, { onConflict: 'user_id,level_id', ignoreDuplicates: true })
  }

  return { nextLevelId: nextLevel?.id ?? null }
}
```

- [ ] **Step 3: 创建结果页**

```tsx
// src/app/(app)/train/[levelId]/result/page.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useTrainingStore } from '@/stores/trainingStore'
import { evaluateSession } from '@/lib/api/evaluate'
import { saveSessionAndUpdateProgress } from '@/lib/data/progress'
import type { EvaluationResult } from '@/types/database'

export default function ResultPage({ params }: { params: { levelId: string } }) {
  const levelId = params.levelId
  const [result, setResult] = useState<EvaluationResult | null>(null)
  const [nextLevelId, setNextLevelId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [showSample, setShowSample] = useState(false)
  const { messages, reset } = useTrainingStore()
  const evaluated = useRef(false)

  useEffect(() => {
    if (evaluated.current || messages.length === 0) {
      if (messages.length === 0) setLoading(false)
      return
    }
    evaluated.current = true
    evaluate()
  }, [])

  async function evaluate() {
    try {
      const evaluation = await evaluateSession(messages)
      const { nextLevelId: nextId } = await saveSessionAndUpdateProgress(
        Number(levelId), messages, evaluation
      )
      setResult(evaluation)
      setNextLevelId(nextId)
      reset() // 清空 store，防止重复评分
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-3">
        <div className="w-6 h-6 border-2 border-black border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-gray-400">AI 正在评分，请稍候…</p>
      </div>
    )
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <p className="text-sm text-gray-400">
          {messages.length === 0 ? '训练记录已清空，请重新开始。' : '评分失败，请重试'}
        </p>
        <Link href={`/train/${levelId}`} className="text-sm underline text-black">
          重新训练
        </Link>
      </div>
    )
  }

  return (
    <div className="px-16 py-14 max-w-3xl">
      <Link href="/scenarios" className="text-sm text-gray-400 hover:text-black mb-10 inline-block">
        ← 返回场景
      </Link>

      <p className="text-xs text-gray-400 uppercase tracking-wider mb-4">本次训练评分</p>
      <div className="text-8xl font-bold tracking-[-3px] leading-none mb-2">
        {result.score_overall}
      </div>
      <p className="text-base text-gray-400 mb-10">
        综合得分 · 满分 100
      </p>

      {/* 三维度 */}
      <div className="grid grid-cols-3 border border-gray-100 rounded-xl overflow-hidden mb-10">
        {[
          { label: '流畅度', value: result.score_fluency },
          { label: '逻辑性', value: result.score_logic },
          { label: '针对性', value: result.score_relevance },
        ].map((dim, i) => (
          <div key={dim.label} className={`px-4 py-5 text-center ${i < 2 ? 'border-r border-gray-100' : ''}`}>
            <div className="text-2xl font-bold mb-1">{dim.value}</div>
            <div className="text-xs text-gray-400">{dim.label}</div>
          </div>
        ))}
      </div>

      {/* AI 反馈 */}
      <h3 className="text-sm font-semibold mb-3">AI 反馈</h3>
      <div className="text-sm text-gray-500 leading-relaxed bg-gray-50 border-l-4 border-black px-5 py-4 rounded-r-xl mb-8">
        {result.feedback}
      </div>

      {/* 范例回答 */}
      {result.sample_answer && (
        <div className="mb-8">
          <button
            onClick={() => setShowSample(!showSample)}
            className="text-sm font-medium underline text-gray-700 mb-3"
          >
            {showSample ? '收起范例回答' : '查看范例回答'}
          </button>
          {showSample && (
            <div className="text-sm text-gray-500 leading-relaxed bg-gray-50 px-5 py-4 rounded-xl">
              {result.sample_answer}
            </div>
          )}
        </div>
      )}

      {/* 操作按钮 */}
      <div className="flex gap-3 flex-wrap">
        {nextLevelId && (
          <Link
            href={`/train/${nextLevelId}`}
            className="bg-black text-white px-6 py-2.5 rounded-lg text-sm font-medium"
          >
            下一关 →
          </Link>
        )}
        <Link
          href={`/train/${levelId}`}
          className="border border-gray-200 text-black px-6 py-2.5 rounded-lg text-sm font-medium"
        >
          再练一次
        </Link>
        <Link
          href="/scenarios"
          className="border border-gray-200 text-black px-6 py-2.5 rounded-lg text-sm font-medium"
        >
          选其他场景
        </Link>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: 手动验证完整训练流程**

```bash
npm run dev
```
完整走一遍：登录 → 选场景 → 选关卡 → 对话 3-5 轮 → 结束训练 → 等待评分 → 查看结果
Expected: 显示综合分 + 三维度 + AI 反馈文字

- [ ] **Step 5: 提交**

```bash
git add src/app/\(app\)/train/ src/lib/api/evaluate.ts src/lib/data/progress.ts
git commit -m "feat(train): add result page with AI scoring and progress update"
```

---

## Chunk 7: 个人中心

### Task 13: 个人中心页面

**Files:**
- Create: `src/app/(app)/profile/page.tsx`
- Create: `src/lib/data/profile.ts`

- [ ] **Step 1: 创建数据获取函数**

```typescript
// src/lib/data/profile.ts
import { createClient } from '@/lib/supabase/server'

export async function getProfileData(userId: string) {
  const supabase = await createClient()

  const [{ data: sessions }, { data: progressRows }, { data: scenarios }] =
    await Promise.all([
      supabase
        .from('training_sessions')
        .select('id, level_id, score_overall, completed_at, levels(title, scenario_id)')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(10),
      supabase
        .from('user_progress')
        .select('level_id, status, best_score, levels(scenario_id)')
        .eq('user_id', userId),
      supabase
        .from('scenarios')
        .select('id, name')
        .order('sort_order'),
    ])

  return { sessions: sessions ?? [], progressRows: progressRows ?? [], scenarios: scenarios ?? [] }
}
```

- [ ] **Step 2: 创建个人中心页**

```tsx
// src/app/(app)/profile/page.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getProfileData } from '@/lib/data/profile'

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { sessions, progressRows, scenarios } = await getProfileData(user.id)

  const totalSessions = sessions.length
  const completedLevels = progressRows.filter(p => p.status === 'completed').length

  // 按场景统计进度
  const scenarioProgress = scenarios.map(scenario => {
    const scenarioLevels = progressRows.filter(
      (p: any) => p.levels?.scenario_id === scenario.id
    )
    const completed = scenarioLevels.filter(p => p.status === 'completed').length
    return { ...scenario, completed, total: scenarioLevels.length }
  }).filter(s => s.total > 0)

  return (
    <div className="px-16 py-14 max-w-2xl">
      {/* 用户信息 */}
      <div className="flex items-center gap-4 mb-12">
        <div className="w-12 h-12 rounded-2xl bg-black text-white flex items-center justify-center text-xl font-bold">
          {user.email?.[0].toUpperCase()}
        </div>
        <div>
          <p className="text-base font-semibold">{user.email}</p>
          <p className="text-sm text-gray-400 mt-0.5">
            累计训练 {totalSessions} 次 · 完成 {completedLevels} 个关卡
          </p>
        </div>
      </div>

      {/* 场景进度 */}
      {scenarioProgress.length > 0 && (
        <div className="mb-12">
          <h2 className="text-sm font-semibold mb-5">场景进度</h2>
          <div className="space-y-4">
            {scenarioProgress.map(scenario => (
              <div key={scenario.id} className="flex items-center gap-4">
                <span className="text-sm text-gray-500 w-20 flex-shrink-0">{scenario.name}</span>
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-black rounded-full transition-all"
                    style={{ width: `${scenario.total > 0 ? (scenario.completed / scenario.total) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-xs text-gray-400 w-12 text-right">
                  {scenario.completed}/{scenario.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 最近训练记录 */}
      <div>
        <h2 className="text-sm font-semibold mb-5">最近训练</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-gray-400">还没有训练记录，去选个场景开始练习吧。</p>
        ) : (
          <div className="space-y-1">
            {sessions.map((session: any) => (
              <div key={session.id} className="flex items-center justify-between py-4 border-b border-gray-100">
                <div>
                  <p className="text-sm font-medium">{session.levels?.title ?? '未知关卡'}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(session.completed_at).toLocaleDateString('zh-CN', {
                      month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                    })}
                  </p>
                </div>
                {session.score_overall != null && (
                  <span className="text-sm font-bold">{session.score_overall}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 3: 手动验证**

```bash
npm run dev
```
完成几次训练后访问 http://localhost:3000/profile
Expected: 显示邮箱、累计训练次数、场景进度条、最近训练列表

- [ ] **Step 4: 提交**

```bash
git add src/app/\(app\)/profile/ src/lib/data/profile.ts
git commit -m "feat(profile): add personal center with training history and progress"
```

---

## Chunk 8: 构建验证与上线准备

### Task 14: 端到端测试与部署

**Files:**
- Create: `playwright.config.ts`
- Create: `e2e/auth.spec.ts`
- Create: `e2e/training.spec.ts`

- [ ] **Step 1: 配置 Playwright**

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: 1,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
})
```

- [ ] **Step 2: 写认证 E2E 测试**

```typescript
// e2e/auth.spec.ts
import { test, expect } from '@playwright/test'

const TEST_EMAIL = `test-${Date.now()}@example.com`
const TEST_PASSWORD = 'test123456'

test('register and login flow', async ({ page }) => {
  // 注册
  await page.goto('/register')
  await page.fill('[name="email"]', TEST_EMAIL)
  await page.fill('[name="password"]', TEST_PASSWORD)
  await page.fill('[name="confirmPassword"]', TEST_PASSWORD)
  await page.click('[type="submit"]')
  await expect(page).toHaveURL('/scenarios', { timeout: 10000 })

  // 退出
  await page.click('button:has-text("退出")')
  await expect(page).toHaveURL('/')

  // 登录
  await page.goto('/login')
  await page.fill('[name="email"]', TEST_EMAIL)
  await page.fill('[name="password"]', TEST_PASSWORD)
  await page.click('[type="submit"]')
  await expect(page).toHaveURL('/scenarios', { timeout: 10000 })
})

test('redirect to login when accessing protected route', async ({ page }) => {
  await page.goto('/scenarios')
  await expect(page).toHaveURL('/login')
})
```

- [ ] **Step 3: 写训练流程 E2E 测试（需要已登录状态）**

```typescript
// e2e/training.spec.ts
import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  const email = process.env.TEST_USER_EMAIL
  const password = process.env.TEST_USER_PASSWORD
  if (!email || !password) throw new Error('TEST_USER_EMAIL and TEST_USER_PASSWORD env vars are required')
  // 以测试账号登录（需要在 Supabase 中预先创建）
  await page.goto('/login')
  await page.fill('[name="email"]', email)
  await page.fill('[name="password"]', password)
  await page.click('[type="submit"]')
  await expect(page).toHaveURL('/scenarios', { timeout: 10000 })
})

test('can navigate to a level and see AI first message', async ({ page }) => {
  await page.click('text=升学复试')
  await expect(page).toHaveURL(/\/scenarios\/\d+/)

  const firstLevel = page.locator('a[href*="/train/"]').first()
  await firstLevel.click()
  await expect(page).toHaveURL(/\/train\/\d+/)

  // 等待 AI 第一条消息出现
  await expect(page.locator('text=面试官')).toBeVisible({ timeout: 15000 })
})
```

- [ ] **Step 4: 运行单元测试确认全部通过**

```bash
npm test
```
Expected: All tests passed

- [ ] **Step 5: 运行构建确认无编译错误**

```bash
npm run build
```
Expected: Build completed successfully

- [ ] **Step 6: 部署所有 Edge Functions**

```bash
npx supabase functions deploy chat
npx supabase functions deploy evaluate
```

- [ ] **Step 7: 部署前端到 Vercel（或其他平台）**

```bash
# 确保 Vercel CLI 已安装
npx vercel --prod
```

在 Vercel 环境变量中设置：
```
NEXT_PUBLIC_SUPABASE_URL=<your supabase url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your anon key>
```

- [ ] **Step 8: 最终手动验证（生产环境）**

访问生产 URL，完整走一遍：
1. 注册账号
2. 选择"升学复试" → "自我介绍"
3. 完成 3-5 轮对话
4. 结束训练，查看评分
5. 访问个人中心确认记录已保存

- [ ] **Step 9: 最终提交**

```bash
git add -A
git commit -m "feat: complete MVP implementation with E2E tests and deploy config"
```

---

## 附录：本地开发快速启动

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
cp .env.local.example .env.local
# 填入 Supabase URL 和 anon key

# 3. 推送数据库 schema 和种子数据
npx supabase db push
npx supabase db seed

# 4. 启动开发服务器
npm run dev

# 5. 运行测试
npm test
```
