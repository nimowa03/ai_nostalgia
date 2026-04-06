/**
 * 가독성 자동 검수 스크립트
 *
 * 렌더링된 슬라이드의 텍스트 가독성을 자동 점검한다.
 * render.js와 동일한 HTML을 Puppeteer에 로드하여 실제 렌더링 기준으로 측정.
 *
 * 사용법:
 *   node scripts/audit-readability.js
 *   node scripts/audit-readability.js --slides workspace/slides.json
 *
 * 검수 항목:
 *   1. 본문 줄 수 (5줄 이상 경고)
 *   2. 마지막 줄 너비 (줄 폭의 20% 미만이면 경고)
 *   3. 문장 길이 (50자 초과 경고)
 *   4. 텍스트 오버플로 (슬라이드 밖으로 넘침 에러)
 *   5. 빈 필드 (headline/body 비어있으면 에러)
 *   6. 텍스트 면적 비율 (40% 초과 경고)
 */

const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");

const ROOT = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--") && i + 1 < argv.length) {
      args[arg.slice(2)] = argv[++i];
    }
  }
  return args;
}

function loadConfig() {
  return JSON.parse(fs.readFileSync(path.join(ROOT, "config.json"), "utf-8"));
}

function loadTemplate(style, type) {
  const templatePath = path.join(ROOT, "templates", style, `${type}.html`);
  if (!fs.existsSync(templatePath)) return null;
  return fs.readFileSync(templatePath, "utf-8");
}

function toDataUri(filePath) {
  const resolved = path.resolve(ROOT, filePath);
  if (fs.existsSync(resolved)) {
    const ext = path.extname(resolved).toLowerCase().replace(".", "");
    const mime = ext === "jpg" ? "image/jpeg" : `image/${ext}`;
    const buf = fs.readFileSync(resolved);
    return `data:${mime};base64,${buf.toString("base64")}`;
  }
  return filePath;
}

function replacePlaceholders(html, data) {
  return html.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (key in data) {
      let val = String(data[key]);
      if (key.includes("image") && val && !val.startsWith("data:") && !val.startsWith("http")) {
        val = toDataUri(val);
      }
      return val.replace(/\n/g, "<br>");
    }
    return "";
  });
}

async function auditSlide(page, slideHtml, slideNum, slideType) {
  await page.setContent(slideHtml, { waitUntil: "load", timeout: 10000 }).catch(() => {});
  await page.evaluate(() => document.fonts.ready);

  const result = await page.evaluate(() => {
    const issues = [];
    const slideWidth = 1080;
    const slideHeight = 1350;

    // --- 1. headline 검수 ---
    const headlineEl = document.querySelector('.headline');
    if (headlineEl) {
      const text = headlineEl.textContent.trim();
      if (!text) {
        issues.push({ level: 'error', item: 'headline 비어있음', detail: '' });
      }
    }

    // --- 2. body 검수 ---
    const bodyEl = document.querySelector('.body');
    if (!bodyEl) return { issues, hasBody: false };

    const bodyText = bodyEl.textContent.trim();
    if (!bodyText) {
      issues.push({ level: 'error', item: 'body 비어있음', detail: '' });
      return { issues, hasBody: false };
    }

    const bodyRect = bodyEl.getBoundingClientRect();
    const bodyStyles = window.getComputedStyle(bodyEl);
    const lineHeight = parseFloat(bodyStyles.lineHeight) || parseFloat(bodyStyles.fontSize) * 1.7;
    const containerWidth = bodyRect.width;

    // 2a. 줄 수 카운팅
    const lineCount = Math.round(bodyRect.height / lineHeight);

    if (lineCount > 5) {
      issues.push({ level: 'warning', item: `줄 수: ${lineCount}줄`, detail: '5줄 이내 권장' });
    } else if (lineCount > 3) {
      issues.push({ level: 'info', item: `줄 수: ${lineCount}줄`, detail: '3줄 이내 최적' });
    }

    // 2b. 마지막 줄 너비
    const range = document.createRange();
    range.selectNodeContents(bodyEl);
    const rects = range.getClientRects();
    if (rects.length > 0) {
      const lastRect = rects[rects.length - 1];
      const lastLineWidth = lastRect.width;
      const lastLineRatio = lastLineWidth / containerWidth;

      if (lastLineRatio < 0.15) {
        issues.push({ level: 'warning', item: `마지막 줄: ${Math.round(lastLineRatio * 100)}%`, detail: '20% 이상 권장 — 시각적으로 허전' });
      } else if (lastLineRatio < 0.20) {
        issues.push({ level: 'info', item: `마지막 줄: ${Math.round(lastLineRatio * 100)}%`, detail: '약간 짧음' });
      }
    }

    // 2c. 문장별 길이
    const sentences = bodyText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    for (const sentence of sentences) {
      const len = sentence.trim().length;
      if (len > 60) {
        issues.push({ level: 'warning', item: `문장 ${len}자`, detail: `"${sentence.trim().slice(0, 20)}..." — 50자 이내 권장` });
      } else if (len > 50) {
        issues.push({ level: 'info', item: `문장 ${len}자`, detail: `"${sentence.trim().slice(0, 20)}..." — 경계선` });
      }
    }

    // 2d. 오버플로 감지
    if (bodyEl.scrollHeight > bodyEl.clientHeight + 5) {
      issues.push({ level: 'error', item: '텍스트 오버플로', detail: 'body 텍스트가 영역을 넘침' });
    }
    if (bodyRect.bottom > slideHeight) {
      issues.push({ level: 'error', item: '슬라이드 밖 넘침', detail: `body 하단이 ${Math.round(bodyRect.bottom)}px (슬라이드 ${slideHeight}px)` });
    }

    // --- 3. 전체 텍스트 면적 비율 ---
    let textArea = 0;
    const textEls = document.querySelectorAll('.headline, .body, .emphasis, .subtext, .badge-text');
    textEls.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        textArea += r.width * r.height;
      }
    });
    const slideArea = slideWidth * slideHeight;
    const textRatio = textArea / slideArea;

    if (textRatio > 0.40) {
      issues.push({ level: 'warning', item: `텍스트 면적: ${Math.round(textRatio * 100)}%`, detail: '40% 이하 권장 — 텍스트 과밀' });
    }

    // --- 4. subtext 검수 ---
    const subtextEl = document.querySelector('.subtext');
    if (subtextEl) {
      const subRect = subtextEl.getBoundingClientRect();
      if (subRect.bottom > slideHeight) {
        issues.push({ level: 'error', item: 'subtext 슬라이드 밖', detail: `하단 ${Math.round(subRect.bottom)}px` });
      }
    }

    return {
      issues,
      hasBody: true,
      metrics: {
        lineCount,
        bodyHeight: Math.round(bodyRect.height),
        containerWidth: Math.round(containerWidth),
        textRatio: Math.round(textRatio * 100),
        sentenceCount: sentences.length,
        maxSentenceLen: Math.max(...sentences.map(s => s.trim().length), 0)
      }
    };
  });

  return { slideNum, slideType, ...result };
}

