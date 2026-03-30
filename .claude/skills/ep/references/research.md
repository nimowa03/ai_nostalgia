# 리서치 모듈

Serper API를 사용한 팩트체크 기반 리서치.

## 검색 도구

```bash
node scripts/serper-search.js --query "검색어" [옵션]

옵션:
  --type     search | news | images (기본: search)
  --num      결과 수 (기본: 10)
  --gl       국가 코드 (기본: kr)
  --hl       언어 (기본: ko)
  --tbs      기간 필터 (qdr:y = 최근 1년, qdr:m = 최근 1개월)
  --output   결과 저장 경로
```

## 검색 전략 (최대 6회)

### "그때" 파트 (과거 팩트)
```bash
# 1. 핵심 사실 + 통계
node scripts/serper-search.js --query "[과거 주제] 출시 사용자수 통계" --num 5

# 2. 당시 뉴스 교차 검증
node scripts/serper-search.js --query "[과거 주제] [해당연도]" --type news --num 5
```

### "지금" 파트 (최신 팩트)
```bash
# 3. 최신 뉴스 (최근 1년)
node scripts/serper-search.js --query "[현재 AI 주제] 2025 2026" --type news --tbs qdr:y --num 5

# 4. 통계/수치
node scripts/serper-search.js --query "[현재 AI 주제] 사용자수 시장규모" --num 5
```

### 교차 검증 (필수)
```bash
# 5. 핵심 수치 재확인
node scripts/serper-search.js --query "[핵심 통계] 출처 근거" --num 3
```

### 참조 이미지 (선택)
```bash
# 6. 커버/슬라이드용 참조 이미지
node scripts/serper-search.js --query "[주제] 앱 스크린샷" --type images --num 5
```

## 팩트체크 원칙

1. **모든 수치에 출처 명시** — (기사명, 기관명, 날짜) 형식
2. **교차 검증** — 핵심 수치는 2개 이상 출처에서 확인
3. **"그때" 팩트** — 당시 기사나 공식 발표 기준
4. **"지금" 팩트** — 최근 1년 이내 기사 기준
5. **검증 불가 수치** — 사용하지 않거나 "추정" 표기

## research.md 출력 포맷

```markdown
# 리서치: [과거 주제] ↔ [현재 AI 주제]

## "그때" — [과거 키워드]
- [사실 1] (출처: [기사/기관], [날짜])
- [사실 2] (출처: [기사/기관], [날짜])
- 통계: [수치] (출처: [기사/기관], [날짜])
- 왜 유행했는지: [한 줄]

## "지금" — [현재 AI 키워드]
- [사실 1] (출처: [기사/기관], [날짜])
- [사실 2] (출처: [기사/기관], [날짜])
- 통계: [수치] (출처: [기사/기관], [날짜])
- 핵심 변화: [한 줄]

## 연결 포인트
- 공통 본질: [한 줄]

## 출처 목록
- [URL 1] — [제목]
- [URL 2] — [제목]
```

50줄 이내. 핵심만.
