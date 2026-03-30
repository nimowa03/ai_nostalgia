const fs = require("fs");
const path = require("path");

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

// slides.json 1장 subtext에서 EP 번호 추출
function extractEpNumber(slides) {
  const cover = slides[0];
  const subtext = cover.subtext || "";
  const match = subtext.match(/EP\.?(\d+)/i);
  if (!match) {
    throw new Error(`EP 번호를 찾을 수 없습니다. subtext: "${subtext}"`);
  }
  return parseInt(match[1], 10);
}

// 파일 복사 헬퍼
function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function main() {
  const args = parseArgs(process.argv);
  const slidesPath = path.resolve(
    args.slides || path.join(ROOT, "workspace", "slides.json")
  );
  const outputDir = path.resolve(args.output || path.join(ROOT, "output"));
  const imagesDir = path.resolve(args.images || path.join(ROOT, "images"));
  const captionSource = args.caption
    ? path.resolve(args.caption)
    : path.join(ROOT, "workspace", "caption.txt");

  // slides.json 로드
  const slides = JSON.parse(fs.readFileSync(slidesPath, "utf-8"));

  // EP 번호 추출
  const epNum = args.ep ? parseInt(args.ep, 10) : extractEpNumber(slides);
  const epFolder = path.join(ROOT, "EP", `EP${epNum}`);
  const assetFolder = path.join(epFolder, "Asset");

  console.log(`EP${epNum} 아카이브 시작\n`);

  // EP 폴더 생성
  fs.mkdirSync(epFolder, { recursive: true });
  fs.mkdirSync(assetFolder, { recursive: true });

  // 1. output/ → EP/EP{N}/ (완성된 카드뉴스)
  const outputFiles = fs.readdirSync(outputDir).filter((f) => f.endsWith(".png"));
  let copied = 0;
  for (const file of outputFiles) {
    copyFile(path.join(outputDir, file), path.join(epFolder, file));
    console.log(`  카드뉴스: ${file}`);
    copied++;
  }

  // 2. images/ → EP/EP{N}/Asset/ (에셋 이미지)
  if (fs.existsSync(imagesDir)) {
    const imageFiles = fs.readdirSync(imagesDir).filter((f) =>
      /\.(png|jpg|jpeg|webp)$/i.test(f)
    );
    for (const file of imageFiles) {
      copyFile(path.join(imagesDir, file), path.join(assetFolder, file));
      console.log(`  에셋:    ${file}`);
      copied++;
    }
  }

  // 3. 캡션 복사 (workspace/caption.txt → EP/EP{N}/caption.txt)
  if (fs.existsSync(captionSource)) {
    const captionDest = path.join(epFolder, "caption.txt");
    fs.copyFileSync(captionSource, captionDest);
    console.log(`  캡션:    caption.txt`);
  } else {
    console.log(`  캡션:    없음 (${captionSource} 파일이 없습니다)`);
  }

  // 아카이브 후 작업 디렉토리 정리
  if (!args['no-clean']) {
    for (const dir of [outputDir, imagesDir]) {
      if (fs.existsSync(dir)) {
        const files = fs.readdirSync(dir).filter(f => /\.(png|jpg|jpeg|webp|avif)$/i.test(f));
        for (const file of files) {
          fs.unlinkSync(path.join(dir, file));
        }
        if (files.length > 0) console.log(`  정리: ${path.basename(dir)}/ (${files.length}개 이미지 삭제)`);
      }
    }
  }

  console.log(`\n완료: EP${epNum} → ${epFolder}`);
  console.log(`  카드뉴스 ${outputFiles.length}장 + 에셋 ${copied - outputFiles.length}개 저장`);
}

main();
