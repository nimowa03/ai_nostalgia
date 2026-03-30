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
  const { style, outputDir, accentColor, accountName, config } = options;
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

    const data = {
      ...slide,
      slide_number: slideNumber,
      total_slides: String(totalSlides),
      accent_color: accentColor,
      account_name: accountName,
    };

    const rendered = replacePlaceholders(html, data);
    await page.setContent(rendered, { waitUntil: "load", timeout: 10000 }).catch(() => {});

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

  await renderSlides(slides, { style, outputDir, accentColor, accountName, config });
}

main().catch((err) => {
  console.error("렌더링 실패:", err.message);
  process.exit(1);
});
