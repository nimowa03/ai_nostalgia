const fs = require("fs");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");
const { fixBackground } = require("./fix-bg");

const ROOT = path.resolve(__dirname, "..");

// --- 설정 ---
const MODEL_PRO = "gemini-3-pro-image-preview";
const MODEL_FLASH = "gemini-2.5-flash-image";
const MODEL = process.env.USE_FLASH === "1" ? MODEL_FLASH : MODEL_PRO;

function loadConfig() {
  const configPath = path.join(ROOT, "config.json");
  if (fs.existsSync(configPath)) {
    return JSON.parse(fs.readFileSync(configPath, "utf-8"));
  }
  return {};
}

function loadAccentColor(config) {
  const templateName = config.defaults?.template || "nostalgia";
  return config.templates?.[templateName]?.accent_color || "#7A9CC6";
}

function buildPromptTemplate(accentColor, bgColor) {
  const bgDesc = bgColor === "#F5F5F5" ? `on ${bgColor} light gray background` : `on ${bgColor} dark charcoal background`;
  return [
    "minimalist vector illustration",
    "clean lines",
    "flat design with subtle gradients",
    "soft shadows",
    "professional tech style",
    `muted purple and blue tones matching ${accentColor}`,
    bgDesc,
    "centered composition",
    "single focal object",
    "large negative space on top and bottom for text overlay",
    "high legibility",
    "simple composition",
    "no text",
  ].join(", ");
}

// --- CLI 인자 파싱 ---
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

// --- slides.json에서 슬라이드별 이미지 소재 추출 ---
function extractSubject(slide, index) {
  const type = slide.type;

  // CTA 슬라이드는 고정 마스코트 이미지 사용 → 생성 불필요
  if (type === "cta") return null;

  // 이미 image_url이 지정된 슬라이드는 건너뜀
  if (slide.image_url && slide.image_url !== "") return null;

  // headline + body에서 핵심 키워드 추출
  const headline = (slide.headline || "")
    .replace(/<[^>]+>/g, "")
    .replace(/\\n/g, " ")
    .replace(/\n/g, " ")
    .trim();

  const body = (slide.body || slide.emphasis || "")
    .replace(/<[^>]+>/g, "")
    .replace(/\\n/g, " ")
    .replace(/\n/g, " ")
    .trim();

  return `${headline} ${body}`.trim();
}

// --- 한국어 소재를 영문 프롬프트로 변환 ---
function buildPrompt(subject, promptTemplate) {
  return `${subject}, ${promptTemplate}`;
}

// --- 이미지 생성 API 호출 ---
async function generateImage(ai, prompt, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          responseModalities: ["TEXT", "IMAGE"],
          imageConfig: {
            aspectRatio: "4:3",
            imageSize: "1K",
          },
        },
      });

      // 응답에서 이미지 파트 찾기
      const parts = response.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData) {
          return Buffer.from(part.inlineData.data, "base64");
        }
      }

      console.warn(`  경고: 이미지가 응답에 없음 (시도 ${attempt + 1}/${retries + 1})`);
    } catch (err) {
      console.warn(`  API 오류 (시도 ${attempt + 1}/${retries + 1}): ${err.message}`);
      if (attempt < retries) {
        // 재시도 전 잠시 대기 (rate limit 대응)
        await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
      }
    }
  }
  return null;
}

