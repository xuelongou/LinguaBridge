#!/usr/bin/env node
/**
 * LinguaBridge 回归冒烟测试（Node 静态检查，一条命令跑全量）
 * 运行：node test/run-tests.js
 * 覆盖：文件完整性、内联脚本语法、关键锚点存在、断言计数、词表/语言字段齐全、无硬编码密钥泄漏。
 * 说明：浏览器内的功能正确性断言在页面 #/test 自检页运行；本脚本守护仓库底线，可在无浏览器环境执行。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
}

// 1. 必需文件存在
const requiredFiles = [
  'index.html', 'README.md', 'PRD.md', 'AGENTS.md', 'LICENSE',
  'CHANGELOG.md', 'assets/three.min.js', 'assets/OrbitControls.js',
  'data/phrases.md',
];
for (const f of requiredFiles) {
  check(`文件存在：${f}`, fs.existsSync(path.join(root, f)));
}

// 2. 抽取内联主脚本（无 src 的 <script> 块）
const html = read('index.html');
const blocks = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
const inline = blocks.filter((b) => !/\bsrc=/.test(b[1])).map((b) => b[2]).join('\n');
check('内联主脚本已抽取', inline.length > 1000, `${inline.length} 字符`);

// 3. 语法编译检查（不执行，不依赖浏览器全局）
try {
  new vm.Script(inline, { filename: 'index-inline.js' });
  check('内联脚本语法编译通过', true);
} catch (e) {
  check('内联脚本语法编译通过', false, e.message);
}

// 4. 关键锚点存在
const anchors = [
  'const LANGS', 'const SIGNS', 'const state', 'function renderTranslate',
  'function doTranslate', 'function mtOnline', 'function offlineEn',
  'function startASR', 'function stopASR', 'function toggleASR',
  'function speakResult', 'function findSignByText', 'function buildAvatar',
  'function runSelfTest', 'function esc', 'SIGN_POSE', 'SIGN_POSE_2D', 'SIGN_HAND',
];
for (const a of anchors) {
  check(`关键锚点：${a}`, inline.includes(a));
}

// 5. 断言计数应为 32
const tCount = (inline.match(/\bT\(/g) || []).length;
check('自检断言计数 = 32', tCount === 32, `实际 ${tCount} 条`);

// 6. 手语词 14 个、语言 6 种
const signCount = (inline.match(/match:\[/g) || []).length;
check('手语词表 = 14', signCount === 14, `实际 ${signCount} 词`);
const langCount = (inline.match(/\{code:"[a-z]+",\s*label:"/g) || []).length;
check('语言枚举 = 6', langCount === 6, `实际 ${langCount} 种`);

// 7. 无硬编码密钥 / 口令泄漏
const secretRe = /(api[_-]?key|secret|password|passwd|token)\s*[:=]\s*["'][^"'\s]{8,}["']/i;
check('无硬编码密钥 / 口令', !secretRe.test(html));
// 不允许出现内网 / 明文 http 接口地址（在线接口应为 https）
const httpRe = /http:\/\/[^\s"'<>)]+/g;
const httpUrls = (html.match(httpRe) || []).filter((u) =>
  !/^http:\/\/localhost|^http:\/\/127\.|w3\.org\/2000\/svg/.test(u));
check('无明文 http 接口地址', httpUrls.length === 0, httpUrls.join(', '));

// 8. 输入转义函数被引用（innerHTML 拼接前过 esc）
check('输入转义 esc() 已定义并被调用', (inline.match(/esc\(/g) || []).length >= 5);

// 输出报告
const pass = results.filter((r) => r.ok).length;
const total = results.length;
console.log(`\nLinguaBridge 回归冒烟：${pass}/${total} 通过`);
for (const r of results) {
  console.log(`${r.ok ? '✅' : '❌'} ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
}
if (pass !== total) {
  console.error('\n存在未通过检查，请修复后再提交。');
  process.exit(1);
}
console.log('\n全部通过。');
