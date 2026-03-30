/**
 * Serper API 검색 스크립트
 *
 * 사용법:
 *   node scripts/serper-search.js --query "검색어" [옵션]
 *
 * 옵션:
 *   --query    검색어 (필수)
 *   --type     search | news | images (기본: search)
 *   --num      결과 수 (기본: 10)
 *   --gl       국가 코드 (기본: kr)
 *   --hl       언어 (기본: ko)
 *   --tbs      기간 필터 (예: qdr:y = 최근 1년, qdr:m = 최근 1개월, qdr:w = 최근 1주)
 *   --output   결과 저장 경로 (미지정 시 stdout)
 *   --raw      원본 JSON 출력 (기본: 요약 출력)
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");

// .env 로드
function loadEnv() {
  const envPath = path.join(ROOT, ".env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    for (const line of content.split("\n")) {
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

// Serper API 호출
async function serperSearch(query, options = {}) {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) {
    throw new Error("SERPER_API_KEY가 설정되지 않았습니다. .env 파일을 확인하세요.");
  }

  const type = options.type || "search";
  const endpoint = `https://google.serper.dev/${type}`;

  const body = {
    q: query,
    num: parseInt(options.num || "10", 10),
    gl: options.gl || "kr",
    hl: options.hl || "ko",
  };

  // 기간 필터 (뉴스/검색용)
  if (options.tbs) {
    body.tbs = options.tbs;
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Serper API 오류 (${response.status}): ${errorText}`);
  }

  return response.json();
}

// 검색 결과 요약 포맷
function formatSearchResults(data, type) {
  const lines = [];

  if (type === "news") {
    const news = data.news || [];
    lines.push(`## 뉴스 검색 결과 (${news.length}건)\n`);
    for (const item of news) {
      lines.push(`### ${item.title}`);
      lines.push(`- 출처: ${item.source || "알 수 없음"}`);
      lines.push(`- 날짜: ${item.date || "알 수 없음"}`);
      lines.push(`- 링크: ${item.link}`);
      if (item.snippet) lines.push(`- 요약: ${item.snippet}`);
      lines.push("");
    }
  } else if (type === "images") {
    const images = data.images || [];
    lines.push(`## 이미지 검색 결과 (${images.length}건)\n`);
    for (const item of images) {
      lines.push(`### ${item.title || "이미지"}`);
      lines.push(`- 이미지: ${item.imageUrl}`);
      lines.push(`- 출처: ${item.link}`);
      if (item.imageWidth && item.imageHeight) {
        lines.push(`- 크기: ${item.imageWidth}x${item.imageHeight}`);
      }
      lines.push("");
    }
  } else {
    // 일반 검색
    if (data.knowledgeGraph) {
      const kg = data.knowledgeGraph;
      lines.push(`## 지식 패널\n`);
      lines.push(`- **${kg.title}** (${kg.type || ""})`);
      if (kg.description) lines.push(`- ${kg.description}`);
      lines.push("");
    }

    if (data.answerBox) {
      const ab = data.answerBox;
      lines.push(`## 답변 박스\n`);
      if (ab.title) lines.push(`- **${ab.title}**`);
      if (ab.answer) lines.push(`- ${ab.answer}`);
      if (ab.snippet) lines.push(`- ${ab.snippet}`);
      lines.push("");
    }

    const organic = data.organic || [];
    lines.push(`## 검색 결과 (${organic.length}건)\n`);
    for (const item of organic) {
      lines.push(`### ${item.title}`);
      lines.push(`- 링크: ${item.link}`);
      if (item.snippet) lines.push(`- 요약: ${item.snippet}`);
      if (item.date) lines.push(`- 날짜: ${item.date}`);
      lines.push("");
    }

    if (data.peopleAlsoAsk && data.peopleAlsoAsk.length > 0) {
      lines.push(`## 관련 질문\n`);
      for (const q of data.peopleAlsoAsk) {
        lines.push(`- ${q.question}`);
        if (q.snippet) lines.push(`  → ${q.snippet}`);
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}

async function main() {
  loadEnv();
  const args = parseArgs(process.argv);

  if (!args.query) {
    console.error("사용법: node scripts/serper-search.js --query \"검색어\" [--type search|news|images] [--num 10] [--tbs qdr:y]");
    process.exit(1);
  }

  const type = args.type || "search";
  console.error(`검색 중: "${args.query}" (${type})\n`);

  const data = await serperSearch(args.query, {
    type,
    num: args.num,
    gl: args.gl,
    hl: args.hl,
    tbs: args.tbs,
  });

  let output;
  if (args.raw) {
    output = JSON.stringify(data, null, 2);
  } else {
    output = formatSearchResults(data, type);
  }

  if (args.output) {
    const outPath = path.resolve(args.output);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, output, "utf-8");
    console.error(`결과 저장: ${outPath}`);
  } else {
    console.log(output);
  }
}

// 모듈 내보내기 (다른 스크립트에서 require 가능)
module.exports = { serperSearch, formatSearchResults };

if (require.main === module) {
  main().catch((err) => {
    console.error("검색 실패:", err.message);
    process.exit(1);
  });
}
