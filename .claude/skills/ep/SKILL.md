---
name: ep
description: "AI 노스탤지어 카드뉴스 에피소드 생성 파이프라인. '/ep 주제', '에피소드 만들어', '카드뉴스', '새 에피소드', 'EP 만들어' 등의 요청에 반드시 사용. 부분 실행: '/ep bypass'(Phase 2+3), '/ep render'(렌더링~아카이브만), '/ep archive'(아카이브만), '/ep research 주제'(리서치만), '/ep copy'(대본만), '/ep images'(이미지 프리뷰+생성+확인). 결과물이 마음에 안 들면 해당 모듈만 재실행 가능."
---

# AI 노스탤지어 에피소드 파이프라인

## 핵심 철학

**"재료 먼저, 실행은 한 번에"**

사람이 다듬어야 할 재료(대본, 이미지, 레이아웃)를 앞에서 전부 준비하고, 승인 후 렌더링~아카이브는 자동 실행한다. 결과물이 마음에 안 들면 앞단 재료만 수정하고 bypass로 다시 돌리면 된다.

```
/ep "클럽하우스 ↔ AI 음성 에이전트" --cover clubhouse.jpg

Phase 1: 재료 준비 (자동) ─────────────────────
 ① 주제 파싱 + 중복 체크
 ② 리서치 (Serper 팩트체크)  → research.md
 ③ 대본 + 내부 검수          → slides.json
 ④ 이미지 프롬프트 + 한글 프리뷰 → image-map.json
 ⑤ 커버 이미지 해석 (--cover or assets/covers/)

 ✅ 확인 1: 리서치 + 대본 + 이미지 프롬프트 통합 리뷰

Phase 2: 이미지 생성 ──────────────────────────
 ⑥ 커버 그라데이션 (자동)
 ⑦ 나노바나나 이미지 생성 (자동)

 ✅ 확인 2: 생성된 이미지 확인

Phase 3: 렌더링~아카이브 (자동) ────────────────
 ⑧ 렌더링 (HTML → PNG)
 ⑨ 품질 검토
 ⑩ 캡션 생성
 ⑪ 아카이브 + 작업 디렉토리 자동 정리 → EP/EP{N}/
```

## 호출 방법

| 명령 | 설명 |
|------|------|
| `/ep "주제" --cover 파일명` | 전체 파이프라인 (커버 이미지 인라인 지정) |
| `/ep "주제" --theme light` | 전체 파이프라인 (라이트 모드) |
| `/ep "주제"` | 전체 파이프라인 (커버는 assets/covers/에서 선택, 테마는 config 기본값) |
| `/ep bypass` | Phase 2+3 (workspace 재료 준비된 상태) |
| `/ep research 주제` | 리서치 모듈만 |
| `/ep copy` | 대본 모듈만 (research.md 필요) |
| `/ep images` | 이미지 생성만 (slides.json 필요) |
| `/ep render` | 렌더링~아카이브만 |
| `/ep archive` | 아카이브만 |

### `--cover` 파라미터

커버 이미지 해석 순서:
1. `--cover filename` → `assets/covers/{filename}` 에서 탐색
2. 파일 없으면 → 프로젝트 루트에서 탐색
3. `--cover` 미지정 → `assets/covers/` 목록 보여주고 선택 요청

## 모듈별 레퍼런스

각 모듈의 상세 가이드는 `references/` 디렉토리에 있다. 해당 단계 실행 전에 반드시 읽는다.

| 모듈 | 파일 | 읽는 시점 |
|------|------|----------|
| 골든 샘플 | `references/golden-sample.md` | 대본 작성 전 **필수** |
| 리서치 | `references/research.md` | 리서치 실행 전 |
| 대본 작성 | `references/copywriting.md` | 대본 작성 전 **필수** |
| 이미지 | `references/image-prompts.md` | 이미지 프롬프트 생성 전 |
| 캡션 | `references/caption.md` | 캡션 생성 전 |

---

## Phase 1: 재료 준비 (자동 → 통합 리뷰)

①~⑤를 자동으로 실행한 뒤, 결과를 **한 번에** 사용자에게 보여준다.

### ① 주제 파싱 + 중복 체크

