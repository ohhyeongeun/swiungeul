# 쉬운글

어려운 안내문을 누구나 읽을 수 있는 우리말로 고치는 도구입니다.

**바로 쓰기: https://ohhyeongeun.github.io/swiungeul/**

> **전** 임시 주차증을 수령하실 분은 신청서에 동·호수를 기재하고 날인한 후 신분증을 지참하여 방문하여 주시기 바라며, 기한이 도과한 신청서는 접수되지 않습니다.
>
> **후** 임시 주차증을 받으실 분은 신청서에 동·호수를 적고 도장을 찍은 후 신분증을 챙겨 방문하여 주시기 바라며, 기한이 지난 신청서는 접수되지 않습니다.

병원, 학교, 관공서, 아파트의 안내문에는 ‘익일’, ‘도과’, ‘날인’ 같은 말이 많습니다. 어르신, 발달장애인, 이주민, 어린이는 이런 말 때문에 필요한 정보를 놓치기도 합니다. 쉬운글은 안내문을 쓰는 사람이 내보내기 전에 한 번 걸러 보도록 돕습니다.

## 하는 일

- 어려운 한자어, 외래어, 일본어 투 용어를 찾습니다. 지금 사전에는 149개 항목이 있습니다.
- 조사와 어미까지 맞춰 바꿉니다. `단차가` → `높이 차이가`, `수령하신` → `받으신`
- 뜻이 여럿인 말은 마음대로 바꾸지 않고 묻습니다. `소요됩니다` → `걸립니다` 또는 `듭니다`
- 70자가 넘는 긴 문장을 알려 줍니다. 70자는 이 프로젝트가 정한 값이며 공식 기준이 아닙니다.
- 글을 서버로 보내지 않습니다. AI도 쓰지 않아서 같은 글을 넣으면 늘 같은 결과가 나옵니다.

## 쓰는 법

**웹**: 위 주소에서 글을 붙여 넣습니다. 저장소를 내려받아 `index.html`을 열면 인터넷 없이도 쓸 수 있습니다.

**명령줄** (Node.js 18 이상)

```sh
npx github:ohhyeongeun/swiungeul 안내문.txt         # 찾기
npx github:ohhyeongeun/swiungeul --fix 안내문.txt   # 바꾼 글 내보내기 (원본은 그대로)
npx github:ohhyeongeun/swiungeul --json 안내문.txt  # JSON
```

찾은 것이 있으면 1, 없으면 0으로 끝나므로 문서 저장소의 자동 검사에 넣을 수 있습니다.

**코드**

```js
const { check, fix } = require('./swiungeul.js');
fix('금일은 쉽니다.');           // '오늘은 쉽니다.'
check('금일은 쉽니다.').terms;   // [{ text: '금일은', options: ['오늘은'], ... }]
```

## 한계

- 사전에 있는 말만 찾습니다. 맞춤법 검사기가 아니며, 문장 구조를 고치지 않습니다.
- 낱말만 보고 문맥은 읽지 못합니다. 법률 문서처럼 용어가 정해진 글에서는 뜻이 달라질 수 있으니 꼭 사람이 확인해 주세요.
- 아직 발달장애인이나 어르신 등 실제 독자에게 검증받지 않았습니다.

## 낱말의 근거

| 표시 | 출처 | 항목 |
| --- | --- | ---: |
| N | 국립국어원 필수 개선 행정용어 100개 (2018) | 85 |
| J | 국립국어원 일본어 투 용어 50개 | 19 |
| B | 국립국어원 『개정판 한눈에 알아보는 공공언어 바로 쓰기』 (2022) 본문 | 7 |
| E | 이 프로젝트의 제안. 공식 순화어가 아닙니다. | 38 |

N과 J는 같은 책의 부록을 옮긴 [경기도교육청 자료](https://www.goe.go.kr/resource/old/BBSMSTR_000000030111/BBS_202405091259178100.pdf)에서 확인했습니다. 잘못 걸리기 쉬운 말(‘예가’, ‘일부인’ 등)과 바꾸면 오히려 낯선 말(‘드론’, ‘AI’)은 일부러 뺐습니다.

## 함께하기

가장 큰 도움은 **실제 안내문에서 본 어려운 말**입니다. 코드를 몰라도 [이슈](https://github.com/ohhyeongeun/swiungeul/issues/new)에 낱말, 쉬운 말, 쓰인 문장을 적어 주세요. 개인정보는 지우고 올려 주세요.

직접 고치려면 `terms.js`에 한 줄을 더하고 테스트를 돌립니다. 설치할 것은 없습니다.

```js
{ w: ['교부'], to: ['발급'], ha: true, src: 'E' },
```

```sh
node --test
```

## English

Swiungeul is a plain-language checker for Korean public notices. It finds hard Sino-Korean, loan and bureaucratic words, suggests everyday Korean, and fixes the particles and verb endings around each replacement. It is rule-based, has no dependencies, and runs entirely in your browser or on the command line. Word suggestions are welcome in the issues.

## 라이선스

코드는 [MIT](LICENSE)입니다. 누구나 자유롭게 쓰고, 고치고, 나눌 수 있습니다.
