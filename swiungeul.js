// 쉬운글 엔진: 어려운 말을 찾아 조사와 어미까지 맞춘 바꿀 말을 돌려준다.
// 브라우저(<script>)와 Node(require)에서 함께 쓴다. 의존성도 네트워크 요청도 없다.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./terms.js'));
  else root.Swiungeul = factory(root.SWIUNGEUL_TERMS);
})(typeof self !== 'undefined' ? self : this, function ({ TERMS, SOURCES }) {
  // ── 한글 받침 ──
  const N = 4, L = 8, LM = 10, M = 16, B = 17, SS = 20;
  const last = (s) => s.charCodeAt(s.length - 1) - 0xac00;
  const jong = (s) => (last(s) >= 0 && last(s) < 11172 ? last(s) % 28 : 0);
  const setJong = (s, j) => s.slice(0, -1) + String.fromCharCode(0xac00 + last(s) - jong(s) + j);

  // ── 조사 ── [받침 있을 때, 없을 때]
  const PAIRS = [['으로', '로'], ['이라', '라'], ['이란', '란'], ['이나', '나'], ['이며', '며'],
    ['은', '는'], ['이', '가'], ['을', '를'], ['과', '와']];
  const JOSA = '(?:으로|이라|이란|이나|이며|입니다|이다|이므로|에서|에게|까지|부터|보다|마다|처럼|만큼|라|란|나|며|은|는|이|가|을|를|과|와|로|에|의|도|만|인|일|임)';
  const JOSA_RUN = new RegExp(`^${JOSA}(?:서|는|도|만|의)?$`);

  function attachJosa(word, josa) {
    const j = jong(word);
    for (const [closed, open] of PAIRS) {
      for (const form of [closed, open]) {
        if (!josa.startsWith(form)) continue;
        if (form === '이' && /^이(다|므)/.test(josa)) return word + josa;
        const useOpen = j === 0 || (closed === '으로' && j === L);
        return word + (useOpen ? open : closed) + josa.slice(form.length);
      }
    }
    return word + josa;
  }

  // ── 어미 ── '-하다/-되다' 활용형을 다른 동사의 활용형으로 옮긴다.
  const TO_HA = { 되: '하', 된: '한', 될: '할', 됨: '함', 됩: '합', 돼: '해', 됐: '했' };
  const HA = /^[하한할함합해했]/;
  const DOE = /^[되된될됨됩돼됐]/;

  function conjugate(tail, [base, inf]) {
    let t = tail;
    if (DOE.test(t)) {
      t = TO_HA[t[0]] + t.slice(1);
      if (t[0] === '하' && t[1] === '어') t = '하여' + t.slice(2);
      if (t[0] === '하' && t[1] === '었') t = '하였' + t.slice(2);
    }
    const j = jong(base);
    const open = j === 0 || j === L;            // '으'가 끼지 않는 어간
    const drop = j === L ? setJong(base, 0) : base; // ㄹ 탈락: 달+는 → 다는
    const eu = open ? base : base + '으';
    const euDrop = open ? drop : base + '으';
    const rest = (n) => t.slice(n);

    if (t.startsWith('한다')) return (open ? setJong(base, N) : base + '는') + rest(1);
    if (t[0] === '한') return (open ? setJong(base, N) : base + '은') + rest(1);
    if (t[0] === '할') return (open ? setJong(base, L) : base + '을') + rest(1);
    if (t[0] === '함') return (open ? setJong(base, j === L ? LM : M) : base + '음') + rest(1);
    if (t[0] === '합') return (open ? setJong(base, B) : base + '습') + rest(1);
    if (t[0] === '해') return inf + rest(1);
    if (t[0] === '했') return setJong(inf, SS) + rest(1);
    if (t.startsWith('하여')) return inf + rest(2);
    if (t.startsWith('하였')) return setJong(inf, SS) + rest(2);
    if (t.startsWith('하오니')) return euDrop + rest(2);
    if (t.startsWith('하는')) return drop + rest(1);
    if (/^하[며면려러므]/.test(t)) return eu + rest(1);
    if (/^하[니시신실십세셔셨]/.test(t)) return euDrop + rest(1);
    if (/^하[다고지기거도게자되던더]/.test(t)) return base + rest(1);
    return null;
  }

  // ── 찾기 ──
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/ /g, ' ?');
  const RULES = TERMS.flatMap((term) => term.w.map((w) => ({
    term, re: new RegExp(`(?<![가-힣A-Za-z0-9])${escape(w)}([가-힣A-Za-z0-9]*)`, 'g'),
  })));
  const dict = (verbs) => (verbs || []).map(([base]) => base + '다');

  function suggest(term, tail) {
    const to = term.to || [];
    const nounOk = term.only !== 'v';
    if (!tail) {
      if (!nounOk) return null;
      return { options: to, hint: to.length ? [] : dict(term.v || term.p) };
    }
    if (term.only === 'word') return null;
    const isHa = HA.test(tail), isDoe = DOE.test(tail);
    if (term.ha && (isHa || isDoe || tail[0] === '받')) return { options: to.map((x) => x + tail), hint: [] };
    const verbs = isHa ? term.v : isDoe ? term.p : null;
    if (verbs) {
      const options = verbs.map((v) => conjugate(tail, v)).filter(Boolean);
      return { options, hint: options.length ? [] : dict(verbs) };
    }
    // '수령인', '통보일'의 인·일은 조사가 아니라 명사를 만드는 말이다.
    if (term.v && /^[인일임]$/.test(tail)) return null;
    if (nounOk && JOSA_RUN.test(tail)) {
      return { options: to.map((x) => attachJosa(x, tail)), hint: to.length ? [] : dict(term.v || term.p) };
    }
    return null;
  }

  function findTerms(text) {
    const found = [];
    for (const { term, re } of RULES) {
      for (const m of text.matchAll(re)) {
        const s = suggest(term, m[1]);
        if (!s) continue;
        found.push({
          start: m.index, end: m.index + m[0].length, text: m[0],
          options: s.options, hint: s.hint,
          ask: Boolean(term.ask) || s.options.length === 0,
          source: SOURCES[term.src],
        });
      }
    }
    found.sort((a, b) => a.start - b.start || b.end - a.end);
    let end = -1;
    return found.filter((f) => (f.start < end ? false : ((end = f.end), true)));
  }

  // 문장 나누기: 줄바꿈과 문장 부호. 숫자 뒤 마침표(2026. 1. 2.)에서는 나누지 않는다.
  function findLongSentences(text, max) {
    const out = [];
    for (const m of text.matchAll(/[^\n]+/g)) {
      let at = m.index;
      for (const part of m[0].split(/(?<=[^\d\s][.!?])\s+/)) {
        const start = text.indexOf(part, at);
        at = start + part.length;
        const length = part.trim().length;
        if (length > max) out.push({ start, end: at, text: part.trim(), length });
      }
    }
    return out;
  }

  const DEFAULT_MAX = 70;
  function check(text, { max = DEFAULT_MAX } = {}) {
    return { terms: findTerms(text), long: findLongSentences(text, max) };
  }

  // choose(f)가 돌려준 말로 바꾼다. null이면 그대로 둔다.
  const defaultChoice = (f) => (f.ask ? null : f.options[0]);
  function fix(text, choose = defaultChoice) {
    let out = '', at = 0;
    for (const f of findTerms(text)) {
      const pick = choose(f);
      out += text.slice(at, f.start) + (pick == null ? f.text : pick);
      at = f.end;
    }
    return out + text.slice(at);
  }

  return { check, fix, attachJosa, conjugate, defaultChoice, DEFAULT_MAX, TERMS, SOURCES };
});
