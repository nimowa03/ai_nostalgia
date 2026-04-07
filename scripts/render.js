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

function loadSlides(slidesPath) {
  const raw = fs.readFileSync(slidesPath, "utf-8");
  return JSON.parse(raw);
}

function loadTemplate(style, type) {
  const templatePath = path.join(ROOT, "templates", style, `${type}.html`);
  if (!fs.existsSync(templatePath)) {
    throw new Error(`템플릿을 찾을 수 없습니다: ${templatePath}`);
  }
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

async function renderSlides(slides, options) {
  const { style, outputDir, accentColor, accountName, config, theme } = options;
  const totalSlides = slides.length;
  const { width, height } = config.defaults.dimensions;

  fs.mkdirSync(outputDir, { recursive: true });

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const type = slide.type;
    const slideNumber = String(i + 1).padStart(2, "0");

    const html = loadTemplate(style, type);

    const themeData = {};
    if (theme) {
      for (const [k, v] of Object.entries(theme)) {
        themeData[`theme_${k}`] = v;
      }
    }

    const data = {
      ...slide,
      ...themeData,
      slide_number: slideNumber,
      total_slides: String(totalSlides),
      accent_color: accentColor,
      account_name: accountName,
    };

    const rendered = replacePlaceholders(html, data);
    await page.setContent(rendered, { waitUntil: "load", timeout: 10000 }).catch(() => {});

    // 폰트 로딩 대기 후 문장 인식 자동 줄바꿈
    await page.evaluate(() => document.fonts.ready);

    // 문장 끝(. ! ?)에서 남은 공간 vs 다음 문장 폭을 비교:
    //   fitRatio(남은 공간 / 다음 문장 폭) < 0.7 → 다음 문장을 새 줄로
    //   fitRatio >= 0.7 → 이어 씀 (70% 이상 들어가면 자연스러움)
    // 멀티패스: break 삽입 후 레이아웃이 바뀌므로 최대 3회 반복
    // tempSpan은 bodyEl 안에 삽입하여 폰트 컨텍스트 일치시킴
    for (let pass = 0; pass < 3; pass++) {
      const changed = await page.evaluate(() => {
        const bodyEl = document.querySelector('.body');
        if (!bodyEl) return false;

        const containerRect = bodyEl.getBoundingClientRect();
        const containerWidth = containerRect.width;

        const walker = document.createTreeWalker(bodyEl, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        let n;
        while ((n = walker.nextNode())) textNodes.push(n);

        const breaks = [];
        for (const tNode of textNodes) {
          const text = tNode.textContent;
          for (let i = 0; i < text.length - 1; i++) {
            // 문장 끝 감지: . ! ? 뒤에 공백이 올 때
            // 단, 따옴표 안("..." '...')의 마침표/물음표는 건너뜀
            // 따옴표 닫힌 직후(." ?" !')가 진짜 문장 경계
            let punctEnd = i;
            if (/[.!?]/.test(text[i]) && /["'"\u201D\u2019]/.test(text[i + 1])) {
              // ." ?" !' 패턴 → 따옴표 닫힌 뒤가 문장 끝
              if (i + 2 < text.length && text[i + 2] === ' ') {
                punctEnd = i + 1; // 따옴표 위치를 끝으로
              } else {
                continue;
              }
            } else if (/[.!?]/.test(text[i]) && text[i + 1] === ' ') {
              // 일반 마침표 + 공백
              // 단, 따옴표 안이면 skip (ASCII "는 홀짝으로 판별)
              const before = text.slice(0, i);
              const asciiQuotes = (before.match(/"/g) || []).length;
              const smartOpen = (before.match(/[\u201C]/g) || []).length;
              const smartClose = (before.match(/[\u201D]/g) || []).length;
              const inQuotes = (asciiQuotes % 2 === 1) || (smartOpen > smartClose);
              if (inQuotes) continue; // 따옴표 안 → skip
              punctEnd = i;
            } else {
              continue;
            }

            // 1) 문장 끝 위치 측정 (punctEnd = 마침표 또는 닫는 따옴표 위치)
            const range = document.createRange();
            range.setStart(tNode, punctEnd);
            range.setEnd(tNode, punctEnd + 1);
            const rects = range.getClientRects();
            if (rects.length === 0) continue;
            const charRect = rects[rects.length - 1];
            const remainingWidth = containerRect.right - charRect.right;

            // 이미 줄 시작 근처면 skip (남은 공간이 거의 전체 줄)
            if (remainingWidth > containerWidth * 0.9) continue;

            // 2) 다음 문장 폭 측정 (임시 span으로 한 줄 렌더링)
            const nextText = text.slice(punctEnd + 2);
            if (!nextText.trim()) continue;
            const nextEnd = nextText.search(/[.!?]\s|[.!?]$/);
            const nextSentence = nextEnd >= 0
              ? nextText.slice(0, nextEnd + 1)
              : nextText;

            const tempSpan = document.createElement('span');
            tempSpan.style.position = 'absolute';
            tempSpan.style.visibility = 'hidden';
            tempSpan.style.whiteSpace = 'nowrap';
            tempSpan.style.left = '0';
            tempSpan.style.top = '-9999px';
            tempSpan.textContent = nextSentence;
            bodyEl.appendChild(tempSpan);
            const nextWidth = tempSpan.getBoundingClientRect().width;
            bodyEl.removeChild(tempSpan);

            // 3) 문장 성격 분석 + 비율 판단
            const fitRatio = remainingWidth / nextWidth;
            const nextTrimmed = nextSentence.trimStart();

            // 접속사 목록
            const connectors = ['그런데', '하지만', '그래서', '그러나', '다만', '즉', '또한', '그리고'];
            const startsWithConnector = connectors.some(c => nextTrimmed.startsWith(c));

            // 다음 문장이 짧음 (줄의 35% 미만) → 혼자 한 줄이면 허전 → 이어 씀
            if (nextWidth < containerWidth * 0.35) {
              continue;
            }

            // 접속사로 시작 + 현재 문장이 짧음 (줄의 40% 미만 사용) → 이어 씀
            if (startsWithConnector && (containerWidth - remainingWidth) < containerWidth * 0.4) {
              continue;
            }

            // 기존 fitRatio 판단
            if (fitRatio < 0.7) {
              breaks.push({ node: tNode, offset: punctEnd + 2 });
            }
          }
        }

        for (let i = breaks.length - 1; i >= 0; i--) {
          const { node, offset } = breaks[i];
          if (offset < node.textContent.length) {
            const after = node.splitText(offset);
            node.parentNode.insertBefore(document.createElement('br'), after);
          }
        }

        return breaks.length > 0;
      });
      if (!changed) break;
    }

    const outPath = path.join(outputDir, `slide_${slideNumber}.png`);
    await page.screenshot({ path: outPath, type: "png" });
    console.log(`[${slideNumber}/${String(totalSlides).padStart(2, "0")}] ${outPath}`);
  }

  await browser.close();
  console.log(`\n렌더링 완료: ${totalSlides}장 → ${outputDir}`);
}

async function main() {
  const args = parseArgs(process.argv);
  const config = loadConfig();
  const templateConfig = config.templates[config.defaults.template] || {};

  const slidesPath = path.resolve(args.slides || path.join(ROOT, "workspace", "slides.json"));
  const style = args.style || config.defaults.template;
  const outputDir = path.resolve(args.output || path.join(ROOT, "output"));
  const accentColor = args.accent || templateConfig.accent_color || "#7A9CC6";
  const accountName = args.account || config.instagram;
  const themeName = args.theme || config.defaults.theme || "dark";
  const theme = (config.themes && config.themes[themeName]) || config.themes.dark;

  const slides = loadSlides(slidesPath);

  // image-map.json fallback: slides.json에 image_url이 없으면 자동 주입
  const imageMapPath = path.resolve(path.dirname(slidesPath), "image-map.json");
  if (fs.existsSync(imageMapPath)) {
    const imageMap = JSON.parse(fs.readFileSync(imageMapPath, "utf-8"));
    for (let i = 0; i < slides.length; i++) {
      const entry = imageMap[String(i + 1)];
      if (!slides[i].image_url && entry && entry.image_url && entry.source !== "failed" && entry.source !== "none") {
        slides[i].image_url = entry.image_url;
      }
    }
  }

  await renderSlides(slides, { style, outputDir, accentColor, accountName, config, theme });
}

main().catch((err) => {
  console.error("렌더링 실패:", err.message);
  process.exit(1);
});
