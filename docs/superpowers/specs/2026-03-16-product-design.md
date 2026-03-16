# 社恐沟通演讲训练器 — 产品设计文档

**日期**：2026-03-16
**状态**：已确认，待实施

---

## 1. 产品定位

**核心价值**：提供一个零评判的 AI 练习空间，让用户反复试错、即时拿到反馈，逐步建立真实场景的沟通信心。

**平台**：Web 应用（桌面端优先，响应式兼容移动端）

---

## 2. 目标用户

| 人群 | 核心痛点 |
|------|---------|
| 在校大学生 / 研究生 | 保研/考研复试发挥失常，上课不敢发言 |
| 职场新人（0–3 年） | 面试紧张、会议不敢开口、汇报逻辑混乱 |
| 社恐人群（全年龄） | 初次见面不知说什么、拒绝别人很难开口 |
| 需要公开演讲者 | 婚礼致辞、年会发言、TED 式分享恐惧 |

**共同特征**：知道自己需要提升，但缺乏安全的练习环境——现实中出错代价太高，和朋友练又尴尬。

---

## 3. 核心训练场景

采用**场景关卡模式**：按场景分类，每个场景下包含多个具体关卡。训练流程：选关卡 → AI 设定情境 → 用户文字/语音回复 → AI 实时反馈 + 结束后评分。

### 全部场景与关卡（共 37 个）

**升学复试**（8 个关卡）
1. 自我介绍（3分钟版）
2. 导师专业问题问答
3. 研究经历讲解与追问
4. 英文面试对话
5. 导师追问应对
6. 即兴学术观点表达
7. 跨专业申请解释
8. 综合素质面试

**职场沟通**（10 个关卡）
1. 求职面试自我介绍
2. 行为面试题（STAR 法则）
3. 压力面试应对
4. 工作进度汇报
5. 会议中被点名发言
6. 向上级提出不同意见
7. 跨部门协作沟通
8. 客户电话沟通
9. 述职报告
10. 职场冲突处理

**公开演讲**（6 个关卡）
1. 5分钟主题演讲
2. 即兴发言（随机话题，30秒准备）
3. 课堂 / 组会分享
4. 活动主持与串场
5. TED 风格演讲
6. 答辩与提问环节

**社交场景**（8 个关卡）
1. 初次见面破冰
2. 饭局 / 聚会参与对话
3. 礼貌拒绝请求
4. 表达感谢与道歉
5. 维系关系的日常对话
6. 向陌生人求助
7. 处理尴尬沉默
8. 微信文字沟通（书面练习）

**突发社恐时刻**（5 个关卡，随机触发）
1. 被意外叫起来回答问题
2. 电话 / 视频沟通紧张
3. 需要当众纠正错误
4. 被人误解需要解释
5. 临时顶替发言

### 单关卡训练流程

1. 情境介绍（你将面对什么）
2. AI 扮演对话对象开始对话
3. 用户文字或语音回复（≤ 10 轮对话）
4. 中间可随时查看提示（每关预设 2–3 条）
5. 用户主动结束或达到轮次上限后，触发评分

---

## 4. MVP 页面结构

**设计风格**：全宽布局 · 极简黑白 · 大留白 · 无装饰图标

### 7 个核心页面

| 页面 | 说明 |
|------|------|
| ① 首页 | 大标题 + 两个 CTA 按钮 + 底部场景栏（纯文字） |
| ② 登录 / 注册 | 邮箱密码表单，JWT 鉴权，后续支持微信登录 |
| ③ 场景选择 | 5 张场景卡片（名称 + 描述 + 关卡数），无图标 |
| ④ 关卡列表 | 已完成 / 进行中 / 锁定三种状态，顺序解锁 |
| ⑤ 训练对话 | 宽屏，左侧对话区 + 右侧提示面板 + 底部输入框（文字/语音切换） |
| ⑥ 训练结果 | 大评分数字 + 三维度分值 + AI 文字反馈 + 下一关推荐 |
| ⑦ 个人中心 | 打卡记录 + 各场景进度 + 最近训练历史 |

---

## 5. 技术架构

### 技术选型

| 层级 | 技术 | 说明 |
|------|------|------|
| 前端框架 | Next.js 14 + TypeScript | App Router，SSR/SSG 混合 |
| 样式 | Tailwind CSS | 快速实现设计稿 |
| 状态管理 | Zustand | 轻量，适合管理对话消息状态 |
| 后端 / BaaS | Supabase | PostgreSQL + Auth + Edge Functions |
| AI 对话模型 | DeepSeek V3（主）/ 通义 Qwen（备） | 中文强，支持流式输出，成本低 |
| 语音转文字 | 阿里云 ASR（后端中转） | 音频不直接上传到第三方，经 Edge Function 中转 |
| 模型降级 | 豆包 API | 主力模型超时（>10s）或返回 5xx 时自动切换 |

### Edge Functions 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/functions/chat` | POST | 接收用户消息 + 对话历史，调用 AI，SSE 流式返回 AI 回复 |
| `/functions/evaluate` | POST | 接收完整对话内容，调用 AI 生成结构化评分 JSON |
| `/functions/asr` | POST | 接收前端上传的音频 Blob，调用阿里云 ASR，返回文字 |
| `/functions/progress` | GET/POST | 读写用户关卡解锁状态与训练记录 |

**API Key 安全**：所有第三方 API Key（DeepSeek、阿里云 ASR）仅存放于 Supabase Edge Function 的环境变量中，前端不持有任何 API Key。

### 数据库表结构（Supabase PostgreSQL）

