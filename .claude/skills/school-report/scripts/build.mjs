#!/usr/bin/env node
// يبني تقرير المدرسة من ملف بيانات JSON ويحفظه PDF (وصورة PNG للمعاينة).
// الاستخدام: node build.mjs <data.json> <out.pdf>
// الصور في ملف البيانات تُكتب بمسار نسبي إلى ملف JSON نفسه أو بمسار مطلق.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const here = path.dirname(fileURLToPath(import.meta.url));
const assets = path.resolve(here, "../assets");
const [, , dataArg, outArg] = process.argv;
if (!dataArg || !outArg) {
  console.error("الاستخدام: node build.mjs <data.json> <out.pdf>");
  process.exit(1);
}

const dataPath = path.resolve(dataArg);
const dataDir = path.dirname(dataPath);
const school = JSON.parse(fs.readFileSync(path.join(assets, "school.json"), "utf8"));
const data = { ...school, ...JSON.parse(fs.readFileSync(dataPath, "utf8")) };

const esc = (s = "") => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const imgUrl = p => {
  const abs = path.isAbsolute(p) ? p : path.join(dataDir, p);
  if (!fs.existsSync(abs)) { console.warn("صورة غير موجودة:", abs); return null; }
  return pathToFileURL(abs).href;
};

const ICONS = {
  doc: '<path d="M6 2h9l5 5v15H6z M15 2v5h5 M9 12h8 M9 16h8"/>',
  check: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v3h6V3 M9 13l2 2 4-4"/>',
  goal: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  done: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2"/>',
  outputs: '<path d="M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10"/>',
  impact: '<path d="M3 21h18 M6 17v-4 M10 17v-7 M14 17v-5 M18 17V7 M4 10l5-4 4 3 7-6"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l2-3h4l2 3"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6 M16 14c3 0 6 2 6 5"/>',
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[k] || ""}</svg>`;

// جدول البيانات: كل صفّين متجاورين في سطر واحد، والحقل wide يأخذ السطر كاملاً
const rows = [];
let pending = null;
for (const f of data.info || []) {
  if (f.wide) { if (pending) { rows.push([pending]); pending = null; } rows.push([f, "wide"]); continue; }
  if (pending) { rows.push([pending, f]); pending = null; } else pending = f;
}
if (pending) rows.push([pending]);
const infoHtml = rows.map(r => {
  if (r[1] === "wide") return `<tr><td class="label">${esc(r[0].label)}</td><td colspan="3">${esc(r[0].value)}</td></tr>`;
  const [a, b] = r;
  return `<tr><td class="label">${esc(a.label)}</td><td>${esc(a.value)}</td>${b ? `<td class="label">${esc(b.label)}</td><td>${esc(b.value)}</td>` : "<td></td><td></td>"}</tr>`;
}).join("");

const descHtml = (data.description || []).map(d =>
  `<div class="desc-row"><div class="desc-label">${icon(d.icon)}<span>${esc(d.label)}</span></div><div class="desc-text">${esc(d.text)}</div></div>`
).join("");

const indHtml = (data.indicators || []).map(i =>
  `<div class="ind-row"><span class="lbl">${esc(i.label)}</span><span class="val${String(i.value).length > 4 ? " small" : ""}">${esc(i.value)}</span></div>`
).join("");

const photos = (data.photos || []).map(imgUrl).filter(Boolean).slice(0, 4);
const photosHtml = photos.map(u => `<div class="photo"><img src="${u}"></div>`).join("");
const quoteHtml = data.quote ? `<div class="quote"><div class="ayah">${esc(data.quote.text)}</div>${data.quote.source ? `<div class="src">${esc(data.quote.source)}</div>` : ""}</div>` : "";

const logo = fs.existsSync(path.join(assets, "logo.png"))
  ? `<img src="logo.png" alt="">`
  : `<div class="ministry-text">وزارة التعليم</div><div class="ministry-en">Ministry of Education</div>`;

const sigHtml = (data.signatures || []).map(s => {
  const img = s.signature_image ? imgUrl(s.signature_image) : null;
  return `<div class="sig"><div class="role">${esc(s.role)}</div><div class="name">${esc(s.name)}</div>${img ? `<img src="${img}">` : ""}</div>`;
}).join("");

const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<base href="${pathToFileURL(assets + "/").href}"><link rel="stylesheet" href="style.css"></head><body>
<div class="page">
  <div class="corner tl"></div><div class="wave"></div>
  <div class="header">
    <div class="ministry">${logo}</div>
    <div class="school-lines"><div class="authority">${esc(data.authority)}</div><div class="school">${esc(data.school)}</div></div>
    <div class="header-spacer"></div>
  </div>
  <div class="title-bar"><div class="bar">${icon("doc")}<span>${esc(data.report_type)}</span></div></div>
  <div class="subject"><span class="leaf">❧</span><span class="pill">${esc(data.title)}</span><span class="leaf">❧</span></div>
  <table class="info"><tr><th>البيان</th><th>التعبئة</th><th>البيان</th><th>التعبئة</th></tr>${infoHtml}</table>
  <div class="card"><div class="card-head">${icon("check")}وصف التنفيذ</div><div class="card-body">${descHtml}</div></div>
  <div class="bottom">
    <div class="card indicators"><div class="card-head">${icon("people")}المؤشرات</div><div class="card-body">
      <div class="ind-head"><span>المؤشر</span><span>العدد</span></div>${indHtml}</div></div>
    <div class="card evidence n${photos.length || 1}"><div class="card-head">${icon("camera")}الشواهد المصورة</div><div class="card-body">${photosHtml}${quoteHtml}</div></div>
  </div>
  <div class="signatures">${sigHtml}</div>
</div></body></html>`;

const out = path.resolve(outArg);
const htmlOut = out.replace(/\.pdf$/i, "") + ".html";
fs.writeFileSync(htmlOut, html);

let chromium;
try { chromium = createRequire(import.meta.url)("playwright").chromium; }
catch { console.log("Playwright غير متوفر. تم حفظ HTML فقط:", htmlOut, "\nافتحه في المتصفح واطبعه PDF (A4، بدون هوامش، مع خلفيات)."); process.exit(0); }

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(htmlOut).href, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
// فحص الفيضان: هل خرج أي عنصر عن بطاقته أو عن حدود الصفحة؟
const overflow = await page.evaluate(() => {
  const pageBox = document.querySelector(".page").getBoundingClientRect();
  const bad = [];
  for (const body of document.querySelectorAll(".card-body")) {
    if (body.scrollHeight > body.clientHeight + 2) bad.push(body.parentElement.querySelector(".card-head").textContent.trim());
  }
  if (document.querySelector(".signatures").getBoundingClientRect().bottom > pageBox.bottom - 8) bad.push("التواقيع");
  return bad;
});
await page.pdf({ path: out, format: "A4", printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
await page.screenshot({ path: out.replace(/\.pdf$/i, "") + ".png", fullPage: false });
await browser.close();
console.log("تم:", out);
if (overflow.length) console.warn("تنبيه: المحتوى لا يتسع في صفحة A4، اختصر النصوص في:", overflow.join("، "));
