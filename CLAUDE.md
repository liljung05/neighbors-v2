# neighbors-site 작업 지침

인터랙티브 저널 「정신병자 · 우리가 미워하는 우리의 이웃들」(대학 과제). 배포: v2는 저장소 liljung05/neighbors-v2 → https://neighbors-v2.vercel.app (Vercel 프로젝트 neighbors-v2, main 기준). 예전 판은 neighbors-site 저장소·https://neighbors-site.vercel.app 그대로 둔다.
3D 인터랙션 버전은 별도 작업이며 이 저장소 범위가 아니다.

## 먼저 읽을 것
- `STORYLINE.md` — 현재 구성안 v2(2026-11-30). 다음 작업의 기준.
- `docs/FEEDBACK.md` — 11/24 교수 피드백, 11/30 사용자 추가 피드백, 일반인 인터뷰 요약.
- `docs/MEDIA_DESIGN_GUIDE.md` — 웹 작업 규칙(그리드·타입 스케일·대비 4.5:1·390/820/1440 확인).

## 구조
- 정적 사이트, 빌드 없음. `index.html` + `data.js`(질환 데이터) + `life.js/life.css`(막대·생활 탐색, 1920×1080 좌표) + `scenes.js`/`journal.*`/`story.css`.
- `editor.js`: O키 편집모드. 모든 수정에서 유지한다.

## 규칙
- 데이터(발병·지연 중앙값, SDS)는 왜곡·추정 금지. 첫 도움 이후 회복은 그리지 않는다.
- 인터뷰는 가공하지 않은 원문으로. 추상적인 AI 어투 금지, 누가/무엇을/몇 개로 쓴다.
- 제목은 지금 바꾸지 않는다.
- 작업은 브랜치에서. neighbors-v2의 main = 배포이므로 main 반영은 사용자 확인 후에만.
- 답변은 짧게, 한국어로.

## 현재 상태 (2026-12-07 리뉴얼 1차)
- `index.html` = 리뉴얼 판. 예전 v2 페이지는 `old.html`로 그대로 보존(같은 assets 사용).
- 리뉴얼 코드는 `renew/`: `renew.js`(슬라이드 엔진·장면), `crt.js`(WebGL 브라운관 + 비밀번호 장면), `collage.js`(비하어 타이포 콜라주), `sfx.js`(Web Audio 합성음), `emph.js`(설정 모드에서 글자 크기 키우기 → 프롬프트 내보내기), `renew.css`.
- 흐름: 경고 → 비밀번호(CRT) → 비하어 콜라주 3초 → 정신병자만 1초 → 타이틀(가운데 막대 없음) → 11배 → 11배 본문+사진 4장 → 제1화 카드 → 0.7%(2초 자동) → 0.7% 본문 → 50.1% → 50.1% 본문 → 그렇기에 우리는 → ERROR 블루스크린 → '차별 없다' 콜라주 → 다음 흐름 자리.
- 검토용: 주소 뒤 `#title`, `#art11`, `#ep1`, `#art07`, `#art50`, `#preach`, `#collage`, `#bsod` 로 바로 시작.
- 사진(`assets/r/`)은 Figma AI로 생성, 사람 윤곽 마스크는 rembg(u2net_human_seg).
- 확인 필요: 0.7%는 사용자 원문대로 '2021년'. 찾은 기사 출처는 2022년 경찰청 자료(9,875명, 0.7%).
- 다음: 사용자가 이후 흐름(포용 문화 결론)을 정해 줌.
