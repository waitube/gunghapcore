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
    $('viewForm').hidden = v !== 'form'; $('viewResult').hidden = v !== 'result'; $('viewBad').hidden = v !== 'bad';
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
      <div class="kw">${r.keywords.slice(0, 3).map(k => `<span>${esc(k)}</span>`).join('')}</div>
      <p class="motto">“${esc(r.motto)}”</p>
    </section>`);

    if (!unlocked) {
      if (kind === 'current') {
        H.push(`<section class="panel"><h2 class="sec-title">한 해 요약</h2><p>${esc(r.summary)}</p></section>`);
        H.push(`<section class="panel"><h2 class="sec-title">분야별 한 줄</h2>${r.fields.map(f =>
          `<div class="field"><h3>${esc(f.name)}${f.focus ? ' <small class="tag">중심</small>' : ''}</h3><p>${esc(f.line)}</p></div>`).join('')}</section>`);
        H.push(shareBox(false));
      } else {
        H.push(`<section class="panel"><h2 class="sec-title">${r.year}년 돌아보기</h2><p>${esc(NY.fill(T.PAST_INTRO, { 연도: r.year, 간지: r.gz }))}</p>
          <p class="note">지난해는 결과지에서 총운·분야별 풀이·월별 흐름을 모두 볼 수 있어요.</p></section>`);
      }
      H.push(lockBox(kind, r));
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
    H.push(`<p class="note" style="text-align:center;margin:8px 0 0">${esc(T.DISCLAIMER)}</p>
      <p class="note" style="text-align:center">엔진 ${esc(r.engineVersion)} · 4신(용신·희신·병신·약신), 세운·월운은 지지 기준 · 사주 용어로는 세운 지지 ${esc(r.godName)}</p>`);
    $('result').innerHTML = H.join('');
    bindResult();
    show('result');
  }

  function shareBox(full) {
    return `<section class="panel share-box"><h2 class="sec-title" style="justify-content:center">${full ? '전체 카드' : '공유 카드'}</h2>
      <p>${full ? '분야별 한 줄과 좋은 달까지 담은 카드예요.' : '올해의 기운과 키워드를 담은 카드예요.'} 생년월일은 들어가지 않아요.</p>
      <button type="button" class="btn-main" data-card="${full ? 'full' : 'free'}">카드 만들기</button>
      <div class="btn-row"><button type="button" class="btn-sub" id="btnShare">공유하기</button><button type="button" class="btn-sub" id="btnKakao">카카오톡</button></div>
      <p class="toast" id="shareToast"></p></section>`;
  }

  function lockBox(kind, r) {
    const price = NY.priceOf(kind, CFG);
    const items = kind === 'past'
      ? ['그해의 총운과 돌아보기', '분야별 풀이 + 중심 분야 "더 자세히"', '월별 흐름 12개월', '폰 저장용 전체 카드']
      : ['올해의 총운과 12운성 세기', '분야별 풀이 + 중심 분야 "더 자세히"', '월별 흐름 12개월, 좋은 달·살필 달', '폰 저장용 전체 카드'];
    const pay = PAY_ON
      ? `<label class="agree"><input type="checkbox" id="payAgree"><span>결과지는 결제 즉시 열리는 디지털 콘텐츠로, 열람 후에는 전자상거래법 제17조 제2항에 따라 청약철회가 제한됨을 확인했어요. 입력 실수로 결과가 잘못 나왔다면 1회 다시 만들어 드려요.</span></label>
         <button type="button" class="btn-main" id="btnPay">${won(price)} 결제하고 바로 보기</button>`
      : `<button type="button" class="btn-main" disabled>결제 준비 중이에요</button>
         <p class="note">곧 열려요. 먼저 받아 보고 싶으시면 카카오톡으로 문의해 주세요.</p>
         ${GC.kakaoUrl ? `<a class="btn-sub" style="margin-top:8px" href="${esc(GC.kakaoUrl)}" target="_blank" rel="noopener">카카오톡 문의</a>` : ''}`;
    return `<section class="panel lock"><h2 class="sec-title" style="justify-content:center">${kind === 'past' ? r.year + '년 돌아보기 결과지' : r.year + '년 결과지 전체 보기'}</h2>
      <p class="price">${won(price)}</p><ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>${pay}<p class="note" id="payNote"></p></section>`;
  }

  /* ---------------- 카드·공유 ---------------- */
  let cardBlob = null;
  function bindResult() {
    document.querySelectorAll('[data-card]').forEach(b => b.addEventListener('click', () => openCard(b.dataset.card === 'full')));
    const s = $('btnShare'); if (s) s.addEventListener('click', shareCard);
    const k = $('btnKakao'); if (k) k.addEventListener('click', shareKakao);
    const p = $('btnPay'); if (p) p.addEventListener('click', pay);
    const c = $('copyMy'); if (c) c.addEventListener('click', () => copy($('myLink').value, $('myToast')));
  }
  async function makeCard(full) {
    const cv = await CARD.draw(current.r, { full: full && current.unlocked });
    cardBlob = await CARD.toBlob(cv); return cv;
  }
  async function openCard(full) {
    const cv = await makeCard(full);
    $('cardImg').src = cv.toDataURL('image/png');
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
  function bindModal() {
    $('cardClose').addEventListener('click', () => { $('cardModal').hidden = true; });
    $('cardModal').addEventListener('click', e => { if (e.target === $('cardModal')) $('cardModal').hidden = true; });
    $('cardSave').addEventListener('click', async () => {
      if (!cardBlob) return;
      const file = new File([cardBlob], fileName(), { type: 'image/png' });
      // 휴대폰: 공유 시트의 "이미지 저장"으로 사진첩에 저장 / PC: 파일 내려받기
      if (/Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const a = document.createElement('a'); a.href = URL.createObjectURL(cardBlob); a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
      track('ny_card_save', {});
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
      const ok = (await api('/verify', { code: await NY.orderHash(code), key })).ok === true;
      if (!ok) return show('bad');
      renderResult(inp, true, token);
    } catch (e) { show('bad'); }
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
  const q = new URLSearchParams(location.search);
  if (q.get('pay') === 'ok' || q.get('pay') === 'fail') handlePayReturn(q);
  else if (location.hash.startsWith('#r=')) openToken(decodeURIComponent(location.hash.slice(3)));
})();