```sql
-- 用户表（由 Supabase Auth 管理，扩展字段）
profiles (
  id uuid PRIMARY KEY REFERENCES auth.users,
  display_name text,
  created_at timestamptz DEFAULT now()
)

-- 场景配置
scenarios (
  id serial PRIMARY KEY,
  name text NOT NULL,           -- e.g. "升学复试"
  description text,
  sort_order int
)

-- 关卡配置
levels (
  id serial PRIMARY KEY,
  scenario_id int REFERENCES scenarios,
  title text NOT NULL,          -- e.g. "自我介绍（3分钟版）"
  system_prompt text NOT NULL,  -- AI 角色扮演的 system prompt 模板
  hints text[],                 -- 预设提示，最多 3 条
  sample_answer text,           -- 范例回答
  max_turns int DEFAULT 10,
  sort_order int
)

-- 训练会话记录
training_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles,
  level_id int REFERENCES levels,
  messages jsonb NOT NULL,      -- 完整对话历史 [{role, content, ts}]
  score_overall int,            -- 综合评分 0-100
  score_fluency int,
  score_logic int,
  score_relevance int,
  ai_feedback text,             -- AI 文字反馈
  completed_at timestamptz DEFAULT now()
)

-- 用户关卡进度
user_progress (
  user_id uuid REFERENCES profiles,
  level_id int REFERENCES levels,
  status text CHECK (status IN ('locked','available','completed')),
  best_score int,
  attempt_count int DEFAULT 0,
  PRIMARY KEY (user_id, level_id)
)
```

**RLS 策略**：所有表均启用行级安全策略（RLS），`user_id = auth.uid()` 确保用户只能读写自己的数据。

### AI 交互协议

**System Prompt 模板示例**（以"导师专业问题问答"为例）：

```
你是复旦大学新闻学院的一位严谨但友善的导师，正在对申请保研的学生进行面试。
你的任务是通过提问考察学生的专业深度、研究能力和学术潜力。
请用中文对话，语气专业但不刁难。
每轮最多说 2-3 句话，并以一个追问结尾。
不要跳出角色，不要自我介绍为 AI。
```

**评分维度与标准**（满分 100 分）：

| 维度 | 权重 | 说明 |
|------|------|------|
| 流畅度 | 33% | 表达是否顺畅，无过多停顿/重复/语气词 |
| 逻辑性 | 33% | 回答是否有结构，观点是否清晰有条理 |
| 针对性 | 34% | 是否切题，是否直接回应了对方的问题 |

评分由 `/evaluate` 接口调用 AI 完成，要求返回以下 JSON：
```json
{
  "score_overall": 82,
  "score_fluency": 85,
  "score_logic": 78,
  "score_relevance": 83,
  "feedback": "开头可以更简洁，建议直接切入研究方向……",
  "sample_answer": "（范例回答全文）"
}
```

### 语音输入方案

1. 浏览器使用 `MediaRecorder` 录音，生成音频 Blob
2. 前端将 Blob POST 到 `/functions/asr`（经 Supabase Edge Function 中转）
3. Edge Function 持有阿里云 ASR 的 API Key，调用 ASR 返回文字
4. 文字返回前端，填入对话输入框，用户确认后发送

**音频数据不落盘**：音频 Blob 仅在内存中处理，ASR 调用完成后不存储，符合最小化数据收集原则。

### 核心数据流（一次语音训练）

```
用户录音 (MediaRecorder → Blob)
  → POST /functions/asr → 阿里云 ASR → 返回文字
  → 用户确认文字 → POST /functions/chat（含对话历史）
  → Edge Function 拼装 system prompt → 调用 DeepSeek V3
  → SSE 流式推送至前端展示
  → 用户结束训练 → POST /functions/evaluate
  → AI 返回评分 JSON → 写入 training_sessions
  → 更新 user_progress → 前端跳转结果页
```

---

## 6. 后续可扩展功能

### 第二期
- 语音质量分析：语速、停顿频率、语气词检测（"那个"、"就是"出现次数）
- 打卡连续天数 + 成就系统（增加用户黏性）
- 关卡难度分级（入门 / 进阶 / 挑战）
- 微信登录 / 训练成绩分享卡

### 第三期
- AI 实时打断纠正（对话中途给提示，而非只在结束后）
- 自定义场景（用户描述场景，AI 生成训练）
- 历史对话回放 + 逐句评注
- 朋友对战 / 打卡排行榜

### 远期探索
- 视频模式（摄像头 + AI 分析表情/肢体语言）
- 企业版 / 高校版
- AI 教练角色（有名字、有风格，长期陪练关系）

---

## 7. MVP 范围边界

### MVP 第一批上线（Must-have）

**功能**：
- 用户注册/登录（邮箱密码）
- 场景选择 + 关卡列表（顺序解锁）
- **文字**训练对话（核心流程，语音为 MVP 后期追加）
- AI 评分与反馈（三维度评分 + 文字建议 + 范例回答）
- 个人中心（训练记录 + 场景进度）

**关卡内容**：MVP 仅上线以下 10 个关卡（覆盖核心用户群，其余后续填充）：

| 场景 | 关卡 |
|------|------|
| 升学复试 | 自我介绍、导师专业问题问答、研究经历讲解 |
| 职场沟通 | 求职面试自我介绍、行为面试题、会议中被点名发言 |
| 公开演讲 | 即兴发言 |
| 社交场景 | 初次见面破冰、礼貌拒绝请求 |
| 突发时刻 | 被意外叫起来回答问题 |

### MVP 后续迭代（Nice-to-have，不阻塞上线）
- 语音输入支持
- 剩余 27 个关卡内容填充
- 微信登录
- 移动端响应式优化
- 成就与打卡系统