1. 주제에서 "그때" ↔ "지금" 페어 추출
2. `EP/` 폴더의 기존 에피소드 주제와 중복 체크 (메모리 `project_status.md` 참고)
3. 다음 EP 번호 = 기존 최대 번호 + 1

### ② 리서치

**실행**: Task 에이전트 (opus)
**레퍼런스**: `references/research.md` 읽고 실행

Serper API로 "그때"와 "지금" 양쪽 팩트를 검색·교차 검증한다.
산출물: `workspace/research.md`

### ③ 대본 작성 + 내부 검수

**실행**: Task 에이전트 (opus)
**레퍼런스**: `references/golden-sample.md` + `references/copywriting.md` 를 **반드시 읽고** 실행

1. research.md를 바탕으로 slides.json 작성
2. 내부 검수 (후킹 7점 이상 + 주요 지적 0건 + 🔴 채널 정체성 WHY 체크) — 미통과 시 자동 수정 (최대 2회)
3. 산출물: `workspace/slides.json`

**CTA 고정 (항상 마지막 장)** — 매 에피소드 동일:
```json
{
  "type": "cta",
  "headline": "익숙한 과거로 시작해\nAI의 오늘을 전합니다",
  "image_url": "assets/brand/POLPOL.png",
  "cta_text": "팔로우하기"
}
```

### ④ 이미지 프롬프트 + 한글 프리뷰 생성

**레퍼런스**: `references/image-prompts.md` 읽고 프롬프트 생성
산출물: `workspace/image-map.json` (각 슬라이드별 prompt 포함)

### ⑤ 커버 이미지 해석

**커버(1장)은 반드시 사용자 제공 이미지를 사용한다** (나노바나나 금지).

- `--cover filename` → `assets/covers/{filename}` 에서 탐색 → 없으면 프로젝트 루트
- `--cover` 미지정 → `assets/covers/` 목록 보여주고 선택 요청

커버 파일이 확정되면 slides.json 1장에 `image_url` 세팅 (그라데이션은 Phase 2에서 적용).

### ✅ 확인 1: 재료 통합 리뷰

①~⑤ 완료 후 **한 번에** 사용자에게 보여준다:

```
## EP{N} 재료 리뷰

### 리서치 요약
📰 그때: [포인트 1~3] (출처 포함)
📡 지금: [포인트 1~3] (출처 포함)
🔗 연결: [공통 본질]

### 대본 (8~10장, 슬라이드 수 결정 사유 포함)
### 1장 (cover)
- headline: [내용]
- subtext: EP.{N} [주제]
- 커버: [파일명]

### 2장 — [타입]
- headline: [내용]
- body: [내용]
- **이 장의 내용**: [한 줄 요약]
- **왜 이 그림?**: [소재 선택 이유]
- **생성될 이미지**: [한글 묘사]
- **영문 프롬프트**: `[전체 프롬프트]`

...(마지막 장까지)...

**어떻게 할까요?**
1. 전체 승인 → 이미지 생성 + 렌더링 + 아카이브 자동 실행
2. 수정 필요 → 장 번호 + 수정 내용
```

수정 요청 시 → 해당 부분만 수정 → 다시 보여주기.
"전체 승인" → Phase 2 시작.

---

## Phase 2: 이미지 처리

확인 1 승인 후 자동 실행.

### ⑥ 커버 그라데이션 (항상 실행)
커버 이미지가 지정된 경우 sharp로 테마 배경색 그라데이션 → `images/{파일명}_gradient.png`
- 다크 모드: #1A1A1A 그라데이션
- 라이트 모드: #F5F5F5 그라데이션
slides.json 1장 image_url 업데이트.

**⚠️ 이 단계는 `--no-images` 와 무관하게 항상 실행한다.** 커버 그라데이션은 AI 이미지 생성이 아니라 sharp 후처리이므로 건너뛰면 안 된다.

### ⑦ 나노바나나 이미지 생성 (`--no-images` 시 건너뜀)
```bash
node scripts/generate-images.js --slides workspace/slides.json --output images/ --image-map workspace/image-map.json --theme {theme}
# {theme}: 사용자가 지정한 테마. 프롬프트 배경색과 배경 보정에 반영됨.
```

### ✅ 확인 2: 생성된 이미지 확인

`images/` 디렉토리의 생성된 이미지를 Read 도구로 사용자에게 보여준다:

