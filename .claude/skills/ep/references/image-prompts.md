# 이미지 생성 모듈

나노바나나(Gemini API)용 이미지 프롬프트 생성 가이드.

## 표준 프롬프트 템플릿

**테마에 따라 배경색이 달라진다.** `--theme` 옵션 또는 사용자 지정에 따라 아래 중 하나를 사용한다.

**다크 모드 (기본)**:
```
[주요 소재], minimalist vector illustration, clean lines, flat design with subtle gradients, soft shadows, professional tech style, muted purple and blue tones matching #7A9CC6, on #1A1A1A dark charcoal background, centered composition, single focal object, large negative space on top and bottom for text overlay, high legibility, simple composition, no text
```

**라이트 모드**:
```
[주요 소재], minimalist vector illustration, clean lines, flat design with subtle gradients, soft shadows, professional tech style, muted purple and blue tones matching #7A9CC6, on #F5F5F5 light gray background, centered composition, single focal object, large negative space on top and bottom for text overlay, high legibility, simple composition, no text
```

## [주요 소재] 작성 규칙

### 원칙
- **영문**으로 작성
- **단일 오브젝트** 중심 (복잡한 장면 금지)
- 슬라이드의 핵심 메시지를 **시각적 메타포**로 변환
- 추상적 개념 → 구체적 오브젝트

### 역할별 소재 선택 패턴

장 번호가 아닌 **역할** 기준. 8~10장 모두 동일하게 적용.

#### 필수 역할

| 역할 | 소재 방향 | 예시 (EP10) |
|------|----------|------------|
| 과거 배경 | 과거 상징물 | a rocket launching (도전 선언) |
| 과거 규모 | 규모/수치 상징 | a balance scale with gold coins (투자 규모) |
| 전환점 | 전환점 상징 | a locked semiconductor chip (규제) |
| 현재 상황 | 대비/변화 | a glowing lightbulb breaking through darkness (반전) |
| 현재 증거 | 성과 상징 | a brain with neural network patterns (AI 성과) |
| 교훈 | 교훈/인사이트 | a growing tree with tech roots (성장/혁신) |

#### 선택 역할 (9~10장)

| 역할 | 소재 방향 | 예시 |
|------|----------|------|
| 과거 심화 (10장) | 추가 맥락/증거 상징 | a magnifying glass over documents (심층 분석) |
| 브릿지 (9장) | 예상 vs 현실 대비 | a cracked crystal ball (빗나간 예측) |
| 현재 심화 (10장) | 확장/응용 상징 | a network of connected nodes (확산) |

### 소재 선택 체크리스트
- [ ] 전체 장에서 소재가 다양한가? (같은 오브젝트 반복 금지)
- [ ] 각 소재가 해당 슬라이드의 메시지와 연결되는가?
- [ ] 소재가 너무 추상적이지 않은가? (단일 오브젝트로 표현 가능한가?)

### 좋은 소재 vs 나쁜 소재

```
좋은 예:
- "a glowing smartphone with AI sparkles" (구체적, 단일 오브젝트)
- "a rising graph with data points" (명확한 의미)
- "a locked padlock on a chip" (메타포가 직관적)

나쁜 예:
- "Chinese technology landscape" (너무 추상적)
- "a person using a computer with AI" (복잡한 장면)
- "competition between countries" (시각화 불가)
```

## 한글 프리뷰 작성 가이드

나노바나나 이미지 생성 **전에** 사용자에게 각 슬라이드별 프롬프트를 한글로 설명한다. 사용자가 "어떤 그림이 나올지" 미리 파악하고 수정할 수 있게 하는 것이 목적.

### 프리뷰 포맷 (슬라이드당)

```
### N장 — [슬라이드 headline 요약]
- **이 장의 내용**: [slides.json headline+body를 한 줄로 요약]
- **왜 이 그림?**: [메시지→소재 변환 이유. "~를 직관적으로 보여주기 위해 ~메타포 사용"]
- **생성될 이미지**: [한글 구체 묘사 — 색감, 구도, 분위기 포함]
- **영문 프롬프트**: `[실제 전달할 전체 프롬프트]`
```

### 한글 묘사 작성 원칙

