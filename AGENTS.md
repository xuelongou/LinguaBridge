# AGENTS.md · 给新接手的人 / 新 AI 会话的上下文工程说明

> 目的：任何新成员或新开启的 AI 对话，先读本文件，5 分钟内理解项目约束、结构、运行方式与禁区，再动手改代码。
> 配套文件：`PRD.md`（意图与三不原则）、`README.md`（面向使用者）、`docs/工程复盘报告.md`（决策与返工归因）。

## 1. 这个项目是什么

**语桥 LinguaBridge**：纯前端、单文件、可离线演示的「轮流式双向沟通」原型。输入一句方言 / 外语 → 翻译成另一种语言 → 命中已收录词时用卡通手语形象做视觉示意。

- 形态：原生 HTML/CSS/JS，**无框架、无构建步骤、无后端**；主程序 `index.html`（内联 CSS/JS/SVG，hash 路由五视图）。
- 运行时：three.js r128 + OrbitControls 走本地 `assets/`，**不走 CDN**；3D 形象由 `buildAvatar()` 现场程序化生成，不依赖模型文件；2D 形象是内联 SVG。
- 在线演示：https://xuelongou.github.io/LinguaBridge/

## 2. 三不原则（改代码前先确认不越界）

1. **不做连续手语识别 / 手语生成**：不接摄像头关键点分类、不做语句转手语动画。
2. **不做后端、用户系统与数据落库**：不搭服务器、不存账号、不持久化对话。
3. **不自研 / 训练大模型，不承诺专业准确率**：翻译用现成免费接口 + 本地词库；手语是示意级动作，不声称标准手语或动捕。

更多边界见 `PRD.md` 第 5 节。**遇到想加的新功能，先回到 PRD 判断是否越界；越界功能另立意图声明，不在当前版本顺手实现。**

## 3. 目录结构与关键文件

```
LinguaBridge/
├─ index.html               主程序（单文件自包含）
│                           路由：#/home #/translate #/sign #/test #/defense
├─ assets/                  本地三维运行时（three.min.js / OrbitControls.js）
├─ data/phrases.md          22 条场景词卡六语对照（备份 / 可编辑源）
├─ docs/
│  ├─ 答辩稿.md             演示脚本、边界口径、追问预案
│  ├─ 3D姿态微调说明.md      三层控制原理、骨骼命名、逐词校准方法
│  ├─ 工程复盘报告.md        人机分工归因、关键决策、失败尝试与技术债
│  └─ weekly-lab/           课程 14 周对照、A1–A8 作业证据、面试预案
├─ test/run-tests.js        Node 回归冒烟脚本（一条命令跑全量静态检查）
├─ PRD.md                   意图声明、输入输出契约、三不原则、验收条件
├─ AGENTS.md                本文件（上下文工程规范）
├─ CHANGELOG.md             版本改动记录（症状 / 根因 / 修法三段式）
├─ LICENSE                  MIT 许可证
└─ 启动演示.bat             Windows 一键启动
```

## 4. 代码内关键锚点（按内容定位，行号会随改动漂移）

| 锚点 | 作用 |
|---|---|
| `LANGS` | 6 语言枚举 `{code,label,tts}`；`ttsCode()` 给 TTS/ASR 语言码，`mtCode()` 把 `sc` 映射为 `zh` |
| `SIGNS` | 14 个手语词，字段 `no/word/anim/pos/line/scene/tips/steps/desc/svg/match/modelAct` |
| `state` | 集中状态：`view/src/tgt/bankIndex/signActive/signStream/lastResult/convo/offline/avatarMode/asr` |
| `renderTranslate()` / `doTranslate()` | 翻译页渲染；翻译分流主流程（词库 → 在线 → 离线规则） |
| `mtOnline()` / `offlineEn()` | 在线两级翻译；离线英语句式兜底 |
| `startASR()` / `stopASR()` / `toggleASR()` | 语音输入半双工控制；`asrReq` 请求序号隔离迟到结果 |
| `speakResult()` | TTS 朗读译文 |
| `findSignByText()` / `signBridgeBtn()` / `wireToSign()` | 文字 → 手语词桥接 |
| `buildAvatar()` / `SIGN_POSE` / `SIGN_POSE_2D` / `SIGN_HAND` | 3D 形象建模、3D/2D 姿态表、6 套手型 |
| `runSelfTest()` | 自检断言（`T(group,name,fn)`），当前 35 条 |
| `esc()` | 用户输入 HTML 转义，所有 `innerHTML` 拼接前必须过一遍 |

