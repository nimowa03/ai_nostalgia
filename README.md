# AI 노스탤지어 — 인스타 카드뉴스 자동 생성 시스템

"그때의 유행 ↔ 지금의 AI 트렌드"를 비교하는 카드뉴스를 자동 생성하는 파이프라인.

## 필요 환경

- [Node.js](https://nodejs.org/) 18+
- [Claude Code](https://claude.ai/claude-code) CLI
- Gemini API 키 ([Google AI Studio](https://aistudio.google.com/))
- Serper API 키 ([serper.dev](https://serper.dev/))

## 설치

```bash
git clone https://github.com/nimowa03/ai_nostalgia.git
cd ai_nostalgia
npm install
```

### API 키 설정

프로젝트 루트에 `.env` 파일 생성:

```
GOOGLE_API_KEY=your_gemini_api_key
SERPER_API_KEY=your_serper_api_key
```

### Claude Code 스킬 설치

`/ep` 커맨드를 사용하려면 스킬 파일을 Claude Code 설정 디렉토리에 복사해야 합니다.

**Windows:**
```bash
xcopy /E /I .claude\skills\ep %USERPROFILE%\.claude\skills\ep
```

**Mac/Linux:**
```bash
cp -r .claude/skills/ep ~/.claude/skills/ep
```

스킬 구조:
```
~/.claude/skills/ep/
├── SKILL.md                    # 파이프라인 오케스트레이션
└── references/
    ├── copywriting.md          # 대본 가이드 (WHY 원칙, PSP 텐션)
    ├── golden-sample.md        # 골든 샘플 (EP10)
    ├── image-prompts.md        # 이미지 프롬프트 가이드
    ├── research.md             # 리서치 가이드
    └── caption.md              # 캡션 가이드
```

## 사용법

### 기본 (E2E 원커맨드)

```
/ep "클럽하우스 ↔ AI 음성 에이전트" --cover clubhouse.jpg
```

1. 커버 이미지를 `assets/covers/`에 넣는다
2. Claude Code에서 위 커맨드 실행
3. **확인 1** — 리서치 + 대본 + 이미지 프롬프트 통합 리뷰
4. **확인 2** — 생성된 이미지 확인
5. 자동: 렌더링 → 캡션 → 아카이브 → `EP/EP{N}/` 완성

### 부분 실행

| 명령 | 설명 |
|------|------|
| `/ep "주제" --cover 파일명` | 전체 파이프라인 |
| `/ep bypass` | 이미지 생성 + 렌더링 (재료 준비 완료 시) |
| `/ep copy` | 대본만 재작성 |
| `/ep images` | 이미지만 재생성 |
| `/ep images --only 3,5` | 특정 장 이미지만 재생성 |
| `/ep render` | 렌더링~아카이브만 |

## 디렉토리 구조

```
nostalgia/
├── assets/
│   ├── brand/             # 마스코트 이미지
│   └── covers/            # 커버 원본 이미지
├── scripts/               # 자동화 스크립트
├── templates/nostalgia/   # HTML 슬라이드 템플릿 14종
├── workspace/             # 작업 중간 산출물
├── images/                # 생성 이미지 (아카이브 후 자동 정리)
├── output/                # 렌더링 결과 (아카이브 후 자동 정리)
└── EP/                    # 에피소드별 최종 아카이브
```

## 커스터마이징

### 브랜드 설정 변경

`config.json`에서 악센트 색상, 계정명 등을 수정:

```json
{
  "brand": "AI 노스탤지어",
  "instagram": "ai_nostalgia",
  "templates": {
    "nostalgia": {
      "accent_color": "#7A9CC6"
    }
  }
}
```

### 슬라이드 템플릿 수정

`templates/nostalgia/` 디렉토리의 HTML 파일을 직접 수정. 14종 타입 지원:
cover, content, content-stat, content-quote, cta, content-image, content-steps, content-list, content-badge, content-split, content-highlight, content-grid, content-bigdata, content-fullimage