1. **"생성될 이미지"** 는 결과물을 구체적으로 그려준다:
   - **다크 모드 패턴**: "어두운 차콜(#1A1A1A) 배경 위에 보라-파랑(#7A9CC6) 톤의 [오브젝트]가 중앙에 배치된 미니멀 벡터 일러스트"
   - **라이트 모드 패턴**: "밝은 회색(#F5F5F5) 배경 위에 보라-파랑(#7A9CC6) 톤의 [오브젝트]가 중앙에 배치된 미니멀 벡터 일러스트"
   - 오브젝트의 형태, 동세, 분위기를 추가 묘사
   - 예(다크): "어두운 차콜 배경 위에 보라빛 톤의 로켓이 불꽃을 내뿜으며 위를 향해 발사되는 미니멀 벡터 일러스트. 그라데이션이 은은하게 적용된 플랫 디자인."
   - 예(라이트): "밝은 회색 배경 위에 보라빛 톤의 로켓이 불꽃을 내뿜으며 위를 향해 발사되는 미니멀 벡터 일러스트. 그라데이션이 은은하게 적용된 플랫 디자인."

2. **"왜 이 그림?"** 은 메시지와 시각의 연결을 설명한다:
   - "이 장은 [메시지]를 전달하는데, [오브젝트]가 [연결 이유]를 직관적으로 표현"
   - 예: "이 장은 GPT-3의 등장 충격을 전달하는데, 발사되는 로켓이 '새로운 시대의 시작'을 직관적으로 표현"

3. **"이 장의 내용"** 은 IT 배경 없이도 이해할 수 있게 요약:
   - 전문 용어 → 일상 비유로 변환 (대본의 쉬운 말 변환 규칙과 동일)

### 프리뷰 예시 (EP10 기준)

```
### 2장 — 중국의 AI 도전 선언
- **이 장의 내용**: 2017년 중국 정부가 "2030년까지 AI 세계 1위 되겠다"고 선언한 이야기
- **왜 이 그림?**: 국가 차원의 도전 선언을 '로켓 발사'라는 시각적 메타포로 표현. 위를 향해 치솟는 에너지감이 야심찬 출발을 직관적으로 전달
- **생성될 이미지**: 어두운 차콜 배경 위에 보라-파랑 톤의 로켓이 불꽃을 내뿜으며 발사되는 미니멀 벡터 일러스트. 깔끔한 선, 은은한 그라데이션의 플랫 디자인. 텍스트 영역 확보를 위해 상하 여백 넉넉.
- **영문 프롬프트**: `a rocket launching into space, minimalist vector illustration, clean lines, ...`
```

## 이미지 생성 스크립트

```bash
# 전체 슬라이드 이미지 생성
node scripts/generate-images.js \
  --slides workspace/slides.json \
  --output images/ \
  --image-map workspace/image-map.json

# 특정 슬라이드만 재생성
node scripts/generate-images.js --only 2,5,7

# Gemini Flash 모델 사용 (빠르지만 품질 낮음)
USE_FLASH=1 node scripts/generate-images.js
```

## image-map.json 포맷

```json
{
  "1": {"image_url": "", "source": "none"},
  "2": {"image_url": "images/slide_02.png", "source": "nanobanana-pro", "prompt": "a rocket launching into space"},
  "3": {"image_url": "images/slide_03.png", "source": "nanobanana-pro", "prompt": "a balance scale with gold coins"},
  "8": {"image_url": "assets/brand/POLPOL.png", "source": "fixed"}
}
```

- `source: "none"` → 이미지 생성 건너뜀
- `source: "fixed"` → CTA 슬라이드 (assets/brand/POLPOL.png 고정)
- `source: "nanobanana-pro"` → Gemini Pro로 생성
- `prompt` 필드가 있으면 자동 추출 대신 이 프롬프트 사용

## 커버 이미지 그라데이션

커버(1장)에 사용자 실사 이미지를 넣을 경우:

sharp로 아래→위 방향 테마 배경색 그라데이션 오버레이:
- **다크 모드**: #1A1A1A 그라데이션
- **라이트 모드**: #F5F5F5 그라데이션
- 위쪽 35%: 원본 유지
- 60% 지점: 50% 불투명도
- 아래쪽: 100% 불투명도

결과: `images/{원본파일명}_gradient.png`
