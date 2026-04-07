const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..");

// 기본 배경색: #1A1A1A = RGB(26, 26, 26)
const DEFAULT_TARGET = { r: 26, g: 26, b: 26 };

// 어두운 픽셀 판별 임계값
const DARK_THRESHOLD = 45;
// 밝은 픽셀 판별 임계값 (라이트 모드, 220 이상만 배경으로 판단하여 일러스트 보호)
const LIGHT_THRESHOLD = 220;

function parseHexColor(hex) {
  hex = hex.replace("#", "");
  return {
    r: parseInt(hex.substring(0, 2), 16),
    g: parseInt(hex.substring(2, 4), 16),
    b: parseInt(hex.substring(4, 6), 16),
  };
}

function isLightColor(rgb) {
  return rgb.r > 220 && rgb.g > 220 && rgb.b > 220;
}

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

async function fixBackground(inputPath, outputPath, targetHex) {
  const target = targetHex ? parseHexColor(targetHex) : DEFAULT_TARGET;
  const light = isLightColor(target);

  const image = sharp(inputPath);
  const { width, height, channels } = await image.metadata();

  // raw 픽셀 데이터 추출
  const { data, info } = await image
    .raw()
    .toBuffer({ resolveWithObject: true });

  const ch = info.channels;
  let replaced = 0;

  for (let i = 0; i < data.length; i += ch) {
    const r = data[i], g = data[i + 1], b = data[i + 2];

    if (light) {
      // 라이트 모드: 밝은 픽셀을 타겟색으로 교체
      if (r >= LIGHT_THRESHOLD && g >= LIGHT_THRESHOLD && b >= LIGHT_THRESHOLD) {
        data[i] = target.r;
        data[i + 1] = target.g;
        data[i + 2] = target.b;
        replaced++;
      }
    } else {
      // 다크 모드: 어두운 픽셀을 타겟색으로 교체
      if (r <= DARK_THRESHOLD && g <= DARK_THRESHOLD && b <= DARK_THRESHOLD) {
        data[i] = target.r;
        data[i + 1] = target.g;
        data[i + 2] = target.b;
        replaced++;
      }
    }
  }

  await sharp(data, {
    raw: { width: info.width, height: info.height, channels: ch },
  })
    .png()
    .toFile(outputPath);

  const total = info.width * info.height;
  const pct = ((replaced / total) * 100).toFixed(1);
  console.log(`  배경 교체: ${replaced.toLocaleString()}px (${pct}%)`);
}

async function main() {
  const args = parseArgs(process.argv);
  const inputDir = path.resolve(args.input || path.join(ROOT, "images"));
  const outputDir = path.resolve(args.output || inputDir); // 기본: 덮어쓰기

  const files = fs.readdirSync(inputDir).filter((f) => f.endsWith(".png"));

  if (files.length === 0) {
    console.log("처리할 이미지가 없습니다.");
    return;
  }

  const bgColor = args.bg || "#1A1A1A";
  console.log(`${files.length}개 이미지 배경색 보정 (→ ${bgColor})\n`);

  for (const file of files) {
    const inputPath = path.join(inputDir, file);
    const outputPath = path.join(outputDir, file);
    console.log(`[${file}]`);
    await fixBackground(inputPath, outputPath, bgColor);
  }

  console.log("\n완료!");
}

module.exports = { fixBackground };

if (require.main === module) {
  main().catch((err) => {
    console.error("배경 보정 실패:", err.message);
    process.exit(1);
  });
}