## 5. 运行与测试

**本地运行**
- Windows：双击 `启动演示.bat`；或直接用 Chrome / Edge 打开 `index.html`。
- 摄像头是备选取景，拒绝授权不影响任何演示。

**回归测试（终端一条命令）**
```
node test/run-tests.js
```
脚本做静态回归：文件完整性、inline script 语法检查、关键锚点存在、断言计数为 32、14 词 / 6 语言字段齐全、无硬编码密钥泄漏。

**浏览器自检**
- 打开 `#/test` 点「重新自检」，应 100% 通过（依赖 WebGL 的 3D 结构项在无 WebGL 环境跳过）。

**调试入口**
- `index.html?pose=3&cam=side#/sign` 定格第 4 个词侧面视角；`cam=front|side|close|face`，`only=stage` 全屏舞台；`?avatar=3d|2d` 切形象档位。

## 6. 代码风格与改动纪律

- 单文件内按「配置常量 → 状态 → 工具函数 → 视图渲染 → 事件绑定 → 自检」顺序组织；新增函数就近放在相关功能旁。
- 命名：中文注释 + 英文标识符；变量驼峰；数据字段沿用现有命名，不新造同义词（避免 `userId` / `user_id` 式契约断裂）。
- 改姿态表时 3D `SIGN_POSE` 与 2D `SIGN_POSE_2D` **两张一起改**，保持同一套手位语义。
- 不引入需要复杂云端配置的庞大框架；第三方资源优先内联或本地化。
- 改完必须：跑 `node test/run-tests.js` + 浏览器自检；确认离线路径不破。

## 7. 接口契约（模块间约定）

- 翻译结果对象进入 `state.lastResult` 与 `state.convo`，字段约定见 `doTranslate()` 写回处；新增展示字段先在该处补齐，不要在渲染层临时拼字段。
- 手语匹配：`SIGNS[].match` 是字符串数组，`findSignByText()` 用全等 + 包含匹配；新增同义词只改 `match`，不改匹配逻辑。
- 语言码：对外枚举用 `LANGS.code`；TTS/ASR 码走 `ttsCode()`；翻译接口码走 `mtCode()`；不要在函数内手写语言码映射。

## 8. AI 协同控制面（人机分工秩序）

1. **意图先于代码**：没有明确需求与输入输出契约，不直接让 AI 写代码；先在 `PRD.md` / 提交信息里写清意图。
2. **人类行使审查**：AI 生成的代码逐行审查 `git diff`，不盲目接受全量覆盖；关键修改人工核对执行路径。
3. **单工作区串行写入**：不同时开多个 AI 会话并发改同一文件；一次只让 AI 聚焦一个明确小任务（单次不超过 2 个相关函数）。
4. **安全脱敏**：不把真实 API 密钥、口令、个人敏感数据写进代码或上传公网；在线接口只走无密钥免费端点。
5. **证据归档**：验证通过再做原子提交；验证失败先安全恢复并记录故障分析，不用虚构测试记录代替实操。

## 9. 常见上手问题

- **页面白屏**：确认 `assets/three.min.js`、`OrbitControls.js` 在位；无 WebGL 时切 2D 通道，形象仍可演示。
- **在线翻译不出**：先看是否开了离线模式；接口超时会回落离线规则，结果区有来源标注。
- **想加新词**：先在 `SIGNS` 加词并同步两张姿态表、SVG 示意图、自检计数；再补 `match` 同义词。
- **自检条数变了**：`runSelfTest()` 里每加一条 `T(...)`，同步更新本文件与 README 里的断言计数。
