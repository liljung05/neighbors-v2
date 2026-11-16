# 17–22번 생활영역 사진 — 필요 목록과 생성 프롬프트

생활영역 점수가 있는 9개 질환 × 4개 영역 = **36장**.
★ 표시는 그 질환에서 점수가 가장 높은 영역이다. 이 사진은 20–21번에서 홀로 남아 크게 확대되고, 22번 문장과 같은 장면이어야 한다.

## 파일 규칙

- 저장 위치: `neighbors-site/assets/photos/`
- 파일명: `{질환id}-{영역}.jpg` — 영역은 `work`(일) · `home`(가정관리) · `social`(사회생활) · `close`(가까운 관계)
  - 예: `panic-social.jpg`, `adhd-work.jpg`
- 파일을 넣기만 하면 자동으로 적용된다. 없는 파일은 지금처럼 색면으로 표시된다.
- **배경을 지우거나 모양대로 오리지 않은 직사각형 원본**으로 넣는다. 형태대로 자르는 건 사이트가 한다.
- 비율 **4:5 세로**(예: 1600×2000) 이상. ★ 사진은 **1:1**(2048×2048)도 좋다. 좁은 세로 띠로도, 넓게 확대해서도 쓰이므로 **핵심 인물·행동을 화면 가운데 50% 안에** 둔다.
- 범불안장애는 지금 있는 사진(`gad-*.png`)이 미리 오려진 상태라, 새로 만들 때는 아래 프롬프트로 직사각형 원본을 만든다. 새 파일을 넣으면 `data.js`의 범불안장애 `photos:` 줄을 지운다.

## 모든 사진에 붙일 공통 스타일

> Documentary-style candid photograph, Seoul, South Korea, present day. Natural window light, muted desaturated colors, soft film grain, shallow depth of field. The subject does not look at the camera. Calm, respectful, non-sensational — no exaggerated distress, no tears close-up, no self-harm, no medication shown. No text, no logos, no watermark. Vertical 4:5 composition with the subject and key action centered and generous space above and below.

질환 하나의 사진 4장은 **같은 인물**이 나오게 한다(인물 설명을 매번 똑같이 붙인다).

---

## 적대적 반항장애 `odd` — ★ 가까운 관계 (4.5)

인물: *a Korean teenager around 17, short black hair, oversized grey hoodie*

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| `odd-work.jpg` | 일 3.5 | …at a part-time job counter, arms crossed, turning away from a manager who is giving instructions (manager blurred in foreground) |
| `odd-home.jpg` | 가정관리 3.2 | …in a messy small bedroom, clothes on the floor, sitting on the bed ignoring a laundry basket left at the door |
| `odd-social.jpg` | 사회생활 4.4 | …in a school hallway, standing apart from a group of classmates after an argument, jaw tight |
| ★ `odd-close.jpg` | 가까운 관계 4.5 | …in an apartment hallway, pulling a bedroom door shut hard, a parent's blurred silhouette at the end of the hallway, tense moment just after being told to clean the room |

22번 문장: ‘방 좀 치우라’는 말 한마디에 문을 세게 닫았다. 사과할 때는 오늘도 지나갔다.

## ADHD `adhd` — ★ 일 (3.6)

인물: *a Korean woman in her late 20s, shoulder-length hair, navy cardigan*

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| ★ `adhd-work.jpg` | 일 3.6 | …at an office desk with an open report and many sticky notes, reaching for a smartphone lighting up with a notification, a wall clock showing late afternoon in the background |
| `adhd-home.jpg` | 가정관리 3.6 | …in a small studio apartment, several half-finished chores at once — open laptop, unfolded laundry, a pan on the stove — standing in the middle |
| `adhd-social.jpg` | 사회생활 3.4 | …at a café with a friend, glancing away at something outside the window while the friend is mid-sentence |
| `adhd-close.jpg` | 가까운 관계 3.4 | …at the entrance of a restaurant, checking her phone in a hurry, a partner waiting at a table, clearly late |

22번 문장: 자료를 펴 놓고 알림 하나에 손이 갔다. 정신을 차렸을 때 마감은 한 시간 남아 있었다.

## 특정공포증 `specific` — ★ 사회생활 (2.1)

인물: *a Korean man in his early 30s, short hair, beige trench coat*

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| `specific-work.jpg` | 일 1.9 | …standing at an office elevator lobby, letting the glass elevator go and turning toward the stairwell door |
| `specific-home.jpg` | 가정관리 2.0 | …in a living room, holding a broom at arm's length, hesitating to go near a corner of the room |
| ★ `specific-social.jpg` | 사회생활 2.1 | …on the sidewalk at the foot of a very tall glass skyscraper, looking up briefly, then typing a message on his phone to cancel plans |
| `specific-close.jpg` | 가까운 관계 1.8 | …at a riverside park, staying back on the path while his partner walks ahead onto a high footbridge |

22번 문장: 약속 장소가 고층 건물 꼭대기라는 말을 듣고, 그날따라 몸이 좋지 않다고 문자를 보냈다.

## 간헐적 폭발장애 `ied` — ★ 가까운 관계 (3.9)

인물: *a Korean man in his late 30s, short black hair, dark grey sweater*

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| `ied-work.jpg` | 일 2.3 | …in a meeting room after the others have left, alone at the table, papers scattered, catching his breath |
| `ied-home.jpg` | 가정관리 2.7 | …in a kitchen, quietly picking up pieces of a broken mug from the floor |
| `ied-social.jpg` | 사회생활 3.5 | …outside a pub at night, standing alone on the street while friends remain inside behind the window |
| ★ `ied-close.jpg` | 가까운 관계 3.9 | …the morning after an argument, at a family breakfast table, everyone silent and avoiding eye contact, his wife and child blurred across the table, untouched food |

