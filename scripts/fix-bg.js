const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..");

// 슬라이드 배경색: #1A1A1A = RGB(26, 26, 26)
const TARGET_R = 26, TARGET_G = 26, TARGET_B = 26;

// 이 범위 안의 어두운 픽셀을 배경색으로 교체
const THRESHOLD = 45;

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

async function fixBackground(inputPath, outputPath) {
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

    // 어두운 픽셀 판별: RGB 각각이 threshold 이하
    if (r <= THRESHOLD && g <= THRESHOLD && b <= THRESHOLD) {
      data[i] = TARGET_R;
      data[i + 1] = TARGET_G;
      data[i + 2] = TARGET_B;
      // 알파 채널은 유지
      replaced++;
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

  console.log(`${files.length}개 이미지 배경색 보정 (→ #1A1A1A)\n`);

  for (const file of files) {
    const inputPath = path.join(inputDir, file);
    const outputPath = path.join(outputDir, file);
    console.log(`[${file}]`);
    await fixBackground(inputPath, outputPath);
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
