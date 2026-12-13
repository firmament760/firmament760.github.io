#!/usr/bin/env node
/* 构建后自检：抓最常见的两类线上事故
 *  1. 页面引用了不存在的资源（路径写错 / 忘记放图）
 *  2. 内部链接指向不存在的页面（会导致 404）
 * 只做静态字符串扫描，不启浏览器，秒级完成。 */
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'dist');

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, acc); else acc.push(p);
  }
  return acc;
}
const rel = (p) => path.relative(OUT, p).split(path.sep).join('/');

const files = walk(OUT);
const htmls = files.filter(f => f.endsWith('.html'));
const existing = new Set(files.map(rel));
let bad = 0;

const ATTR_RE = /(?:src|href)\s*=\s*"([^"]+)"/g;
for (const f of htmls) {
  const dir = path.dirname(rel(f));
  const text = fs.readFileSync(f, 'utf8');
  const seen = new Set();
  let m;
  while ((m = ATTR_RE.exec(text))) {
    const u = m[1].trim();
    if (!u || /^(https?:|mailto:|tel:|data:|javascript:|#|\/\/)/.test(u)) continue;
    const clean = u.split('#')[0].split('?')[0];
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    const target = path.posix.normalize(path.posix.join(dir, clean));
    if (!existing.has(target)) {
      console.log(`  \x1b[31m✗\x1b[0m ${rel(f)}  \x1b[90m→\x1b[0m  缺失 ${target}`);
      bad++;
    }
  }
}

// 检查文章封面是否在数据里指向了不存在的文件
const dataFile = path.join(OUT, 'assets/js/posts-data.js');
if (fs.existsSync(dataFile)) {
  const t = fs.readFileSync(dataFile, 'utf8');
  const covers = [...t.matchAll(/"cover"\s*:\s*"([^"]+)"/g)].map(x => x[1]).filter(Boolean);
  for (const c of covers) {
    if (!existing.has(path.posix.normalize(c))) {
      console.log(`  \x1b[33m!\x1b[0m 文章封面缺失：${c}`);
      bad++;
    }
  }
}

if (bad) {
  console.log(`\n  \x1b[31m发现 ${bad} 处问题\x1b[0m（不影响本地打开，但上线后会 404）\n`);
  process.exitCode = 0; // 只警告，不阻断 CI
} else {
  console.log(`  \x1b[32m✓ 自检通过\x1b[0m  ${htmls.length} 个页面，内部链接与资源引用全部有效`);
}
