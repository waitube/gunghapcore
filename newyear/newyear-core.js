/* ============================================================
   newyear-core.js — 심명 신년운세 계산·문구 조립 (DOM 없음, 브라우저·Node 공용)
   - 엔진: ../saju-core.js (SajuCore) 를 그대로 사용. 엔진 파일은 고치지 않는다.
   - 세운·월운의 십성·4신 판정은 "지지 기준" (엔진 규칙 ⑥)
   - 4신 판정: 용신·희신 → good / 병신(엔진 변수 gisin) → byeong / 약신(엔진 변수 gusin) → yak / 그 밖 → neutral
   ============================================================ */
(function (root) {
  const SC = root.SajuCore;
  const T = root.SINNYEON;


  function verdictOf(elem, ys) {
    if (elem === ys.yongsin || elem === ys.huisin) return 'good';
    if (elem === ys.gisin) return 'byeong';   // 병신
    if (elem === ys.gusin) return 'yak';      // 약신
    return 'neutral';
  }

  function ganzhiOfYear(year) {
    const idx = ((year - 4) % 60 + 60) % 60;
    return { stem: idx % 10, branch: idx % 12 };
  }

  // 그해 12개월(절기 기준, 인월=2월 ~ 축월=다음 해 1월)
  function monthsOf(year, saju, ys) {
    const yg = ganzhiOfYear(year);
    const base = [2, 4, 6, 8, 0][yg.stem % 5]; // 갑기년 병인월 … (엔진과 같은 식)
    const out = [];
    for (let i = 0; i < 12; i++) {
      const branch = (2 + i) % 12;
      const stem = (base + i) % 10;
      const elem = SC.BRANCH_ELEM[branch];
      const god = SC.tenGod10(saju.day.stem, elem, branch % 2 === 0);
      const solarMonth = ((i + 1) % 12) + 1; // 인월→2월 … 자월→12월, 축월→1월(다음 해)
      out.push({
        index: i, solarMonth, nextYear: i === 11,
        gz: SC.STEMS[stem] + SC.BRANCHES[branch], gzHan: SC.STEMS_HAN[stem] + SC.BRANCHES_HAN[branch],
        elem, god, verdict: verdictOf(elem, ys), tier: tierOf(saju.day.stem, branch),
      });
    }
    return out;
  }
  const STAGE_TIER = { 장생: '강', 관대: '강', 건록: '강', 제왕: '강', 목욕: '보통', 쇠: '보통', 병: '보통', 사: '약', 묘: '약', 절: '약', 태: '약', 양: '약' };
  function tierOf(dayStem, branch) { return STAGE_TIER[SC.twelveStage(dayStem, branch)] || '보통'; }

  // 좋은 달 2개, 살필 달 2개
  const RANK = { good: 3, yak: 2, neutral: 1, byeong: 0 };
  const TIER_RANK = { 강: 2, 보통: 1, 약: 0 };
  function pickMonths(months) {
    const good = months.filter(m => m.verdict === 'good' || m.verdict === 'yak')
      .sort((a, b) => RANK[b.verdict] - RANK[a.verdict] || TIER_RANK[b.tier] - TIER_RANK[a.tier] || a.index - b.index).slice(0, 2);
    const care = months.filter(m => m.verdict === 'byeong')
      .sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier] || a.index - b.index).slice(0, 2);
    return { good: good.sort((a, b) => a.index - b.index), care: care.sort((a, b) => a.index - b.index) };
  }

  // 예: 2027 → '붉은 양의 해'
  function yearNameOf(year) { const g = ganzhiOfYear(year); return `${T.YEAR_COLOR[SC.STEM_ELEM[g.stem]]} ${T.ZODIAC[g.branch]}의 해`; }

  function fill(s, map) { return String(s).replace(/\{([^}]+)\}/g, (m, k) => (k in map ? map[k] : m)); }
  function firstSentence(s) { const i = s.indexOf('. '); return i < 0 ? s : s.slice(0, i + 1); }

  // 대상·분야 정리
  function fieldsFor(target, picked) {
    const t = T.TARGETS[target] || T.TARGETS.general;
    if (t.fields) return { fields: t.fields.slice(), focus: t.focus.slice() };
    const p = (picked || []).filter(f => T.FIELDS.includes(f));
    const fields = p.length ? p : ['재물', '건강', '관계'];
    return { fields, focus: fields.slice() };
  }

  /* 사람 입력: { name, date:'YYYY-MM-DD'(양력), time:'HH:MM'|'' , gender:'M'|'F', year, target, picked:[] } */
  function analyze(inp) {
    const [y, m, d] = inp.date.split('-').map(Number);
    const hasTime = !!inp.time;
    const [hh, mm] = hasTime ? inp.time.split(':').map(Number) : [12, 0];
    const saju = SC.computeSaju(y, m, d, hh, mm, hasTime, inp.gender === 'F' ? 'F' : 'M');
    const ys = SC.computeYongsin(saju, hasTime);
    const row = SC.analyzeSewoonFlow(saju, ys, inp.year, 1)[0];
    const yg = ganzhiOfYear(inp.year);
    const verdict = verdictOf(row.branchElem, ys);
    const godName = row.god10;
    const god = T.GODS[godName];
    const yinyang = saju.day.stem % 2 === 0 ? 'yang' : 'yin';
    const { fields, focus } = fieldsFor(inp.target, inp.picked);
    const map = { 연도: inp.year, 간지: row.gzText, 이름: inp.name || '' };
    const fv = verdict === 'yak' ? 'good' : verdict;
    const months = monthsOf(inp.year, saju, ys).map(mo => {
      const g = T.GODS[mo.god];
      const sys = T.SYSTEMS[mo.god];
      return Object.assign(mo, { system: sys.name, weather: T.WEATHER[mo.verdict], text: fill(T.MONTH[mo.verdict], { 시스템: sys.name, k1: g.keywords[0], k2: g.keywords[1] }) });
    });
    return {
      input: inp, engineVersion: SC.ENGINE_VERSION,
      year: inp.year, gz: row.gzText, gzHan: SC.STEMS_HAN[yg.stem] + SC.BRANCHES_HAN[yg.branch],
      // 태어난 날의 간지(일주): 60갑자 순서 1~60. 결과지 마지막 '나의 카드' 그림 번호로 씁니다.
      dayNo: ((6 * saju.day.stem - 5 * saju.day.branch) % 60 + 60) % 60 + 1,
      dayGz: SC.STEMS[saju.day.stem] + SC.BRANCHES[saju.day.branch], dayGzHan: SC.STEMS_HAN[saju.day.stem] + SC.BRANCHES_HAN[saju.day.branch],
      dayStem: SC.STEMS[saju.day.stem], dayStemHan: SC.STEMS_HAN[saju.day.stem], yinyang,
      godName, branchElem: row.branchElem, stage: row.stage, tier: row.tier,
      system: T.SYSTEMS[godName], yearName: yearNameOf(inp.year),
      verdict, verdictLabel: T.VERDICTS[verdict].label, verdictSub: T.VERDICTS[verdict].sub,
      ys: { 용신: ys.yongsin, 희신: ys.huisin, 병신: ys.gisin, 약신: ys.gusin },
      keywords: god.keywords, motto: god.motto,
      hormone: god.hormone, hormoneText: god.hormoneText,
      summary: fill(god.summary, map),
      tierText: T.TIER[yinyang][row.tier],
      total: god.total[verdict],
      past: fill(T.PAST_INTRO, map) + ' ' + god.past[verdict],
      fields: fields.map(f => {
        const fd = god.fields[f];
        return { name: f, focus: focus.includes(f), text: fd[fv], line: firstSentence(fd[fv]), deep: focus.includes(f) ? fd.deep : '' };
      }),
      months, picks: pickMonths(months),
    };
  }

  /* ---------- 연도·가격 ---------- */
  function yearRange(birthYear, now, cfg) {
    const y = now.getFullYear();
    const max = now.getMonth() + 1 >= cfg.openNextYearMonth ? y + 1 : y;
    const min = Math.max(birthYear, y - cfg.pastYears);
    const def = max;
    const list = []; for (let i = max; i >= min; i--) list.push(i);
    return { list, def, thisYear: y };
  }
  function kindOf(year, now) { return year >= now.getFullYear() ? 'current' : 'past'; }
  function onSale(kind, cfg) { return kind !== 'past' && !!cfg.saleEnd && Date.now() < Date.parse(cfg.saleEnd); }
  function priceOf(kind, cfg) { return kind === 'past' ? cfg.pricePast : onSale(kind, cfg) ? cfg.priceSale : cfg.priceCurrent; }

  /* ---------- 결과지 링크(주문 코드) ----------
     생년월일은 링크의 # 뒤(휴대폰 안)에만 있고, 결제 서버에는 그 해시값만 보낸다. */
  function b64e(str) { const b = typeof Buffer !== 'undefined' ? Buffer.from(str, 'utf8').toString('base64') : btoa(String.fromCharCode(...new TextEncoder().encode(str))); return b.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); const pad = s + '==='.slice((s.length + 3) % 4); if (typeof Buffer !== 'undefined') return Buffer.from(pad, 'base64').toString('utf8'); const bin = atob(pad); return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))); }
  function encodeOrder(inp) {
    const o = { v: 1, d: inp.date.replace(/-/g, ''), t: (inp.time || '').replace(':', ''), g: inp.gender, y: inp.year, tg: inp.target };
    if (inp.target === 'general') o.f = inp.picked;
    if (inp.name) o.n = inp.name;
    return b64e(JSON.stringify(o));
  }
  function decodeOrder(code) {
    try {
      const o = JSON.parse(b64d(code));
      if (!o || o.v !== 1 || !/^\d{8}$/.test(o.d)) return null;
      return {
        name: o.n || '', date: `${o.d.slice(0, 4)}-${o.d.slice(4, 6)}-${o.d.slice(6, 8)}`,
        time: o.t ? `${o.t.slice(0, 2)}:${o.t.slice(2, 4)}` : '', gender: o.g === 'F' ? 'F' : 'M',
        year: Number(o.y), target: T.TARGETS[o.tg] ? o.tg : 'general', picked: Array.isArray(o.f) ? o.f : [],
      };
    } catch (e) { return null; }
  }
  async function orderHash(code) {
    const buf = await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode('newyear|' + code));
    return 'ny1-' + Array.from(new Uint8Array(buf)).slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  root.NewYearCore = { analyze, yearRange, kindOf, priceOf, onSale, encodeOrder, decodeOrder, orderHash, fill, firstSentence, verdictOf, monthsOf, yearNameOf };
})(typeof window !== 'undefined' ? window : globalThis);