// --- 메인 ---
async function main() {
  // .env 로드
  const envPath = path.join(ROOT, ".env");
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf-8");
    for (const line of envContent.split("\n")) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#")) {
        const eqIdx = trimmed.indexOf("=");
        if (eqIdx > 0) {
          const key = trimmed.slice(0, eqIdx).trim();
          const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
          process.env[key] = val;
        }
      }
    }
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    console.error("오류: GOOGLE_API_KEY가 설정되지 않았습니다.");
    console.error(".env 파일에 GOOGLE_API_KEY=your_key 형태로 추가해주세요.");
    process.exit(1);
  }

  const args = parseArgs(process.argv);
  const slidesPath = path.resolve(
    args.slides || path.join(ROOT, "workspace", "slides.json")
  );
  const outputDir = path.resolve(args.output || path.join(ROOT, "images"));
  const imageMapPath = path.resolve(
    args["image-map"] || path.join(ROOT, "workspace", "image-map.json")
  );

  // 특정 슬라이드만 생성 (예: --only 1,3,5)
  const onlySlides = args.only
    ? args.only.split(",").map((n) => parseInt(n.trim(), 10))
    : null;

  // config 로드 → 테마 + 프롬프트 템플릿 생성
  const config = loadConfig();
  const accentColor = args.accent || loadAccentColor(config);
  const themeName = args.theme || config.defaults?.theme || "dark";
  const theme = config.themes?.[themeName] || config.themes?.dark || {};
  const bgColor = theme.bg || "#1A1A1A";
  const PROMPT_TEMPLATE = buildPromptTemplate(accentColor, bgColor);
  console.log(`악센트 색상: ${accentColor} | 테마: ${themeName} (배경: ${bgColor})\n`);

  // slides.json 로드
  const slides = JSON.parse(fs.readFileSync(slidesPath, "utf-8"));
  console.log(`슬라이드 ${slides.length}장 로드 완료\n`);

  // 출력 디렉토리 생성
  fs.mkdirSync(outputDir, { recursive: true });

  // 기존 image-map.json 로드 (있으면)
  let imageMap = {};
  if (fs.existsSync(imageMapPath)) {
    imageMap = JSON.parse(fs.readFileSync(imageMapPath, "utf-8"));
  }

  // Gemini API 클라이언트
  const ai = new GoogleGenAI({ apiKey });

  let generated = 0;
  let skipped = 0;

  for (let i = 0; i < slides.length; i++) {
    const slideNum = i + 1;
    const slideLabel = String(slideNum).padStart(2, "0");

    // --only 필터
    if (onlySlides && !onlySlides.includes(slideNum)) {
      continue;
    }

    // image-map에 prompt가 있으면 커스텀 프롬프트 사용
    const mapEntry = imageMap[String(slideNum)];
    const customPrompt = mapEntry?.prompt;

    const subject = customPrompt || extractSubject(slides[i], i);
    if (!subject) {
      console.log(`[${slideLabel}] 건너뜀 (이미지 불필요 또는 이미 지정됨)`);
      skipped++;
      continue;
    }

    const prompt = customPrompt
      ? `${customPrompt}, ${PROMPT_TEMPLATE}`
      : buildPrompt(subject, PROMPT_TEMPLATE);
    console.log(`[${slideLabel}] 생성 중...`);
    console.log(`  소재: ${subject.slice(0, 60)}...`);

    const imageBuffer = await generateImage(ai, prompt);

    if (imageBuffer) {
      const filename = `slide_${slideLabel}.png`;
      const filePath = path.join(outputDir, filename);
      fs.writeFileSync(filePath, imageBuffer);

      // 배경색 보정 (테마 배경색으로 통일)
      console.log(`  배경색 보정 중 (→ ${bgColor})...`);
      await fixBackground(filePath, filePath, bgColor);

      // image-map 업데이트
      imageMap[String(slideNum)] = {
        image_url: `images/${filename}`,
        source: "nanobanana-pro",
      };

      console.log(`  저장: ${filePath} (${Math.round(imageBuffer.length / 1024)}KB)\n`);
      generated++;
    } else {
      console.log(`  실패: 이미지를 생성하지 못했습니다.\n`);
      imageMap[String(slideNum)] = { image_url: "", source: "failed" };
    }

    // API rate limit 대응: 요청 간 간격
    if (i < slides.length - 1) {
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  // image-map.json 저장
  fs.writeFileSync(imageMapPath, JSON.stringify(imageMap, null, 2), "utf-8");

  console.log("---");
  console.log(`완료: ${generated}장 생성, ${skipped}장 건너뜀`);
  console.log(`이미지 맵: ${imageMapPath}`);
}

main().catch((err) => {
  console.error("이미지 생성 실패:", err.message);
  process.exit(1);
});