22번 문장: 사소한 말다툼이었는데 목소리가 걷잡을 수 없이 커졌다. 다음 날 아침 식탁에서는 아무도 말을 꺼내지 않았다.

## 사회불안장애 `social` — ★ 사회생활 (4.4)

인물: *a Korean woman in her mid 20s, long straight hair, cream knit sweater*

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| `social-work.jpg` | 일 3.0 | …in an office, holding a presentation clicker before a meeting, staring down at her notes, colleagues blurred |
| `social-home.jpg` | 가정관리 2.2 | …at the front door of her apartment, waiting with the door chain on until the delivery person has gone |
| ★ `social-social.jpg` | 사회생활 4.4 | …at a lively gathering in a small bar, quietly standing up with her coat in hand to leave early while others keep talking and laughing (blurred) |
| `social-close.jpg` | 가까운 관계 3.7 | …on a sofa, looking at an incoming call from a friend on her phone without answering |

22번 문장: 모임 전날부터 할 말을 연습했다. 막상 그 자리에서는 한마디도 못 하고 먼저 일어났다.

## 외상후스트레스장애 `ptsd` — ★ 사회생활 (5.4)

인물: *a Korean woman in her early 30s, short bob haircut, black blazer*

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| `ptsd-work.jpg` | 일 4.5 | …at her desk, startled and frozen at the sound of a door slamming behind her, coffee cup paused in her hand |
| `ptsd-home.jpg` | 가정관리 4.6 | …at night in her apartment, checking the door lock again, all the lights on |
| ★ `ptsd-social.jpg` | 사회생활 5.4 | …at a crowded Korean company dinner (hoesik) in a barbecue restaurant, colleagues blurred and loud, a tray has just clattered, she sits frozen with stiff hands on the table |
| `ptsd-close.jpg` | 가까운 관계 5.4 | …on a bench, flinching slightly as a partner reaches to touch her shoulder, partner blurred |

22번 문장: 북적이는 회식 자리에서 갑자기 들린 큰 소리에 몸이 굳었다. 그 뒤로 사람 많은 자리는 핑계를 대고 피한다.

## 공황장애 `panic` — ★ 사회생활 (4.3)

인물: *a Korean man in his late 20s, wavy black hair, olive field jacket*

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| `panic-work.jpg` | 일 3.9 | …in a packed subway car during rush hour, hand pressed to his chest, eyes on the door |
| `panic-home.jpg` | 가정관리 3.9 | …at a supermarket checkout, leaving a full basket on the floor and heading for the exit |
| ★ `panic-social.jpg` | 사회생활 4.3 | …at a crowded indoor concert with friends, the stage lights blurred behind, he stands at the edge of the crowd near a glowing exit sign, hand on his chest, breathing deeply |
| `panic-close.jpg` | 가까운 관계 3.9 | …in a parked car, sitting still with the engine off while a partner waits at the café window outside |

22번 문장: 친구들과 간 공연장에서 갑자기 숨이 막혀 왔다. 그날 이후 붐비는 곳에서는 출구 가까운 자리부터 찾는다.

## 양극성장애 `bipolar` — ★ 사회생활 (6.2)

인물: *a Korean woman in her early 30s, hair tied up loosely, oversized white shirt*

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| `bipolar-work.jpg` | 일 5.2 | …at a desk covered with many open notebooks and printed plans late at night, energetic, writing quickly |
| `bipolar-home.jpg` | 가정관리 5.8 | …weeks later, the same apartment untidy, curtains closed in daytime, sitting on the floor against the bed |
| ★ `bipolar-social.jpg` | 사회생활 6.2 | …late at night in bed, face lit by a phone screen full of chat windows she has been sending messages to, tired eyes, many unread replies |
| `bipolar-close.jpg` | 가까운 관계 6.0 | …at a kitchen table across from her mother, looking down while the mother speaks gently (mother blurred) |

22번 문장: 며칠 밤을 새우며 모두에게 연락을 돌렸다. 기운이 꺼진 뒤에는 그 연락에 답할 힘조차 남지 않았다.

## 범불안장애 `gad` — ★ 사회생활 (5.6)

인물: *a Korean man in his mid 20s, black hair, dark charcoal knit sweater* (지금 사진의 인물)

| 파일 | 영역 · 점수 | 프롬프트 |
|---|---|---|
| `gad-work.jpg` | 일 4.2 | …at a desk by a window at dusk, rereading a printed document again and again, laptop open |
| `gad-home.jpg` | 가정관리 4.3 | …sitting on the living room floor, checking his phone, a pile of unopened bills and a planner beside him |
| ★ `gad-social.jpg` | 사회생활 5.6 | …at a café table with two laughing friends (blurred), he looks down at his phone and planner, checking tomorrow's schedule again, absent from the conversation |
| `gad-close.jpg` | 가까운 관계 5.0 | …at home holding his head in one hand, reading a long message on his phone, a coffee going cold |

22번 문장(사진에 맞게 수정함): 친구들과 마주 앉아서도 내일 할 일을 몇 번이고 다시 확인했다. 웃음소리 사이로 대화는 하나도 들어오지 않았다.

---

생활영역 점수가 없는 7개 질환(약물·알코올 남용/의존, 광장공포증, 분리불안장애, 기분부전장애)은 17–22번 장면이 없어 사진이 필요 없다.
