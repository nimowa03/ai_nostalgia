# AI 노스탤지어 — 인스타 카드뉴스 자동 생성 시스템

"그때의 유행 ↔ 지금의 AI 트렌드"를 비교하는 카드뉴스를 자동 생성하는 파이프라인.

## 필요 환경

- [Node.js](https://nodejs.org/) 18+
- [Claude Code](https://claude.ai/claude-code) CLI
- Gemini API 키 ([Google AI Studio](https://aistudio.google.com/))
- Serper API 키 ([serper.dev](https://serper.dev/))

## 최초 설치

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

### 스킬 링크 설정

`/ep` 커맨드가 작동하려면 프로젝트 내 `.claude/skills/ep/`를 Claude Code가 읽는 `~/.claude/skills/ep/`로 연결해야 합니다. **링크 방식을 사용하면 `git pull` 시 스킬도 자동 업데이트됩니다.**

**Windows (Junction — 관리자 권한 불필요):**
```cmd
:: 기존 스킬 폴더가 있으면 먼저 삭제
rmdir /S /Q %USERPROFILE%\.claude\skills\ep 2>nul
mklink /J %USERPROFILE%\.claude\skills\ep %CD%\.claude\skills\ep
```

**Mac/Linux (심볼릭 링크):**
```bash
rm -rf ~/.claude/skills/ep
ln -s "$(pwd)/.claude/skills/ep" ~/.claude/skills/ep
```

> 링크가 안 되는 환경이면 복사로 대체 (단, pull 후 매번 다시 복사 필요):
> ```bash
> cp -r .claude/skills/ep ~/.claude/skills/ep
> ```

## 업데이트 받기 (협업자)

```bash
git pull origin master
```

- 스크립트, 템플릿, config → 자동 업데이트
- 스킬 (SKILL.md, copywriting.md 등) → **링크 설정 했으면 자동 업데이트**, 복사 방식이면 다시 복사
- `.env` → 각자 로컬에만 존재 (git에 포함 안 됨)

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

## 작업 흐름 (메인테이너 → 협업자)

```
메인테이너 (nimowa03)          협업자
─────────────────────         ──────────────
스킬/스크립트 수정
  ↓
git push origin master   →   git pull origin master
                              ↓
                         스킬 자동 반영 (링크 설정 시)
                         스크립트/템플릿 자동 반영
                              ↓
                         /ep "주제" --cover 파일명
                              ↓
                         카드뉴스 생성
```

## 디렉토리 구조

```
nostalgia/
├── .claude/skills/ep/     # 스킬 파일 (git 추적, ~/.claude/에 링크)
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
