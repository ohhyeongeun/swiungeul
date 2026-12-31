'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { check, fix, conjugate, TERMS, SOURCES } = require('./swiungeul.js');

const same = (pairs) => { for (const [from, to] of pairs) assert.equal(fix(from), to); };

test('조사를 받침에 맞춘다', () => same([
  ['금일은 쉽니다', '오늘은 쉽니다'],
  ['단차가 있습니다', '높이 차이가 있습니다'],
  ['부락으로 가는 길', '마을로 가는 길'],
  ['잔고를 확인', '잔액을 확인'],
  ['MOU를 맺고', '업무 협약을 맺고'],
  ['견양과 같이', '본보기와 같이'],
  ['행선지로 이동', '목적지로 이동'],
  ['익일부터는 정상 운영', '다음 날부터는 정상 운영'],
  ['상기와 같이', '위와 같이'],
]));

test('어미를 맞춰 동사를 바꾼다', () => same([
  ['서류를 수령하여 주시기 바랍니다', '서류를 받아 주시기 바랍니다'],
  ['수령하신 분', '받으신 분'],
  ['수령한 뒤', '받은 뒤'],
  ['수령합니다', '받습니다'],
  ['수령한다', '받는다'],
  ['성명을 기재하십시오', '성명을 적으십시오'],
  ['기재된 내용', '적힌 내용'],
  ['기재되어 있습니다', '적혀 있습니다'],
  ['신분증을 지참하셔야 합니다', '신분증을 챙기셔야 합니다'],
  ['자료를 송부하오니', '자료를 보내니'],
  ['송부했습니다', '보냈습니다'],
  ['출입증을 패용하는 직원', '출입증을 다는 직원'],
  ['출입증을 패용하면', '출입증을 달면'],
  ['내용이 상이한 경우', '내용이 다른 경우'],
  ['내용이 상이하여', '내용이 달라'],
  ['기한이 도과한 서류', '기한이 지난 서류'],
  ['신청서에 날인하고', '신청서에 도장을 찍고'],
  ['행사를 성료했다', '행사를 성공적으로 마쳤다'],
]));

test('ㄹ 받침 어간의 활용', () => {
  const dal = ['달', '달아'];
  const forms = { 하는: '다는', 한: '단', 할: '달', 함: '닮', 합니다: '답니다', 하시고: '다시고', 하며: '달며', 하니: '다니', 해야: '달아야' };
  for (const [ha, want] of Object.entries(forms)) assert.equal(conjugate(ha, dal), want);
});

test("바꾼 말에도 '-하다'가 붙는 말", () => same([
  ['관리사무소로 내방하시거나', '관리사무소로 방문하시거나'],
  ['증명서를 교부받아', '증명서를 발급받아'],
  ['현수막을 게첨하고', '현수막을 게시하고'],
]));

test('평범한 말은 건드리지 않는다', () => {
  for (const s of [
    '입금일은 매달 10일입니다', '3차년도 사업', '좋은 예가 있습니다', '일부인 경우', '지리산 등반',
    '하기 전에 확인하세요', '제주시 구좌읍', '교부금 신청', '기억을 상기하며', '수령인 확인', '결과 통보일', '상이군인 지원',
    '치료 경과를 살핍니다', '시정 소식지', '동일한 내용', '마음이 가라앉다', '리스크관리본부', 'TFT 화면',
  ]) assert.deepEqual(check(s).terms, [], s);
});

test('뜻이 여럿인 말은 자동으로 바꾸지 않고 묻는다', () => {
  assert.equal(fix('당해 연도'), '당해 연도');
  const [f] = check('시간이 소요됩니다').terms;
  assert.equal(f.ask, true);
  assert.deepEqual(f.options, ['걸립니다', '듭니다']);
  assert.deepEqual(check('본인 수령').terms[0].hint, ['받다']);
});

test('긴 문장을 찾되 날짜의 마침표에서는 끊지 않는다', () => {
  const long = '가'.repeat(71) + '.';
  assert.equal(check(long + ' 짧은 문장입니다.').long.length, 1);
  assert.equal(check('2026. 1. 2. 회의를 엽니다.', { max: 12 }).long.length, 1);
  assert.equal(check('짧은 문장입니다. 이것도 짧습니다.', { max: 12 }).long.length, 0);
});

test('사전: 출처가 있고, 겹치지 않고, 바꾼 말이 다시 걸리지 않는다', () => {
  const seen = new Set();
  for (const t of TERMS) {
    assert.ok(SOURCES[t.src], t.w[0]);
    assert.ok(t.to || t.v || t.p, t.w[0]);
    for (const w of t.w) { assert.ok(!seen.has(w), `겹침: ${w}`); seen.add(w); }
    for (const o of [...(t.to || []), ...[...(t.v || []), ...(t.p || [])].map(([b]) => b + '다')]) {
      assert.deepEqual(check(o).terms, [], `${t.w[0]} → ${o}`);
    }
    if (t.only !== 'v') assert.equal(check(t.w[0]).terms.length, 1, `못 찾음: ${t.w[0]}`);
  }
});

test('명령줄: 결과와 끝낼 때 값', () => {
  const run = (args, input) => spawnSync(process.execPath, ['cli.js', ...args], { input, encoding: 'utf8', cwd: __dirname });
  const hit = run([], '안내\n금일은 쉽니다.');
  assert.equal(hit.status, 1);
  assert.match(hit.stdout, /\(표준 입력\):2:1 {2}금일은 → 오늘은/);
  assert.equal(run([], '오늘은 쉽니다.').status, 0);
  assert.equal(run(['--fix'], '금일은 쉽니다.').stdout, '오늘은 쉽니다.');
  assert.equal(JSON.parse(run(['--json'], '금일').stdout)[0].terms[0].options[0], '오늘');
  assert.equal(run(['없는파일.txt']).status, 2);
  assert.equal(run(['--max', '영'], '').status, 2);
});
