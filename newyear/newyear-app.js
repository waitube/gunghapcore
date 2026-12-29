/* ============================================================
   newyear-app.js — 심명 신년운세 화면 (입력 → 무료 미리보기 → 결제 → 결과지 → 카드 저장·공유)
   ============================================================ */
(function () {
  const $ = id => document.getElementById(id);
  const GC = window.GUNGHAP_CONFIG || {};
  const CFG = window.NEWYEAR_CONFIG;
  const T = window.SINNYEON, NY = window.NewYearCore, CARD = window.NewYearCard;
  const now = new Date();
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const won = n => Number(n).toLocaleString('ko-KR') + '원';
  const track = (n, p) => { try { window.gcTrack && gcTrack(n, p); } catch (e) {} };
  const SITE = CFG.siteUrl;
  const API = (GC.apiBase || '').replace(/\/+$/, '');
  const PAY_ON = !!(CFG.payEnabled && API && GC.tossClientKey);
  const IS_DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  /* 그림(선택): 설정에 없거나 불러오지 못하면 그림 없는 화면 그대로 둡니다 */
  const IMG = CFG.images || {};
  function putArt(box, file) {
    if (!box || !file) return;
    const im = new Image(); im.className = 'art'; im.alt = '';
    im.onload = () => { if (box.querySelector('.art')) return; box.prepend(im); box.classList.add('has-art'); };
    im.src = 'img/' + file;
  }

  /* ---------------- 입력 화면 ---------------- */
  const st = { cal: 'solar', gender: 'F', target: 'student', picked: [] };
  const opt = (v, t) => `<option value="${v}">${t}</option>`;
  function fillSelects() {
    let h = opt('', '년도'); for (let y = now.getFullYear(); y >= 1930; y--) h += opt(y, y + '년'); $('fY').innerHTML = h;
    h = opt('', '월'); for (let m = 1; m <= 12; m++) h += opt(m, m + '월'); $('fM').innerHTML = h;
    fillDays();
    h = opt('', '시'); for (let i = 0; i < 24; i++) h += opt(i, (i < 12 ? '오전 ' : '오후 ') + (i % 12 === 0 ? 12 : i % 12) + '시'); $('fH').innerHTML = h;
    h = ''; for (let i = 0; i < 60; i++) h += opt(i, String(i).padStart(2, '0') + '분'); $('fMin').innerHTML = h;
    $('pickList').innerHTML = T.FIELDS.map(f => `<button type="button" class="chip" data-f="${f}">${f}</button>`).join('');
    fillYears();
  }
  function fillDays() {
    const y = +$('fY').value || 2000, m = +$('fM').value || 1, cur = $('fD').value;
    const max = st.cal === 'lunar' ? 30 : new Date(y, m, 0).getDate();
    let h = opt('', '일'); for (let d = 1; d <= max; d++) h += opt(d, d + '일'); $('fD').innerHTML = h;
    if (cur && +cur <= max) $('fD').value = cur;
  }
  function fillYears() {
    const by = +$('fY').value || 1900;
    const r = NY.yearRange(by, now, CFG); const cur = $('fYear').value;
    $('fYear').innerHTML = r.list.map(y => {
      const gz = yearName(y);
      const tag = y > r.thisYear ? ' (다음 해)' : y === r.thisYear ? ' (올해)' : ' (지난해 · 결과지 ' + won(CFG.pricePast) + ')';
      return opt(y, `${y}년 ${gz}년${tag}`);
    }).join('');
    $('fYear').value = cur && r.list.includes(+cur) ? cur : r.def;
    $('heroYear').textContent = r.def + '년';
    $('heroEyebrow').textContent = `${r.def} ${NY.yearNameOf(r.def)}`;
    const i = ((r.def - 4) % 60 + 60) % 60;
    $('hero').dataset.han = SajuCore.STEMS_HAN[i % 10] + SajuCore.BRANCHES_HAN[i % 12];
  }
  function yearName(y) { const i = ((y - 4) % 60 + 60) % 60; return SajuCore.STEMS[i % 10] + SajuCore.BRANCHES[i % 12]; }

  function bindForm() {
    document.querySelectorAll('[data-cal]').forEach(b => b.addEventListener('click', () => {
      st.cal = b.dataset.cal; document.querySelectorAll('[data-cal]').forEach(x => x.classList.toggle('on', x === b));
      $('leapWrap').hidden = st.cal !== 'lunar'; fillDays();
    }));
    document.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => {
      st.gender = b.dataset.g; document.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b));
    }));
    document.querySelectorAll('.target').forEach(b => b.addEventListener('click', () => {
      st.target = b.dataset.t;
      document.querySelectorAll('.target').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
      $('pickWrap').hidden = st.target !== 'general';
    }));
    $('pickList').addEventListener('click', e => {
      const b = e.target.closest('.chip'); if (!b) return;
      const f = b.dataset.f, i = st.picked.indexOf(f);
      if (i >= 0) st.picked.splice(i, 1); else if (st.picked.length < 5) st.picked.push(f);
      document.querySelectorAll('#pickList .chip').forEach(x => x.classList.toggle('on', st.picked.includes(x.dataset.f)));
    });
    $('fY').addEventListener('change', () => { fillDays(); fillYears(); });
    $('fM').addEventListener('change', fillDays);
    $('fNoTime').addEventListener('change', () => { $('fH').disabled = $('fMin').disabled = $('fNoTime').checked; });
    $('form').addEventListener('submit', e => { e.preventDefault(); submit(); });
    $('btnBack').addEventListener('click', () => { history.replaceState(null, '', SITE.startsWith(location.origin) ? SITE : location.pathname); show('form'); });
  }

  function lunarToSolar(y, m, d, leap) {
    const L = window.KoreanLunarCalendar ? new window.KoreanLunarCalendar() : null;
    if (!L || !L.setLunarDate(y, m, d, leap)) return null;
    const s = L.getSolarCalendar(); return { y: s.year, m: s.month, d: s.day };
  }
  const p2 = n => String(n).padStart(2, '0');

  function submit() {
    const err = $('formErr'); err.textContent = '';
    let y = +$('fY').value, m = +$('fM').value, d = +$('fD').value;
    if (!y || !m || !d) { err.textContent = '생년월일을 모두 골라 주세요.'; return; }
    if (st.cal === 'lunar') {
      const s = lunarToSolar(y, m, d, $('fLeap').checked);
      if (!s) { err.textContent = '없는 음력 날짜예요. 윤달 여부와 날짜를 확인해 주세요.'; return; }
      ({ y, m, d } = s);
    }
    const noTime = $('fNoTime').checked;
    if (!noTime && $('fH').value === '') { err.textContent = '태어난 시간을 고르거나 "모름"에 체크해 주세요.'; return; }
    if (st.target === 'general' && !st.picked.length) { err.textContent = '보고 싶은 분야를 하나 이상 골라 주세요.'; return; }
    const inp = {
      name: $('fName').value.trim().slice(0, 10), date: `${y}-${p2(m)}-${p2(d)}`,
      time: noTime ? '' : `${p2($('fH').value)}:${p2($('fMin').value)}`, gender: st.gender,
      year: +$('fYear').value, target: st.target, picked: st.picked.slice(),
    };
    const unlocked = IS_DEV && /[?&]dev=full/.test(location.search);
    renderResult(inp, unlocked);
    track('ny_result_view', { year: inp.year, target: inp.target, kind: NY.kindOf(inp.year, now) });
  }

  /* ---------------- 결과 화면 ---------------- */
  let current = null; // { r, inp, kind, unlocked, token }
  function show(v) {
    $('viewForm').hidden = v !== 'form'; $('viewResult').hidden = v !== 'result'; $('viewBad').hidden = v !== 'bad'; $('viewAdmin').hidden = v !== 'admin';
    window.scrollTo(0, 0);
  }

  function renderResult(inp, unlocked, token) {
    const r = NY.analyze(inp), kind = NY.kindOf(inp.year, now);
    current = { r, inp, kind, unlocked, token };
    const tg = T.TARGETS[inp.target].label;
    const H = [];
    H.push(`<section class="r-head" data-han="${esc(r.gzHan)}">
      <p class="r-year">${inp.name ? esc(inp.name) + '님의 ' : ''}${r.year} ${esc(r.yearName)} · ${esc(tg)}</p>
      <p class="r-gz">${esc(r.gz)}년 <span style="font-size:.5em;color:var(--ink-3)">${esc(r.gzHan)}</span></p>
      <span class="badge ${r.verdict}">${esc(r.verdictLabel)}</span>
      <span class="badge-sub">${esc(r.verdictSub)}</span>
      <p class="r-god">올해 켜지는 뇌 시스템<br><b>${esc(r.system.icon)} ${esc(r.system.name)}</b> <span class="note">(${esc(r.system.chem)} 비유)</span></p>
      <div class="kw">${r.keywords.slice(0, unlocked ? 3 : 1).map(k => `<span>${esc(k)}</span>`).join('')}${unlocked ? '' : '<span class="lk">🔒 두 번째</span><span class="lk">🔒 세 번째</span>'}</div>
      <p class="motto">“${esc(r.motto)}”</p>
    </section>`);

    if (!unlocked) {
      if (kind === 'current') {
        H.push(teaseMonths(r), teaseFields(r));
      } else {
        H.push(`<section class="panel"><h2 class="sec-title">${r.year}년 돌아보기</h2><p>${esc(NY.fill(T.PAST_INTRO, { 연도: r.year, 간지: r.gz }))}</p>
          <p class="note">지난해는 결과지에서 총운·분야별 풀이·월별 흐름을 모두 볼 수 있어요.</p></section>`);
      }
      H.push(lockBox(kind, r, inp));
      if (kind === 'current') H.push(shareBox(false));
    } else {
      H.push(`<section class="panel"><h2 class="sec-title">${kind === 'past' ? '그해의 총운' : '올해의 총운'}</h2>
        <p>${esc(r.tierText)}</p><p style="margin-top:10px">${esc(r.total)}</p>
        ${kind === 'past' ? `<p style="margin-top:10px">${esc(r.past)}</p>` : ''}</section>`);
      H.push(`<section class="panel"><h2 class="sec-title">${esc(r.system.icon)} ${esc(r.system.name)}이 켜지는 해</h2>
        <p><b>하는 일</b> · ${esc(r.system.does)}</p><p><b>켜지는 순간</b> · ${esc(r.system.on)}</p><p style="margin-top:8px">${esc(r.hormoneText)}</p>
        <p class="note">${esc(T.SYSTEM_NOTE)}</p></section>`);
      H.push(`<section class="panel"><h2 class="sec-title">분야별 풀이</h2>${r.fields.map(f => `
        <div class="field"><h3>${esc(f.name)}</h3><p>${esc(f.text)}</p>
        ${f.deep ? `<div class="deep"><b>더 자세히 · ${esc(f.name)}</b><p>${esc(f.deep)}</p></div>` : ''}</div>`).join('')}</section>`);
      const g = r.picks.good.map(m => m.solarMonth + '월').join(' · ') || '고르게 흐름';
      const c = r.picks.care.map(m => m.solarMonth + '월').join(' · ') || '크게 없음';
      H.push(`<section class="panel"><h2 class="sec-title">열두 달의 날씨</h2>
        <div class="wx-strip">${r.months.map(m => `<div class="wx ${m.verdict}"><span>${m.weather.icon}</span><b>${m.solarMonth}월</b></div>`).join('')}</div>
        <div class="pickbox"><div><b>☀️ 좋은 달</b><span style="color:var(--good)">${g}</span></div><div><b>☂️ 살필 달</b><span style="color:var(--byeong)">${c}</span></div></div>
        <div class="months">${r.months.map(m => `<div class="mo"><div class="m">${m.solarMonth}월 <span class="wxw">${m.weather.icon} ${esc(m.weather.word)}</span><small>${esc(m.gz)}${m.nextYear ? ' · 다음 해' : ''}</small></div><p>${esc(m.text)}</p></div>`).join('')}</div>
        <p class="note">${esc(T.WEATHER_NOTE)} ${esc(T.MONTH_NOTE)}</p></section>`);
      H.push(shareBox(true));
      if (token) H.push(`<section class="panel paid-link"><h2 class="sec-title">내 결과지 링크</h2>
        <p class="note">이 링크로 언제든 다시 열 수 있어요. 생년월일이 담겨 있으니 다른 사람에게는 위의 "공유하기"를 써 주세요.</p>
        <input id="myLink" readonly value="${esc(SITE + '#r=' + token)}"><button type="button" class="btn-sub" id="copyMy" style="margin-top:8px">링크 복사</button><p class="toast" id="myToast"></p></section>`);
    }
    if (unlocked && token && CFG.dayCards) H.push(giftBox(r, inp));
    H.push(`<p class="note" style="text-align:center;margin:8px 0 0">${esc(T.DISCLAIMER)}</p>
      <p class="note" style="text-align:center">엔진 ${esc(r.engineVersion)} · 4신(용신·희신·병신·약신), 세운·월운은 지지 기준 · 사주 용어로는 세운 지지 ${esc(r.godName)}</p>`);
    $('result').innerHTML = H.join('');
    putArt($('result').querySelector('.r-head'), (IMG.zodiac || {})[r.gz.slice(-1)]);
    bindResult();
    show('result');
  }

  /* 무료 화면: 답은 싣지 않고 궁금한 점만 보여 줍니다. 풀이 글과 달 이름은 결제한 결과지에만 넣습니다. */
  const ASK = {
    학업: '어떤 공부 방법이 나에게 맞을까요?', 진로: '지금 무엇을 준비하면 좋을까요?', 커리어: '나설 때일까요, 다질 때일까요?',
    재물: '돈의 흐름은 어떻게 움직일까요?', 금전: '쓰고 모으는 균형은 어떨까요?', 승진: '내 자리는 어떻게 달라질까요?',
    건강: '어떤 생활 습관이 힘이 될까요?', 관계: '사람들과의 거리는 어떻게 달라질까요?', 가정: '우리 집 분위기는 어떨까요?',
  };
  function teaseMonths(r) {
    const n = {}; r.months.forEach(m => { const k = m.weather.icon; (n[k] = n[k] || { w: m.weather.word, c: 0 }).c++; });
    const order = Object.keys(T.WEATHER).map(v => T.WEATHER[v].icon).filter((k, i, a) => n[k] && a.indexOf(k) === i);
    return `<section class="panel"><h2 class="sec-title">${inp0(r)} 열두 달 날씨</h2>
      <div class="cnt">${order.map(k => `<div><span>${k}</span><b>${n[k].c}달</b><small>${esc(n[k].w)}</small></div>`).join('')}</div>
      <div class="wx-strip">${r.months.map(() => '<div class="wx"><span>❔</span><b>?월</b></div>').join('')}</div>
      <p class="ask">어느 달이 맑고, 어느 달에 우산이 필요할까요?</p></section>`;
  }
  const inp0 = r => r.input.name ? esc(r.input.name) + '님의' : '나의';
  // 첫 분야만 한 줄을 열어 주고, 나머지는 흐린 자리만 보입니다. 흐린 글은 모든 분야가 똑같은 채움 글이라 꺼내 봐도 풀이가 나오지 않습니다.
  const BLUR = '결제하면 이 자리에 나에게 맞춘 풀이가 선명하게 열립니다. 분야마다 올해의 흐름을 자세히 담았어요.';
  function teaseFields(r) {
    return `<section class="panel"><h2 class="sec-title">${r.year}년 분야별 풀이</h2>${r.fields.map((f, i) => i === 0
      ? `<div class="field"><h3>${esc(f.name)} <small class="tag">맛보기</small></h3><p>${esc(f.line)}</p></div>`
      : `<div class="field locked"><h3>${esc(f.name)} <span aria-hidden="true">🔒</span></h3><p class="q">${esc(ASK[f.name] || '올해는 어떻게 흐를까요?')}</p><p class="blur" aria-hidden="true">${BLUR}</p></div>`).join('')}
      <p class="note">흐린 부분은 아래 결과지에서 바로 열려요.</p></section>`;
  }

  /* 결과지 마지막 선물: 태어난 날(일주)에 맞는 그림 카드. 결제한 결과지에만 나옵니다. */
  // 결제 전 화면: 미리 흐리게 만든 작은 그림만 씁니다. 원본은 이 화면에서 불러오지 않습니다.
  const teaser = (r, inp) => !CFG.dayCardsBlur ? '' : `<div class="tease" id="teaseBox"><p class="tease-t">결제하면 <b>${inp.name ? esc(inp.name) + '님만의' : '나만의'} 일주 카드</b>를<br>선물로 드려요</p>
      <div class="tease-pic"><img id="teaseImg" src="${esc(CFG.dayCardsBlur + String(r.dayNo).padStart(2, '0') + '.webp')}" alt="흐리게 보이는 일주 카드"><span>🎁 결제하면 선명하게 열려요</span></div>
      <p class="note">태어난 날에 맞춘 60가지 그림 가운데 한 장이에요. 결과지 끝에서 휴대폰에 저장할 수 있어요.</p></div>`;
  // 원본 그림은 잠긴 파일(.bin)입니다. 결제 서버가 열람키를 확인한 손님에게만 그 한 장을 여는 열쇠를 줍니다.
  //  파일 구성: 앞 256바이트 = 결제 서버만 풀 수 있는 열쇠 봉투, 다음 12바이트 = 초기값, 나머지 = 잠긴 그림
  async function giftUrl(r, token) {
    const res = await fetch(CFG.dayCards + String(r.dayNo).padStart(2, '0') + '.bin');
    if (!res.ok) throw new Error('card file');
    const f = new Uint8Array(await res.arrayBuffer()), dot = token.lastIndexOf('.');
    const d = await api('/card', { code: await NY.orderHash(token.slice(0, dot)), key: token.slice(dot + 1), w: btoa(String.fromCharCode(...f.subarray(0, 256))) });
    const k = await crypto.subtle.importKey('raw', Uint8Array.from(atob(d.k), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
    return URL.createObjectURL(new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: f.subarray(256, 268) }, k, f.subarray(268))], { type: 'image/webp' }));
  }
  async function loadGift() {
    const { r, token } = current, img = $('giftImg'), t = $('giftToast');
    $('giftSave').hidden = img.hidden = $('giftRetry').hidden = true; t.textContent = '카드를 가져오고 있어요.';
    try {
      const u = await giftUrl(r, token);
      if (!img.isConnected) return;
      img.src = u; await img.decode(); t.textContent = ''; $('giftSave').hidden = img.hidden = false;
      if (/[?&]card=1/.test(location.search)) $('giftBox').scrollIntoView({ block: 'center' });
    } catch (e) {
      if (!img.isConnected) return;
      t.textContent = '카드를 가져오지 못했어요. 아래 단추를 다시 눌러 주세요.'; $('giftRetry').hidden = false;
    }
  }
  function giftBox(r, inp) {
    return `<section class="panel gift" id="giftBox"><h2 class="sec-title" style="justify-content:center">🎁 선물 · 내 일주 카드</h2>
      <p>${inp.name ? esc(inp.name) + '님이' : '내가'} 태어난 날의 기운인 <b>${esc(r.dayGz)}(${esc(r.dayGzHan)}) 일주</b>를 그림에 담은 선물이에요.</p>
      <img id="giftImg" hidden alt="${esc(r.dayGz)}일주 그림 카드">
      <button type="button" class="btn-main" id="giftSave" hidden>일주 카드 저장하기</button>
      <button type="button" class="btn-sub" id="giftRetry" hidden>카드 다시 가져오기</button>
      <button type="button" class="btn-sub" id="giftLink" hidden>링크 복사하기</button>
      <p class="toast" id="giftToast"></p><p class="note">AI로 그린 그림입니다.</p></section>`;
  }
  // 저장용 그림: 카드 아래에 이름과 사이트 주소를 작게 넣습니다. 생년월일은 들어가지 않습니다.
  async function giftBlob() {
    const { r, inp } = current, img = $('giftImg');
    await img.decode();
    await document.fonts.ready;
    const w = img.naturalWidth, h = img.naturalHeight, foot = Math.round(w * .17), c = document.createElement('canvas');
    c.width = w; c.height = h + foot;
    const x = c.getContext('2d');
    x.fillStyle = '#11182B'; x.fillRect(0, 0, w, h + foot);
    x.drawImage(img, 0, 0, w, h);
    x.textAlign = 'center'; x.fillStyle = '#F4F6FF'; x.font = `700 ${Math.round(w * .042)}px 'Noto Sans KR',sans-serif`;
    x.fillText(`${inp.name ? inp.name + '님의 ' : ''}${r.year}년 나의 카드 · ${r.dayGz}`, w / 2, h + foot * .45);
    x.fillStyle = '#8F97BC'; x.font = `400 ${Math.round(w * .03)}px 'Noto Sans KR',sans-serif`;
    x.fillText('gunghapcore.kr', w / 2, h + foot * .8);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
  }

  function shareBox(full) {
    return `<section class="panel share-box"><h2 class="sec-title" style="justify-content:center">${full ? '운세 카드 (전체)' : '운세 카드'}</h2>
      <p>${full ? '분야별 한 줄과 좋은 달까지 담은 카드예요.' : '올해의 이름과 한마디를 담은 카드예요.'} 생년월일은 들어가지 않아요.</p>
      <button type="button" class="btn-main" data-card="${full ? 'full' : 'free'}">운세 카드 만들기</button>
      <div class="btn-row"><button type="button" class="btn-sub" id="btnShare">공유하기</button><button type="button" class="btn-sub" id="btnKakao">카카오톡</button></div>
      <p class="toast" id="shareToast"></p></section>`;
  }

  function lockBox(kind, r, inp) {
    const price = NY.priceOf(kind, CFG);
    const items = kind === 'past'
      ? ['그해의 총운과 돌아보기', '분야별 풀이 + 중심 분야 "더 자세히"', '월별 흐름 12개월', '폰 저장용 전체 카드', ...(CFG.dayCards ? ['내 일주 그림 카드 선물'] : [])]
      : ['올해의 총운과 12운성 세기', '분야별 풀이 + 중심 분야 "더 자세히"', '월별 흐름 12개월, 좋은 달·살필 달', '폰 저장용 전체 카드', ...(CFG.dayCards ? ['내 일주 그림 카드 선물'] : [])];
    const bank = GC.bank || {};
    // 계좌이체 + 관리자 해제코드 (궁합코어와 같은 순서: 입금 → 신청 코드 보내기 → 결과지 링크 받기)
    const transfer = `
      <ol class="steps">
        <li><b>${esc(bank.name || '')} ${esc(bank.account || '')}</b> (예금주 ${esc(bank.holder || '')})로 <b>${won(price)}</b>을 보내 주세요.</li>
        <li>아래 <b>신청 코드</b>를 복사해 주세요.</li>
        <li>카카오톡으로 <b>신청 코드와 입금자 이름</b>을 보내 주세요.</li>
        <li>입금을 확인하면 <b>내 결과지 링크</b>를 보내 드려요.</li>
      </ol>
      <textarea id="orderCode" class="code" rows="3" readonly></textarea>
      <div class="btn-row"><button type="button" class="btn-sub" id="copyCode">신청 코드 복사</button>
        ${GC.kakaoUrl ? `<a class="btn-sub" href="${esc(GC.kakaoUrl)}" target="_blank" rel="noopener">카카오톡 보내기</a>` : ''}</div>
      <p class="toast" id="codeToast"></p>
      <p class="note">신청 코드에는 입력한 생년월일시가 담겨 있어요. 결과지를 만드는 데만 쓰고 보관하지 않아요. 결과지 링크를 받기 전에는 전액 환불해 드려요.</p>`;
    const agree = `<label class="agree"><input type="checkbox" id="payAgree"><span>결과지는 결제 즉시 열리는 디지털 콘텐츠로, 열람 후에는 전자상거래법 제17조 제2항에 따라 청약철회가 제한됨을 확인했어요. 입력 실수로 결과가 잘못 나왔다면 1회 다시 만들어 드려요.</span></label>`;
    const pay = PAY_ON
      ? `${agree}<button type="button" class="btn-main" id="btnPay">${won(price)} 카드로 결제하고 바로 보기</button>
         ${(CFG.adminPublicKeys || []).length ? `<details class="alt-pay"><summary>계좌이체로 신청하기</summary>${transfer}</details>` : ''}`
      : transfer;
    return `<section class="panel lock"><h2 class="sec-title" style="justify-content:center">${kind === 'past' ? r.year + '년 돌아보기 결과지' : r.year + '년 결과지 전체 보기'}</h2>
      ${NY.onSale(kind, CFG) ? `<p class="sale">${esc(CFG.saleHook.replace('{year}', r.year))}</p>` : ''}<p class="price">${won(price)}</p>${NY.onSale(kind, CFG) ? `<p class="sale-note">${esc(CFG.saleNote)}</p>` : ''}<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>${teaser(r, inp)}${pay}<p class="note" id="payNote"></p></section>`;
  }

  /* ---------------- 카드·공유 ---------------- */
  let cardBlob = null;
  function bindResult() {
    document.querySelectorAll('[data-card]').forEach(b => b.addEventListener('click', () => openCard(b.dataset.card === 'full')));
    const s = $('btnShare'); if (s) s.addEventListener('click', shareCard);
    const k = $('btnKakao'); if (k) k.addEventListener('click', shareKakao);
    const p = $('btnPay'); if (p) p.addEventListener('click', pay);
    const ti = $('teaseImg'); if (ti) ti.addEventListener('error', () => { $('teaseBox').hidden = true; });
    const gr = $('giftRetry'); if (gr) { gr.addEventListener('click', loadGift); loadGift(); }
    const gs = $('giftSave'); if (gs) gs.addEventListener('click', async () => {
      gs.disabled = true; $('giftToast').textContent = '';
      try { await saveGift(); }
      catch (e) { $('giftToast').textContent = '저장하지 못했어요. 그림을 길게 눌러 저장해 주세요.'; }
      finally { gs.disabled = false; }
    });
    const gl = $('giftLink'); if (gl) gl.addEventListener('click', () => copy(outUrl(true), $('giftToast')));
    const c = $('copyMy'); if (c) c.addEventListener('click', () => copy($('myLink').value, $('myToast')));
    const oc = $('orderCode');
    if (oc) {
      oc.value = NY.encodeOrder(current.inp);
      $('copyCode').addEventListener('click', () => { copy(oc.value, $('codeToast')); track('ny_order_code_copy', { kind: current.kind }); });
    }
  }
  async function makeCard(full) {
    const cv = await CARD.draw(current.r, { full: full && current.unlocked });
    cardBlob = await CARD.toBlob(cv); return cv;
  }
  async function openCard(full) {
    const cv = await makeCard(full);
    $('cardImg').src = cv.toDataURL('image/png');
    $('cardToast').textContent = ''; $('cardLink').hidden = true;
    $('cardModal').hidden = false;
    track('ny_card_open', { full: !!full });
  }
  function fileName() { return `심명신년운세_${current.r.year}.png`; }
  function shareText() {
    const r = current.r;
    return `나의 ${r.year} ${r.yearName}는 '${r.verdictLabel}' · ${r.system.name}이 켜지는 해\n“${r.motto}”\n내 신년운세도 무료로 보기 → ${SITE}`;
  }
  async function shareCard() {
    const toast = $('shareToast');
    try {
      if (!cardBlob) await makeCard(current.unlocked);
      const file = new File([cardBlob], fileName(), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText() });
      } else if (navigator.share) {
        await navigator.share({ title: '심명 신년운세', text: shareText(), url: SITE });
      } else {
        await copy(shareText(), toast); return;
      }
      track('share_click', { method: 'web_share', service: 'newyear' });
    } catch (e) { if (e && e.name !== 'AbortError') toast.textContent = '공유하지 못했어요. 카드를 저장한 뒤 직접 보내 주세요.'; }
  }
  function loadScript(src) {
    return new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = () => no(new Error('불러오지 못했어요')); document.head.appendChild(el); });
  }
  async function shareKakao() {
    const toast = $('shareToast'), r = current.r;
    try {
      if (!GC.kakaoJsKey) throw new Error('no key');
      await loadScript('https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js');
      if (!Kakao.isInitialized()) Kakao.init(GC.kakaoJsKey);
      Kakao.Share.sendDefault({
        objectType: 'feed',
        content: {
          title: `나의 ${r.year} ${r.yearName}는 '${r.verdictLabel}'`,
          description: `${r.system.name}이 켜지는 해 · “${r.motto}”`,
          imageUrl: 'https://gunghapcore.kr/newyear/og-newyear.png',
          link: { mobileWebUrl: SITE, webUrl: SITE },
        },
        buttons: [{ title: '내 신년운세 보기', link: { mobileWebUrl: SITE, webUrl: SITE } }],
      });
      track('share_click', { method: 'kakao', service: 'newyear' });
    } catch (e) { await copy(shareText(), toast); }
  }
  async function copy(t, toast) {
    try { await navigator.clipboard.writeText(t); toast.textContent = '복사했어요. 원하는 곳에 붙여 넣어 주세요.'; }
    catch (e) { toast.textContent = '복사하지 못했어요. 길게 눌러 직접 복사해 주세요.'; }
  }
  /* 그림 저장: 화면마다 되는 방법이 다릅니다.
     · 카카오톡·인스타그램 같은 앱 안 화면은 저장이 막혀 있어, 결제한 결과지를 인터넷 앱으로 다시 엽니다.
     · 아이폰은 공유 창에 "이미지 저장"이 있고, 안드로이드 공유 창에는 없어서 바로 내려받습니다. */
  const UA = navigator.userAgent, ANDROID = /Android/i.test(UA), IOS = /iPhone|iPad|iPod/i.test(UA), KAKAO = /KAKAOTALK/i.test(UA);
  const IN_APP = KAKAO || /; wv\)|Instagram|Barcelona|FBAN|FBAV|NAVER\(inapp|DaumApps|\bLine\//i.test(UA);
  // 인터넷 앱에서 같은 결과를 다시 여는 주소. 생년월일은 # 뒤에만 있어 서버로 가지 않습니다.
  const outUrl = card => SITE + (card ? '?card=1' : '') + (current.token ? '#r=' + current.token : '#f=' + NY.encodeOrder(current.inp));
  function openOutside(url) {
    if (KAKAO) location.href = 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
    else if (ANDROID) location.href = url.replace(/^https:/, 'intent:') + '#Intent;scheme=https;action=android.intent.action.VIEW;end';
  }
  async function saveImage(blob, name) {
    if (IOS) {
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return 'share'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
      }
    }
    const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
    return 'download';
  }
  async function saveCard(getBlob, name, t, link, isGift) {
    if (IN_APP && ANDROID) {
      t.textContent = '이 앱 안에서는 저장이 막혀 있어서 인터넷 앱으로 열어 드려요. 열린 화면에서 저장 단추를 한 번 더 눌러 주세요. 열리지 않으면 링크를 복사해 크롬에 붙여 넣어 주세요.';
      link.hidden = false; track('ny_card_outside', { gift: isGift }); openOutside(outUrl(isGift)); return;
    }
    const how = await saveImage(await getBlob(), name);
    if (how === 'download') t.textContent = window.top !== window ? '이 화면에서는 저장이 막혀 있을 수 있어요. 크롬 같은 인터넷 앱에서 열어 저장해 주세요.'
      : ANDROID ? '카드를 내려받았어요. 갤러리나 "내 파일"의 다운로드 폴더에서 볼 수 있어요.' : '카드를 내려받았어요.';
    if (how !== 'cancel') track(isGift ? 'ny_gift_save' : 'ny_card_save', {});
  }
  const saveGift = () => saveCard(giftBlob, `mycard-${current.r.year}-${String(current.r.dayNo).padStart(2, '0')}.png`, $('giftToast'), $('giftLink'), true);
  function bindModal() {
    $('cardLink').addEventListener('click', () => copy(outUrl(false), $('cardToast')));
    $('cardClose').addEventListener('click', () => { $('cardModal').hidden = true; });
    $('cardModal').addEventListener('click', e => { if (e.target === $('cardModal')) $('cardModal').hidden = true; });
    $('cardSave').addEventListener('click', async () => {
      if (!cardBlob) return;
      await saveCard(async () => cardBlob, `newyear-${current.r.year}.png`, $('cardToast'), $('cardLink'), false);
    });
  }

  /* ---------------- 결제 (궁합코어 결제 서버 재사용) ----------------
     서버에 보내는 것은 주문 해시값뿐. 생년월일은 휴대폰 안(sessionStorage, 링크 # 뒤)에만 있음. */
  async function api(path, body) {
    const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.message || '요청을 처리하지 못했습니다.'); e.data = d; throw e; }
    return d;
  }
  async function pay() {
    const note = $('payNote'), btn = $('btnPay');
    if (!$('payAgree').checked) { note.textContent = '결제 전에 위 안내에 체크해 주세요.'; return; }
    btn.disabled = true;
    try {
      const code = NY.encodeOrder(current.inp), hash = await NY.orderHash(code);
      sessionStorage.setItem('ny_pending', code);
      track('pay_click', { service: 'newyear', kind: current.kind });
      const o = await api('/order', { product: 'newyear', code: hash, kind: current.kind, year: current.inp.year });
      await loadScript('https://js.tosspayments.com/v2/standard');
      const payment = window.TossPayments(GC.tossClientKey).payment({ customerKey: window.TossPayments.ANONYMOUS });
      await payment.requestPayment({ method: 'CARD', amount: { currency: 'KRW', value: o.amount }, orderId: o.orderId, orderName: o.orderName,
        successUrl: SITE + '?pay=ok', failUrl: SITE + '?pay=fail' });
    } catch (e) {
      const code = e && (e.code || (e.data && e.data.error));
      note.textContent = code === 'USER_CANCEL' ? '결제를 취소했어요. 다시 누르면 이어서 결제할 수 있어요.' : `결제를 시작하지 못했어요. ${e.message || ''}`;
    } finally { btn.disabled = false; }
  }
  async function handlePayReturn(q) {
    if (q.get('pay') === 'fail') { show('bad'); $('viewBad').querySelector('h2').textContent = '결제가 완료되지 않았어요'; $('viewBad').querySelector('p').textContent = '결제가 취소되었거나 실패했어요. 돈은 빠져나가지 않았으니 안심하세요.'; return; }
    const code = sessionStorage.getItem('ny_pending');
    try {
      if (!code) throw new Error('결제 정보를 찾지 못했어요.');
      const d = await api('/confirm', { paymentKey: q.get('paymentKey'), orderId: q.get('orderId'), amount: Number(q.get('amount')) });
      const key = d.key || String(d.token || '').split('.').pop();
      const token = code + '.' + key;
      sessionStorage.removeItem('ny_pending');
      saveMine(token);
      track('purchase', { currency: 'KRW', value: Number(q.get('amount')) || 0, transaction_id: q.get('orderId') });
      history.replaceState(null, '', SITE + '#r=' + token);
      renderResult(NY.decodeOrder(code), true, token);
    } catch (e) {
      show('bad');
      $('viewBad').querySelector('p').innerHTML = `${esc(e.message || '')}<br>결제가 되었는데 결과지가 열리지 않았다면 주문번호와 함께 카카오톡으로 알려 주세요.<br><b>주문번호 ${esc(q.get('orderId') || '-')}</b>`;
    }
  }
  async function openToken(token) {
    const dot = token.lastIndexOf('.'); const code = token.slice(0, dot), key = token.slice(dot + 1);
    const inp = NY.decodeOrder(code);
    if (!inp || !key) return show('bad');
    try {
      // s1… = 관리자 서명(계좌이체), 그 밖 = 결제 서버 열람키(카드 결제)
      const ok = key.startsWith('s1') ? await SIG.verify(code, key) : (await api('/verify', { code: await NY.orderHash(code), key })).ok === true;
      if (!ok) return show('bad');
      renderResult(inp, true, token);
    } catch (e) { show('bad'); }
  }
  /* ---------------- 관리자 해제코드 (서버 없이 안전하게) ----------------
     · 대표님 기기에서 "관리자 열쇠"(비밀 열쇠 + 공개 열쇠 한 쌍)를 만든다.
     · 비밀 열쇠는 관리자 비밀번호로 암호화해 그 기기에만 저장(백업 파일로 다른 기기에 옮길 수 있음). 사이트·서버로 보내지 않는다.
     · 공개 열쇠는 newyear-config.js 의 adminPublicKeys 에 넣는다(공개돼도 안전 — 서명을 '확인'만 할 수 있고 '만들' 수는 없음).
     · 결과지 링크 = 신청 코드 + 비밀 열쇠로 만든 서명. 손님 화면은 공개 열쇠로 서명이 맞는지만 확인한다. */
  const SIG = (() => {
    const subtle = crypto.subtle, enc = new TextEncoder(), STORE = 'ny_admin_key';
    const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
    const EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', hash: 'SHA-256' };
    const msg = code => enc.encode('newyear|' + code);
    async function pinKey(pin, salt) {
      const base = await subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
      return subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }
    async function create(pin) {
      const kp = await subtle.generateKey(EC, true, ['sign', 'verify']);
      const priv = await subtle.exportKey('jwk', kp.privateKey);
      const pub = priv.x + '.' + priv.y;
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, await pinKey(pin, salt), enc.encode(JSON.stringify(priv)));
      const box = { v: 1, pub, salt: b64u(salt), iv: b64u(iv), ct: b64u(ct) };
      localStorage.setItem(STORE, JSON.stringify(box));
      return box;
    }
    const saved = () => { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; } };
    async function unlock(pin, box) {
      const k = await pinKey(pin, unb64u(box.salt));
      const jwk = JSON.parse(new TextDecoder().decode(await subtle.decrypt({ name: 'AES-GCM', iv: unb64u(box.iv) }, k, unb64u(box.ct))));
      return subtle.importKey('jwk', jwk, EC, false, ['sign']);
    }
    async function sign(privKey, code) { return 's1' + b64u(await subtle.sign(SIGN, privKey, msg(code))); }
    async function verify(code, key) {
      const sig = unb64u(key.slice(2));
      for (const p of (CFG.adminPublicKeys || [])) {
        const [x, y] = String(p).split('.'); if (!x || !y) continue;
        try {
          const pk = await subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x, y, ext: true }, EC, false, ['verify']);
          if (await subtle.verify(SIGN, pk, sig, msg(code))) return true;
        } catch (e) {}
      }
      return false;
    }
    return { create, saved, unlock, sign, verify, STORE };
  })();

  function showAdmin() {
    const box = SIG.saved();
    const registered = box && (CFG.adminPublicKeys || []).includes(box.pub);
    show('admin');
    $('viewAdmin').innerHTML = `<section class="panel"><h2>관리자 · 해제코드 발급</h2>
      <p class="note">계좌이체 입금을 확인한 뒤, 손님이 보낸 신청 코드로 결과지 링크를 만들어요. 이 화면의 열쇠는 이 기기에만 있어요.</p></section>
      <section class="panel" id="admLock">
        ${box ? `<label class="lab" for="admPin">관리자 비밀번호</label><input id="admPin" type="password" autocomplete="current-password">
          <button type="button" class="btn-main" id="admOpen" style="margin-top:10px">열기</button>
          ${registered ? '' : `<p class="err" style="margin-top:10px">이 기기의 공개 열쇠가 아직 설정 파일에 없어요. 아래 값을 newyear-config.js 의 adminPublicKeys 에 넣어야 손님 화면에서 링크가 열려요.</p><textarea class="code" rows="3" readonly>${esc(box.pub)}</textarea>`}
          <details class="alt-pay"><summary>열쇠 백업·옮기기</summary>
            <p class="note">백업 파일은 비밀번호로 잠겨 있어요. 다른 기기(노트북·데스크톱)에서 "백업 불러오기"로 같은 열쇠를 쓸 수 있어요. 파일과 비밀번호를 함께 남에게 주지 마세요.</p>
            <div class="btn-row"><button type="button" class="btn-sub" id="admBackup">백업 파일 저장</button><label class="btn-sub">백업 불러오기<input type="file" id="admImport" accept=".json,application/json" hidden></label></div>
          </details>`
        : `<p>이 기기에 관리자 열쇠가 없어요. 처음 한 번만 만들면 돼요.</p>
          <label class="lab" for="admNewPin" style="margin-top:10px">새 관리자 비밀번호(6자 이상)</label><input id="admNewPin" type="password" autocomplete="new-password">
          <button type="button" class="btn-main" id="admCreate" style="margin-top:10px">관리자 열쇠 만들기</button>
          <div class="btn-row"><label class="btn-sub" style="grid-column:1/-1">다른 기기의 백업 불러오기<input type="file" id="admImport" accept=".json,application/json" hidden></label></div>`}
        <p class="err" id="admErr"></p>
      </section>
      <section class="panel" id="admBody" hidden>
        <label class="lab" for="admCode">손님이 보낸 신청 코드</label>
        <textarea id="admCode" class="code" rows="4" placeholder="카카오톡으로 받은 신청 코드를 그대로 붙여 넣으세요"></textarea>
        <button type="button" class="btn-main" id="admMake" style="margin-top:10px">결과지 링크 만들기</button>
        <div id="admOut"></div>
      </section>`;
    let priv = null;
    const err = t => { $('admErr').textContent = t || ''; };
    const imp = $('admImport');
    if (imp) imp.addEventListener('change', async () => {
      try { const b = JSON.parse(await imp.files[0].text()); if (!b || b.v !== 1 || !b.ct) throw 0; localStorage.setItem(SIG.STORE, JSON.stringify(b)); showAdmin(); }
      catch (e) { err('백업 파일을 읽지 못했어요.'); }
    });
    if (!box) {
      $('admCreate').addEventListener('click', async () => {
        const pin = $('admNewPin').value;
        if (pin.length < 6) return err('비밀번호는 6자 이상으로 정해 주세요.');
        await SIG.create(pin); showAdmin();
      });
      return;
    }
    $('admBackup').addEventListener('click', () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(box)], { type: 'application/json' }));
      a.download = '심명신년운세_관리자열쇠_백업.json'; document.body.appendChild(a); a.click(); a.remove();
    });
    const open = async () => {
      try { priv = await SIG.unlock($('admPin').value, box); err(); $('admLock').hidden = true; $('admBody').hidden = false; }
      catch (e) { err('비밀번호가 맞지 않아요.'); }
    };
    $('admOpen').addEventListener('click', open);
    $('admPin').addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
    $('admMake').addEventListener('click', async () => {
      const code = $('admCode').value.replace(/\s+/g, ''), out = $('admOut');
      const o = NY.decodeOrder(code);
      if (!o) { out.innerHTML = '<p class="err">신청 코드를 읽을 수 없어요. 손님이 보낸 코드 전체를 붙여 넣었는지 확인해 주세요.</p>'; return; }
      const token = code + '.' + await SIG.sign(priv, code);
      const link = SITE + '#r=' + token;
      const kind = NY.kindOf(o.year, now), tg = T.TARGETS[o.target].label;
      const who = o.name ? o.name + '님' : '고객님';
      const m = `안녕하세요, 심명 신년운세입니다. 입금 확인되었습니다.\n${who}의 ${o.year}년(${tg}) ${kind === 'past' ? '돌아보기 ' : ''}결과지를 보내 드립니다.\n${link}\n링크는 기간 제한 없이 다시 열어 보실 수 있어요. 생년월일이 담긴 링크이니 다른 분께는 결과지 화면의 "공유하기"를 이용해 주세요.`;
      out.innerHTML = `<p style="margin-top:12px"><b>주문 확인</b><br>${esc(who)} · 양력 ${esc(o.date)} ${o.time ? esc(o.time) : '(시간 모름)'} · ${o.gender === 'F' ? '여성' : '남성'}<br>${o.year}년 · ${esc(tg)}${o.target === 'general' ? ' (' + esc(o.picked.join('·')) + ')' : ''} · ${won(NY.priceOf(kind, CFG))}</p>
        <label class="lab" for="admMsg" style="margin-top:10px">손님에게 보낼 메시지</label><textarea id="admMsg" class="code" rows="7" readonly>${esc(m)}</textarea>
        <div class="btn-row"><button type="button" class="btn-sub" id="admCopy">메시지 복사</button><a class="btn-sub" href="${esc(link)}" target="_blank" rel="noopener">결과지 미리 열기</a></div>
        <p class="toast" id="admToast"></p>`;
      $('admCopy').addEventListener('click', () => copy(m, $('admToast')));
    });
  }

  function saveMine(token) { try { const k = 'ny_my'; const l = JSON.parse(localStorage.getItem(k) || '[]').filter(x => x !== token); l.unshift(token); localStorage.setItem(k, JSON.stringify(l.slice(0, 10))); } catch (e) {} }

  /* ---------------- 바닥글 ---------------- */
  function footer() {
    const b = GC.business || {};
    $('foot').innerHTML = `${esc(CFG.serviceName)}은 와이튜브가 운영하는 궁합코어의 서비스입니다.<br>
      상호 ${esc(b.name || '')} · 대표 ${esc(b.ceo || '')} · 사업자등록번호 ${esc(b.regNo || '')} · 통신판매업 ${esc(b.mailOrderNo || '')}<br>
      ${esc(b.address || '')} · ${esc(b.phone || '')} · ${esc(b.email || '')}<br>
      상담 문의 010-9704-3342 · <a href="../classic.html#terms">이용약관</a> · <a href="../classic.html#privacy">개인정보처리방침</a>`;
    if (GC.kakaoUrl) $('badKakao').href = GC.kakaoUrl;
  }

  /* ---------------- 시작 ---------------- */
  fillSelects(); bindForm(); bindModal(); footer();
  putArt($('hero'), IMG.hero);
  const q = new URLSearchParams(location.search);
  if (q.get('pay') === 'ok' || q.get('pay') === 'fail') handlePayReturn(q);
  else if (location.hash.startsWith('#r=')) openToken(decodeURIComponent(location.hash.slice(3)));
  else if (location.hash.startsWith('#f=')) { // 앱 안 화면에서 넘어온 무료 결과
    const inp = NY.decodeOrder(location.hash.slice(3)); history.replaceState(null, '', location.pathname); if (inp) renderResult(inp, false);
  }
  else if (location.hash === '#admin') showAdmin();
  window.addEventListener('hashchange', () => { if (location.hash === '#admin') showAdmin(); else if (location.hash.startsWith('#r=')) openToken(decodeURIComponent(location.hash.slice(3))); });
})();