async function main() {
  const args = parseArgs(process.argv);
  const config = loadConfig();
  const templateConfig = config.templates[config.defaults.template] || {};

  const slidesPath = path.resolve(args.slides || path.join(ROOT, "workspace", "slides.json"));
  const style = args.style || config.defaults.template;
  const accentColor = args.accent || templateConfig.accent_color || "#7A9CC6";
  const accountName = args.account || config.instagram;

  const slides = JSON.parse(fs.readFileSync(slidesPath, "utf-8"));
  const totalSlides = slides.length;

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  const { width, height } = config.defaults.dimensions;
  await page.setViewport({ width, height, deviceScaleFactor: 1 });

  console.log(`\n📋 가독성 검수 시작 (${totalSlides}장)\n`);

  let totalErrors = 0;
  let totalWarnings = 0;
  let totalInfos = 0;

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const slideNumber = String(i + 1).padStart(2, "0");
    const type = slide.type;

    const html = loadTemplate(style, type);
    if (!html) {
      console.log(`[${slideNumber}/${String(totalSlides).padStart(2, "0")}] ⏭️  ${type} — 템플릿 없음`);
      continue;
    }

    const data = {
      ...slide,
      slide_number: slideNumber,
      total_slides: String(totalSlides),
      accent_color: accentColor,
      account_name: accountName,
    };

    const rendered = replacePlaceholders(html, data);
    const result = await auditSlide(page, rendered, i + 1, type);

    const errors = result.issues.filter(i => i.level === 'error');
    const warnings = result.issues.filter(i => i.level === 'warning');
    const infos = result.issues.filter(i => i.level === 'info');

    totalErrors += errors.length;
    totalWarnings += warnings.length;
    totalInfos += infos.length;

    const status = errors.length > 0 ? '❌' : warnings.length > 0 ? '⚠️' : '✅';
    console.log(`[${slideNumber}/${String(totalSlides).padStart(2, "0")}] ${status} ${type}`);

    if (result.metrics) {
      const m = result.metrics;
      console.log(`     줄 수: ${m.lineCount} | 문장: ${m.sentenceCount}개 (최장 ${m.maxSentenceLen}자) | 면적: ${m.textRatio}%`);
    }

    for (const issue of errors) {
      console.log(`     ❌ ${issue.item}${issue.detail ? ' — ' + issue.detail : ''}`);
    }
    for (const issue of warnings) {
      console.log(`     ⚠️  ${issue.item}${issue.detail ? ' — ' + issue.detail : ''}`);
    }
    for (const issue of infos) {
      console.log(`     ℹ️  ${issue.item}${issue.detail ? ' — ' + issue.detail : ''}`);
    }
  }

  await browser.close();

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`검수 완료: ❌ ${totalErrors}건 | ⚠️  ${totalWarnings}건 | ℹ️  ${totalInfos}건`);

  if (totalErrors > 0) {
    console.log(`\n🔴 에러가 있습니다. 수정 후 재렌더링이 필요합니다.`);
    process.exit(1);
  } else if (totalWarnings > 0) {
    console.log(`\n🟡 경고가 있습니다. 확인을 권장합니다.`);
  } else {
    console.log(`\n🟢 모든 슬라이드가 가독성 기준을 통과했습니다.`);
  }
}

main().catch((err) => {
  console.error("검수 실패:", err.message);
  process.exit(1);
});
