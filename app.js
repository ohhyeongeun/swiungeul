'use strict';
const { check, defaultChoice } = Swiungeul;
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};

const SAMPLE = `[지하주차장 바닥 공사 안내]

금일 14시부터 익일 9시까지 바닥 양생 작업으로 지하주차장 출입이 통제됩니다. 차량은 필히 지상으로 옮겨 주시기 바랍니다.

금번 작업과 관련하여 문의 사항이 있으시면 관리사무소로 내방하시거나 유선으로 연락하여 주시기 바랍니다.

임시 주차증을 수령하실 분은 신청서에 동·호수를 기재하고 날인한 후 신분증을 지참하여 방문하여 주시기 바라며, 기한이 도과한 신청서는 접수되지 않습니다.`;

// 사용자가 고른 말. 같은 꼴의 낱말은 글 전체에서 똑같이 바꾼다.
const picks = new Map();
const pickOf = (f) => (picks.has(f.text) ? picks.get(f.text) : defaultChoice(f));

function render() {
  const text = $('in').value;
  const { terms, long } = check(text);

  const out = [];
  let at = 0;
  for (const f of terms) {
    const pick = pickOf(f);
    out.push(text.slice(at, f.start));
    if (pick != null) out.push(el('mark', { className: 'done', title: `원래 말: ${f.text}` }, pick));
    else if (f.ask && !picks.has(f.text)) out.push(el('mark', { className: 'ask', title: '문맥을 보고 골라 주세요' }, f.text));
    else out.push(f.text);
    at = f.end;
  }
  out.push(text.slice(at));
  $('out').replaceChildren(...out.filter((x) => x !== ''));

  const groups = new Map();
  for (const f of terms) groups.set(f.text, { f, n: (groups.get(f.text)?.n || 0) + 1 });
  $('list').replaceChildren(...[...groups.values()].map(({ f, n }) => row(f, n)));
  if (!terms.length) {
    $('list').append(el('li', { className: 'empty' }, text.trim() ? '사전에 있는 어려운 말을 찾지 못했습니다.' : '글을 넣으면 어려운 말을 찾아 드립니다.'));
  }

  $('longbox').hidden = !long.length;
  $('long').replaceChildren(...long.map((s) => el('li', {}, el('b', {}, `${s.length}자`), s.text)));

  const left = terms.filter((f) => f.ask && !picks.has(f.text)).length;
  $('count').textContent = text.trim()
    ? `어려운 말 ${terms.length}개${left ? ` (직접 확인할 말 ${left}개)` : ''}, 긴 문장 ${long.length}개`
    : '';
}

function row(f, n) {
  const pick = pickOf(f);
  const button = (label, value) => {
    const b = el('button', { type: 'button' }, label);
    b.setAttribute('aria-pressed', String(value === pick && (value != null || !f.ask || picks.has(f.text))));
    b.onclick = () => {
      picks.set(f.text, value);
      render();
      // 다시 그린 뒤에도 키보드 위치를 지킨다.
      [...document.querySelectorAll('#list button')].find((x) => x.dataset.key === b.dataset.key)?.focus();
    };
    b.dataset.key = `${f.text}|${label}`;
    return b;
  };
  const word = el('span', { className: pick != null ? 'word changed' : 'word' }, f.text);
  const choices = el('div', { className: 'picks' });
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', `${f.text} 바꾸기`);
  if (f.options.length) choices.append(...f.options.map((o) => button(o, o)), button('그대로', null));
  else choices.append(`‘${f.hint.join('’, ‘')}’로 풀어 써 보세요.`);
  return el('li', {},
    el('div', {}, word, n > 1 ? el('span', { className: 'times' }, `${n}번`) : ''),
    choices,
    el('span', { className: 'src' }, f.source));
}

function setText(value) {
  $('in').value = value;
  picks.clear();
  render();
}

$('in').addEventListener('input', render);
$('sample').onclick = () => setText(SAMPLE);
$('clear').onclick = () => { setText(''); $('in').focus(); };
$('copy').onclick = async () => {
  const text = $('out').textContent;
  let ok = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // 파일로 열었거나 권한이 없을 때
    const t = el('textarea', { value: text });
    document.body.append(t);
    t.select();
    ok = document.execCommand('copy');
    t.remove();
  }
  $('copy').textContent = ok ? '복사했습니다' : '복사하지 못했습니다';
  setTimeout(() => { $('copy').textContent = '복사'; }, 1600);
};

setText(SAMPLE);
