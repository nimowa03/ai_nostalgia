# AI 노스탤지어 — 카드뉴스 자동 생성 시스템

> 이 문서는 프로젝트 고정 뼈대만 담는다. 워크플로우·톤앤매너·대본 가이드는 `/ep` 스킬 레퍼런스를 참고한다.

## 프로젝트 개요

Instagram 카드뉴스를 자동 생성하는 시스템. Claude Code가 오케스트레이터로서 리서치 → 리서치 검증 → 카피라이팅 → 카피 토론 → 렌더링 → 검토 파이프라인을 실행한다.

- **채널명**: AI 노스탤지어 (@ai_nostalgia)
- **콘셉트**: 코로나 전후(2019~2023) 유행했던 것들과 현재 AI 트렌드를 연결하는 트렌드 큐레이션
- **에피소드 구조**: "그때의 유행" ↔ "지금의 유행" 비교·연결
- **입력**: 주제 (과거 유행/서비스 ↔ 현재 AI 트렌드 페어)
- **출력**: `output/` 디렉토리에 PNG 이미지 파일들 (1080x1350px)

### 타깃 독자

- **핵심 타깃**: 2030 직장인, AI에 관심은 있지만 기술적 배경 없음
- **콘텐츠 난이도**: 전문 용어 최소화, "이런 게 있구나" 수준의 이해를 목표
- **공감 포인트**: 코로나 전후 앱/서비스/밈을 직접 경험한 세대

## 기본 설정

| 항목 | 값 |
|------|-----|
| 슬라이드 수 | 8~10장 (기본 8장) |
| 템플릿 | nostalgia |
| 악센트 색상 | #7A9CC6 |
| 테마 | dark (기본), light |
| 계정명 | ai_nostalgia |
| 이미지 크기 | 1080x1350px |
| 설정 파일 | `config.json` |

명시되지 않은 파라미터는 `config.json`의 기본값을 사용한다.

---

## 에피소드 시리즈 관리

- 같은 주제 페어 중복 금지
- 새 에피소드 기획 시 기존 에피소드와 주제가 겹치지 않는지 확인

---

## 스킬 레퍼런스 안내

워크플로우 실행과 대본 작성 가이드는 `/ep` 스킬에서 관리한다.

| 가이드 | 위치 |
|--------|------|
| 파이프라인 워크플로우 | `.claude/skills/ep/SKILL.md` |
| 대본 작성 (톤앤매너, PSP 텐션, 리텐션) | `.claude/skills/ep/references/copywriting.md` |
| 골든 샘플 (EP10) | `.claude/skills/ep/references/golden-sample.md` |
| 이미지 프롬프트 | `.claude/skills/ep/references/image-prompts.md` |
| 리서치 | `.claude/skills/ep/references/research.md` |
| 캡션/해시태그 | `.claude/skills/ep/references/caption.md` |

---

## slides.json 포맷

JSON 배열. 각 요소는 하나의 슬라이드.

```json
[
  {
    "type": "cover",
    "headline": "GPT-3 첨 나왔을 때,\n<span class='highlight'>기억나?</span>",
    "subtext": "EP.01 GPT-3 ↔ AI 코딩 에이전트"
  },
  {
    "type": "content",
    "headline": "2020년, AI가 글을\n쓰기 시작했다",
    "body": "GPT-3 API 대기 명단에\n개발자들이 몰리던 시절이 있었습니다."
  }
]
```

### 자동 주입 필드 (slides.json에 쓰지 않음)

렌더러가 자동 주입하는 메타 필드:

| 필드 | 값 |
|------|-----|
| `{{slide_number}}` | "01", "02", ... (2자리 패딩) |
| `{{total_slides}}` | 전체 슬라이드 수 |
| `{{accent_color}}` | CLI --accent 값 |
| `{{account_name}}` | CLI --account 값 |
| `{{theme_bg}}` | 테마 배경색 |
| `{{theme_card_bg}}` | 테마 카드 배경색 |
| `{{theme_text}}` | 테마 주 텍스트색 |
| `{{theme_text_secondary}}` | 테마 보조 텍스트색 |
| `{{theme_text_tertiary}}` | 테마 삼차 텍스트색 |
| `{{theme_text_meta}}` | 테마 메타 텍스트색 |

### 테마 시스템

`--theme` 옵션으로 다크/라이트 모드를 전환한다. 기본값은 `config.json`의 `defaults.theme` (dark).

```bash
# 다크 모드 (기본)
node scripts/render.js --theme dark

# 라이트 모드
node scripts/render.js --theme light
```

테마 색상 정의는 `config.json`의 `themes` 객체에서 관리한다. 새 테마 추가 시 `themes`에 키를 추가하면 된다.

### 텍스트 규칙

- `\n` → `<br>` 자동 변환
- `<span class='highlight'>텍스트</span>` → 악센트색 형광펜 효과
- 매칭 안 되는 placeholder → 빈 문자열로 제거

---

## 슬라이드 타입 레퍼런스 (14종)

### 1. cover
표지 슬라이드. 큰 제목이 왼쪽 아래에 배치.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 메인 제목 (반말 후킹) |
| subtext | O | 제목 위 작은 텍스트 (에피소드명 등) |

