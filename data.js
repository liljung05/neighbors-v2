/* 질환 데이터 — 원본 수치. 편집 모드에서 바꾼 값은 별도로 저장되고 dataModified로 표시된다.
   onset: Kessler 외(2005) 표 3, 첫 발병 나이 중앙값(세)
   delay: Wang 외(2005) 표 1, 첫 치료 접촉까지 지연 중앙값(년) — 이후 치료 접촉을 경험한 사례 기준
   sds:   Druss 외(2009) 표 2, Sheehan Disability Scale 평균(0–10) [일, 가정관리, 사회생활, 가까운 관계]
   순서는 사용자가 제공한 그래프(16개 막대) 순서 그대로다. SDS가 없는 질환은 null이며 값을 추정하지 않는다.
   profile·words·scene은 편집자가 구성한 시각·서사 표현이며 측정값이 아니다. */
window.NEIGHBORS_DOMAINS = ['일', '가정관리', '사회생활', '가까운 관계'];
window.NEIGHBORS_DATA = [
  { id:'odd', name:'적대적 반항장애', onset:13, delay:4, color:'#8a4a2f', profile:'defiant', sds:[3.5,3.2,4.4,4.5],
    words:'마찰 경계 억울함 언쟁 반발 표정 규칙 거리 감정 목소리 충돌 고집 불만 긴장 짜증 분노 거절 멈춤 입장 오해 대립 신호 이유 기대 관계 대화 조율 틈 이해 화해',
    scene:'‘방 좀 치우라’는 말 한마디에 문을 세게 닫았다. 사과할 때는 오늘도 지나갔다.' },
  { id:'adhd', name:'ADHD', onset:7, delay:13, color:'#4b62b8', profile:'scatter', sds:[3.6,3.6,3.4,3.4],
    words:'주의 전환 속도 자극 움직임 시작 몰입 메모 시계 순서 약속 알림 지루함 충동 깜빡임 딴생각 집중 계획 미루기 마감 정돈 대기 끼어듦 반복 실수 호기심 도중 준비 쉼표 재개',
    scene:'자료를 펴 놓고 알림 하나에 손이 갔다. 정신을 차렸을 때 마감은 한 시간 남아 있었다.' },
  { id:'specific', name:'특정공포증', onset:7, delay:20, color:'#3f5f86', profile:'encounter', sds:[1.9,2.0,2.1,1.8],
    words:'대상 시야 접근 예상 단서 소리 냄새 높이 동물 주사 경보 긴장 움찔 맥박 회피 거리 우회 정지 발걸음 뒷걸음 숨결 떨림 식은땀 마주침 통로 안전 동행 익숙함 진정 한걸음',
    scene:'약속 장소가 고층 건물 꼭대기라는 말을 듣고, 그날따라 몸이 좋지 않다고 문자를 보냈다.' },
  { id:'ied', name:'간헐적 폭발장애', onset:15, delay:13, color:'#a8463a', profile:'burst', sds:[2.3,2.7,3.5,3.9],
    words:'촉발 순간 열기 긴장 상승 압박 파열 반응 목소리 맥박 호흡 불쑥 마찰 감정 조절 충동 짜증 분출 정적 피로 당혹 후회 수습 거리 휴식 신호 멈춤 대화 회복 돌아봄',
    scene:'사소한 말다툼이었는데 목소리가 걷잡을 수 없이 커졌다. 다음 날 아침 식탁에서는 아무도 말을 꺼내지 않았다.' },
  { id:'drugabuse', name:'약물 남용', onset:19, delay:6, color:'#74528d', profile:'pulse', sds:null,
    words:'물질 반복 상황 약속 선택 사용 기회 유혹 일상 변화 걱정 숨김 비용 시간 위험 갈등 관계 역할 일터 지각 결석 후회 염려 고립 망설임 상담 동료 지지 중단 재시작' },
  { id:'agoraphobia', name:'광장공포증', onset:20, delay:12, color:'#4b7463', profile:'corridor', sds:null,
    words:'공간 군중 정류장 차내 터널 극장 대기열 거리 다리 출구 탈출 동행 혼자 긴장 숨결 맥박 걱정 경로 시야 자리 우회 회피 약속 이동 문밖 연습 안도 휴식 귀가 한걸음' },
  { id:'alcoholabuse', name:'알코올 남용', onset:21, delay:9, color:'#8a6327', profile:'weekly', sds:null,
    words:'술자리 권유 분위기 잔 약속 횟수 한도 귀가 다음날 피로 지각 결석 실수 기억 역할 갈등 후회 비용 관계 염려 결정 거절 대안 저녁 간격 휴식 상담 주변 지지 변화' },
  { id:'social', name:'사회불안장애', onset:13, delay:16, color:'#744e7a', profile:'shrink', sds:[3.0,2.2,4.4,3.7],
    words:'시선 평가 의식 회피 수치심 망설임 숨기 주목 숨막힘 목막힘 두근거림 두려움 소외감 얼굴붉힘 긴장 떨림 경직 눈치 당혹 자책 위축 거리감 불안 주저 머뭇거림 발표 소개 만남 전화 침묵',
    scene:'모임 전날부터 할 말을 연습했다. 막상 그 자리에서는 한마디도 못 하고 먼저 일어났다.' },
  { id:'separation', name:'분리불안장애', onset:7, delay:23, color:'#875566', profile:'apart', sds:null,
    words:'분리 작별 등교 외출 여행 거리 부재 귀가 기다림 연락 확인 염려 상상 불안 악몽 밤 문밖 약속 보호 안부 낯섦 긴장 머뭇거림 익숙함 동행 독립 연습 적응 재회 안심' },
  { id:'drugdep', name:'약물 의존', onset:21, delay:5, color:'#735649', profile:'ramp', sds:null,
    words:'갈망 내성 금단 사용량 시간 반복 조절 시도 중단 몸 기억 습관 단서 긴장 불편 피로 수면 일상 관계 비용 계획 망설임 치료 상담 지지 회복 대처 동료 휴식 재출발' },
  { id:'alcoholdep', name:'알코올 의존', onset:23, delay:6, color:'#845246', profile:'tremor', sds:null,
    words:'갈망 내성 금단 잔 횟수 음주량 중단 시도 조절 반복 손떨림 잠 불편 아침 시간 습관 모임 유혹 변화 가족 일상 약속 진료 치료 지지 회복 하루 기록 대처 동행' },
  { id:'bipolar', name:'양극성장애', onset:25, delay:6, color:'#96543d', profile:'swing', sds:[5.2,5.8,6.2,6.0],
    words:'들뜸 활력 수면 속도 말수 계획 몰입 전환 고양 충동 피로 침체 의욕 무게 기분 간격 휴식 리듬 변화 회복 신호 기록 일상 대화 점검 동행 관계 일정 기복 균형',
    scene:'며칠 밤을 새우며 모두에게 연락을 돌렸다. 기운이 꺼진 뒤에는 그 연락에 답할 힘조차 남지 않았다.' },
  { id:'panic', name:'공황장애', onset:24, delay:10, color:'#22706f', profile:'attack', sds:[3.9,3.9,4.3,3.9],
    words:'갑자기 심박 숨가쁨 어지럼 가슴 압박 떨림 열감 식은땀 오한 저림 질식감 공포 파도 정점 순간 맥박 호흡 예감 긴장 경계 회피 마주침 안전 연결 곁 진정 휴식 지지 일상',
    scene:'친구들과 간 공연장에서 갑자기 숨이 막혀 왔다. 그날 이후 붐비는 곳에서는 출구 가까운 자리부터 찾는다.' },
  { id:'gad', name:'범불안장애', onset:31, delay:9, color:'#9c9f57', profile:'worry', sds:[4.2,4.3,5.6,5.0],
    words:'걱정 예감 긴장 만약 염려 되감기 확인 대비 내일 압박 생각 반복 의문 망설임 피로 불면 어깨 경직 조바심 집중 안절부절 한숨 계획 실수 가능성 부담 준비 휴식 안도 여백',
    scene:'친구들과 마주 앉아서도 내일 할 일을 몇 번이고 다시 확인했다. 웃음소리 사이로 대화는 하나도 들어오지 않았다.' },
  { id:'dysthymia', name:'기분부전장애', onset:31, delay:7, color:'#5a657d', profile:'heavy', sds:null,
    words:'지속 저조 무게 흐림 기운 피로 수면 입맛 의욕 기대 자존감 망설임 집중 기억 결정 일상 아침 저녁 반복 속도 감정 거리 관심 작은일 꾸준함 기록 상담 지지 휴식 변화' },
  { id:'ptsd', name:'외상후스트레스장애', onset:23, delay:12, color:'#56604c', profile:'intrusion', sds:[4.5,4.6,5.4,5.4],
    words:'기억 잔상 악몽 단서 소리 냄새 순간 경계 놀람 회피 긴장 불면 심박 침묵 거리 분리 경보 시간 과거 현재 안전 공간 호흡 감각 연결 신뢰 곁 지지 회복 안도',
    scene:'북적이는 회식 자리에서 갑자기 들린 큰 소리에 몸이 굳었다. 그 뒤로 사람 많은 자리는 핑계를 대고 피한다.' }
];
window.NEIGHBORS_SOURCES = [
  ['Kessler 외, 2005 · 표 3 (첫 발병 나이)', 'https://jamanetwork.com/journals/jamapsychiatry/fullarticle/208678'],
  ['Wang 외, 2005 · 표 1 (첫 치료 접촉 지연)', 'https://jamanetwork.com/journals/jamapsychiatry/fullarticle/208684'],
  ['Druss 외, 2009 · 표 2 (생활영역 방해 점수)', 'https://pubmed.ncbi.nlm.nih.gov/18283278/']
];