```
## 🖼️ 생성된 이미지 확인

### 1장 (커버)
[images/{cover}_gradient.png 표시]

### 2장 — [headline 요약]
[images/slide_02.png 표시]

...(생성된 슬라이드 전체)...

**어떻게 할까요?**
1. 전체 OK → 렌더링~아카이브 자동 실행
2. 재생성 → 장 번호 (프롬프트 수정 가능)
```

재생성 시: image-map.json 업데이트 → `--only N` 으로 해당 장만 재생성 → 다시 확인.
"전체 OK" → Phase 3로.

---

## Phase 3: 렌더링 ~ 아카이브 (자동 실행)

중단 없이 순서대로 실행한다.

### ⑧ 렌더링
```bash
node scripts/render.js --slides workspace/slides.json --style nostalgia --output output/ --accent "#7A9CC6" --account "ai_nostalgia" --theme {theme}
# {theme}: 사용자가 지정한 테마 (dark 또는 light). 미지정 시 config.json defaults.theme 사용.
```

### ⑨ 품질 검토 (자동)

**줄바꿈**: render.js 문장 인식 시스템이 렌더링 시 자동 처리 (3단계: 따옴표 보호 → 문장 성격 분석 → fitRatio < 0.7, 멀티패스 3회).

**가독성 검수**: 렌더링 후 `node scripts/audit-readability.js` 실행.
- 본문 줄 수, 마지막 줄 너비, 문장 길이, 오버플로, 텍스트 면적 비율 자동 측정
- Error → slides.json 수정 + 재렌더링 (최대 1회)
- Warning → 로그 확인 후 판단
- output/ PNG도 읽어 시각적 흐름 검토

### ⑩ 캡션 생성

**레퍼런스**: `references/caption.md` + `references/golden-sample.md` 읽고 실행

slides.json + research.md → `workspace/caption.txt`

### ⑪ 아카이브 + 작업 디렉토리 정리
```bash
node scripts/archive.js --slides workspace/slides.json --output output/ --images images/ --caption workspace/caption.txt
```
아카이브 완료 후 `images/`와 `output/`의 이미지 파일을 자동 삭제한다 (archive.js 내장).

### 완료 보고
```
✅ EP{N} 완료

📁 EP/EP{N}/
  - 카드뉴스 {N}장
  - 캡션: caption.txt
  - 에셋: Asset/

📋 캡션 미리보기:
[caption.txt 내용]
```

메모리 `project_status.md` 업데이트.

---

## 유지보수 구조

결과물이 마음에 안 들 때:

| 문제 | 수정 대상 | 명령 |
|------|----------|------|
| 대본/텍스트 | slides.json | `/ep copy` 또는 직접 수정 |
| 이미지 프롬프트 | image-map.json의 prompt | `/ep images` |
| 특정 이미지만 재생성 | image-map.json | `/ep images --only 3,5` |
| 레이아웃/타입 | slides.json의 type | 직접 수정 후 `/ep render` |
| 전체 주제 방향 | research.md | `/ep research 주제` |
| 캡션만 | caption.txt | 직접 수정 |

수정 후 `/ep bypass`로 Phase 2+3 재실행하면 된다.

---

## 참고: 슬라이드 타입 (14종)

| 타입 | 용도 | 필수 필드 |
|------|------|----------|
| cover | 표지 | headline, subtext |
| content | 일반 내용 | headline, body |
| content-stat | 숫자 강조 | headline, emphasis, body |
| content-quote | 인용구 | headline, body |
| cta | 행동 유도 | headline, image_url, cta_text |
| content-image | 이미지+텍스트 | headline, body, image_url |
| content-steps | 3단계 프로세스 | headline, step1~3 |
| content-list | 항목 나열 | headline, item1~5 |
| content-badge | 배지+헤드라인 | badge_text, headline, body |
| content-split | 좌우 비교 | headline, left/right_title/body |
| content-highlight | 핵심 강조 | headline, emphasis, body |
| content-grid | 2x2 그리드 | headline, grid1~4_icon/title/desc |
| content-bigdata | 거대 숫자 | headline, bigdata_number/unit, body |
| content-fullimage | 풀 배경 이미지 | headline, badge_text, body, image_url |