### 2. content
일반 내용 슬라이드.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 제목 |
| body | O | 본문 |

### 3. content-stat
숫자/통계 강조.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 통계 설명 제목 |
| emphasis | O | 강조 숫자 (120px+, 악센트색) |
| body | O | 부연 설명 |

### 4. content-quote
인용구 슬라이드.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 출처 (인물명 등) |
| body | O | 인용문 (이탤릭, 큰따옴표 장식) |

### 5. cta
행동 유도 (마지막 슬라이드). 댓글/소통 중심으로 작성.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | CTA 메시지 (질문형 권장) |
| image_url | O | 마스코트 이미지 (고정: "assets/brand/POLPOL.png") |
| cta_text | O | 버튼 텍스트 (악센트색 배경, 흰색 글자) |

### 6. content-image
이미지 + 텍스트. 상단 이미지, 하단 텍스트.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 제목 |
| body | O | 본문 |
| image_url | O | 이미지 URL 또는 로컬 경로 |

### 7. content-steps
3단계 프로세스. 번호 카드형.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 제목 |
| step1 | O | 1단계 |
| step2 | O | 2단계 |
| step3 | O | 3단계 |

### 8. content-list
항목 나열 (최대 5개). 악센트색 불릿.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 제목 |
| item1 | O | 항목 1 |
| item2 | - | 항목 2 |
| item3 | - | 항목 3 |
| item4 | - | 항목 4 |
| item5 | - | 항목 5 |

### 9. content-badge
카테고리 태그 + 대형 헤드라인. pill badge 표시.

| 필드 | 필수 | 설명 |
|------|------|------|
| badge_text | O | pill 배지 텍스트 |
| headline | O | 대형 제목 |
| body | O | 본문 |
| subtext | - | 출처 등 부가 텍스트 |

### 10. content-split
좌우 비교. 왼쪽(과거)은 회색 border, 오른쪽(현재)은 악센트색 border로 시각 구분.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 비교 제목 |
| left_title | O | 왼쪽 카드 제목 |
| left_body | O | 왼쪽 카드 본문 |
| right_title | O | 오른쪽 카드 제목 |
| right_body | O | 오른쪽 카드 본문 |
| subtext | - | 하단 부가 텍스트 |

### 11. content-highlight
핵심 메시지 강조.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 소제목 |
| emphasis | O | 강조 메시지 (대형) |
| body | O | 부연 설명 |
| subtext | - | 부가 텍스트 |

### 12. content-grid
2x2 그리드. 4개 화이트 카드.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 그리드 제목 |
| grid1_icon ~ grid4_icon | O | 각 카드 아이콘 (이모지 등) |
| grid1_title ~ grid4_title | O | 각 카드 제목 |
| grid1_desc ~ grid4_desc | O | 각 카드 설명 |

### 13. content-bigdata
거대 숫자 강조. 150px+ 악센트색.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 숫자 설명 제목 |
| bigdata_number | O | 거대 숫자 |
| bigdata_unit | O | 단위 (%, 억, 배 등) |
| body | O | 부연 설명 |
| subtext | - | 출처 등 |

### 14. content-fullimage
풀 배경 이미지 + 텍스트 오버레이. 그라데이션 오버레이 적용.

| 필드 | 필수 | 설명 |
|------|------|------|
| headline | O | 메인 제목 (흰색) |
| badge_text | O | 상단 pill 배지 |
| body | O | 본문 (흰색) |
| image_url | O | 배경 이미지 URL |
| badge2_text | - | 하단 보조 배지 |
| body2 | - | 보조 본문 |

---

## 디렉토리 구조

```
nostalgia/
├── CLAUDE.md              # 프로젝트 뼈대 (이 문서)
├── config.json            # 브랜드 설정
├── package.json           # puppeteer, sharp, @google/genai
├── .env                   # API 키 (GOOGLE_API_KEY, SERPER_API_KEY)
├── assets/
│   ├── brand/             # 마스코트 이미지 (POLPOLP.png 등)
│   └── covers/            # 커버 원본 이미지 (에피소드별)
├── scripts/
│   ├── render.js          # HTML→PNG 렌더러
│   ├── generate-images.js # 나노바나나 이미지 생성 + 배경색 보정
│   ├── fix-bg.js          # 배경색 #1A1A1A 보정 (모듈)
│   ├── archive.js         # EP 아카이브 + 작업 디렉토리 자동 정리
│   └── serper-search.js   # Serper API 검색
├── templates/nostalgia/   # HTML 템플릿 14종
├── workspace/             # 작업 중간 산출물 (에피소드마다 덮어쓰기)
│   ├── research.md
│   ├── slides.json
│   ├── image-map.json
│   └── caption.txt
├── images/                # 작업용 생성 이미지 (아카이브 후 자동 정리)
├── output/                # 작업용 렌더링 결과 (아카이브 후 자동 정리)
└── EP/                    # 에피소드별 최종 아카이브
    ├── EP6/ ~ EP12/
    │   ├── slide_01~08.png
    │   ├── caption.txt
    │   └── Asset/
    └── ...
```

### 커버 이미지 규칙

커버 원본 이미지는 `assets/covers/`에 넣는다. `/ep "주제" --cover 파일명`으로 지정하면 자동으로 `assets/covers/`에서 탐색한다.
