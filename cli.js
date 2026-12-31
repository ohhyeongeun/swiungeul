#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const { check, fix, DEFAULT_MAX } = require('./swiungeul.js');

const HELP = `쉬운글 - 어려운 안내문을 쉬운 우리말로

사용법
  swiungeul [파일...]        어려운 말과 긴 문장을 찾는다 (파일이 없으면 표준 입력)
  swiungeul --fix 파일       바꾼 글을 표준 출력으로 내보낸다 (원본은 그대로)
  swiungeul --json 파일      결과를 JSON으로 내보낸다

옵션
  --max 숫자   긴 문장으로 볼 글자 수 (기본 ${DEFAULT_MAX}, 공백 포함)

끝낼 때 값   0 찾은 것 없음 / 1 찾은 것 있음 / 2 실행 오류`;

function die(message) {
  console.error(message);
  process.exit(2);
}

const files = [];
const opt = { max: DEFAULT_MAX };
const args = process.argv.slice(2);
while (args.length) {
  const a = args.shift();
  if (a === '-h' || a === '--help') { console.log(HELP); process.exit(0); }
  else if (a === '--fix') opt.fix = true;
  else if (a === '--json') opt.json = true;
  else if (a === '--max') {
    opt.max = Number(args.shift());
    if (!Number.isInteger(opt.max) || opt.max < 1) die('--max 뒤에는 1 이상의 정수를 적어 주세요.');
  } else if (a.startsWith('-')) die(`모르는 옵션입니다: ${a}`);
  else files.push(a);
}

const inputs = (files.length ? files : [0]).map((f) => {
  try {
    return { name: f === 0 ? '(표준 입력)' : f, text: fs.readFileSync(f, 'utf8') };
  } catch (e) {
    return die(`읽지 못했습니다: ${f === 0 ? '표준 입력' : f} (${e.code || e.message})`);
  }
});

if (opt.fix) {
  for (const { text } of inputs) process.stdout.write(fix(text));
} else {
  const results = inputs.map(({ name, text }) => ({ file: name, text, ...check(text, opt) }));
  const total = results.reduce((n, r) => n + r.terms.length + r.long.length, 0);
  if (opt.json) {
    console.log(JSON.stringify(results.map(({ text, ...r }) => r), null, 2));
  } else {
    for (const r of results) {
      const where = (i) => {
        const before = r.text.slice(0, i).split('\n');
        return `${r.file}:${before.length}:${before.at(-1).length + 1}`;
      };
      const lines = [
        ...r.terms.map((f) => [f.start, `${f.text} → ${f.options.join(' / ') || `'${f.hint.join("', '")}'로 풀어 쓰기`}${f.ask ? ' (문맥 확인)' : ''}  [${f.source}]`]),
        ...r.long.map((s) => [s.start, `긴 문장 ${s.length}자: ${s.text.slice(0, 24)}…`]),
      ].sort((a, b) => a[0] - b[0]);
      for (const [i, line] of lines) console.log(`${where(i)}  ${line}`);
    }
    console.log(total ? `\n${total}개를 찾았습니다.` : '찾은 것이 없습니다.');
  }
  process.exitCode = total ? 1 : 0;
}
