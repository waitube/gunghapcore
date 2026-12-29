/* ============================================================
   newyear-card.js — 폰 저장·공유용 1장 카드 (1080×1920 PNG, 휴대폰 안에서 그림)
   - 무료 카드: 판정·키워드 하나·한마디 (풀이는 싣지 않음)
   - 전체 카드(결제 후): + 분야별 한 줄, 좋은 달·살필 달
   - 생년월일은 넣지 않는다. 이름은 입력했을 때만.
   ============================================================ */
(function (root) {
  const W = 1080, H = 1920;
  const C = {
    paper: '#0A0F24', paper2: '#232A4A', sheet: '#121833', ink: '#F4F6FF', ink2: '#B8BEDA', ink3: '#8D95B8',
    seal: '#39FF14', onSeal: '#051004', line: 'rgba(255,255,255,.14)',
    v: { good: '#39FF14', yak: '#60A5FA', neutral: '#9AA3C7', byeong: '#FF7A59' },
  };
  const SANS = "'Noto Sans KR', sans-serif", SERIF = SANS;

  // 낱말(띄어쓰기) 단위 줄바꿈 — 한 낱말이 너무 길 때만 글자 단위로 자름
  function wrap(ctx, text, maxW, maxLines) {
    const lines = []; let cur = '';
    const fits = t => ctx.measureText(t).width <= maxW;
    for (const word of String(text).split(' ')) {
      const cand = cur ? cur + ' ' + word : word;
      if (fits(cand)) { cur = cand; continue; }
      if (cur) lines.push(cur);
      if (fits(word)) { cur = word; continue; }
      cur = '';
      for (const ch of word) { if (!fits(cur + ch) && cur) { lines.push(cur); cur = ch; } else cur += ch; }
    }
    if (cur) lines.push(cur);
    if (maxLines && lines.length > maxLines) {
      const cut = lines.slice(0, maxLines);
      let last = cut[maxLines - 1];
      while (last && !fits(last + '…')) last = last.slice(0, -1);
      cut[maxLines - 1] = last + '…';
      return cut;
    }
    return lines;
  }
  function text(ctx, s, x, y, font, color, align) {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(s, x, y);
  }
  function para(ctx, s, x, y, maxW, font, lh, color, maxLines, align) {
    ctx.font = font; const ls = wrap(ctx, s, maxW, maxLines);
    ls.forEach((l, i) => text(ctx, l, x, y + i * lh, font, color, align));
    return y + ls.length * lh;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  async function draw(r, opts) {
    const full = !!(opts && opts.full);
    try { await Promise.all([document.fonts.load(`900 40px ${SERIF}`), document.fonts.load(`700 40px ${SANS}`), document.fonts.load(`400 40px ${SANS}`)]); } catch (e) {}
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');

    // 바탕
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.sheet; rr(ctx, 50, 50, W - 100, H - 100, 48); ctx.fill();
    // 궁합코어와 같은 초록·보라 빛
    ctx.save(); ctx.clip();
    [[120, 80, 620, '57,255,20', .16], [W - 60, 1050, 760, '138,43,226', .34]].forEach(([gx, gy, gr, rgb, a]) => {
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    });
    ctx.restore();
    rr(ctx, 50, 50, W - 100, H - 100, 48); ctx.strokeStyle = 'rgba(57,255,20,.4)'; ctx.lineWidth = 3; ctx.stroke();
    // 큰 한자 워터마크
    ctx.save(); ctx.globalAlpha = 0.1; text(ctx, r.gzHan, W - 80, 760, `900 380px ${SERIF}`, '#B26BFF', 'right'); ctx.restore();

    // 머리
    ctx.save(); ctx.translate(140, 160); ctx.rotate(-0.07); ctx.fillStyle = C.seal; rr(ctx, -38, -38, 76, 76, 16); ctx.fill();
    text(ctx, '心', 0, 16, `900 44px ${SERIF}`, C.onSeal, 'center'); ctx.restore();
    text(ctx, '심명 신년운세', 200, 176, `900 46px ${SERIF}`, C.ink);

    let y = 330;
    const who = r.input.name ? `${r.input.name}님의 ` : '';
    text(ctx, `${who}${r.year} ${r.yearName}`, W / 2, y, `700 46px ${SANS}`, C.ink2, 'center');
    y += 170; text(ctx, `${r.gz}년`, W / 2, y, `900 150px ${SERIF}`, C.ink, 'center');
    y += 90;
    // 판정 배지
    ctx.font = `900 50px ${SANS}`; const bw = ctx.measureText(r.verdictLabel).width + 90;
    ctx.fillStyle = C.v[r.verdict]; rr(ctx, (W - bw) / 2, y, bw, 92, 46); ctx.fill();
    text(ctx, r.verdictLabel, W / 2, y + 63, `900 50px ${SANS}`, C.onSeal, 'center');
    y += 150; text(ctx, `올해 켜지는 뇌 시스템 · ${r.system.name}`, W / 2, y, `700 38px ${SANS}`, C.ink2, 'center');

    // 키워드
    y += 70; ctx.font = `700 36px ${SANS}`;
    const kws = r.keywords.slice(0, full ? 3 : 1); const ws = kws.map(k => ctx.measureText(k).width + 60); const tot = ws.reduce((a, b) => a + b, 0) + 24 * (kws.length - 1);
    let x = (W - tot) / 2;
    kws.forEach((k, i) => { ctx.fillStyle = C.paper2; rr(ctx, x, y, ws[i], 70, 35); ctx.fill(); text(ctx, k, x + ws[i] / 2, y + 48, `700 36px ${SANS}`, C.ink, 'center'); x += ws[i] + 24; });

    // 한마디
    y += 135; y = para(ctx, `“${r.motto}”`, W / 2, y, 860, `900 52px ${SERIF}`, 74, C.seal, 2, 'center');

    // 구분선
    y += 20; ctx.fillStyle = C.line; ctx.fillRect(140, y, W - 280, 3); y += 70;

    if (full) {
      // 아래쪽에 열두 달의 날씨(고정 위치), 그 위 남는 공간만큼 분야별 한 줄
      const GRID_TOP = 1500, ROW = 112, CELL_H = 100;
      const room = Math.floor((GRID_TOP - 40 - y) / 66);
      r.fields.slice(0, Math.max(0, Math.min(4, room))).forEach(f => {
        text(ctx, f.name, 140, y, `900 36px ${SANS}`, C.seal);
        y = para(ctx, f.line, 280, y, 680, `400 32px ${SANS}`, 48, C.ink, 1) + 18;
      });
      text(ctx, '열두 달의 날씨', 140, GRID_TOP - 22, `900 32px ${SANS}`, C.ink);
      const cw = (W - 280 - 5 * 14) / 6;
      r.months.forEach((m, i) => {
        const cx = 140 + (i % 6) * (cw + 14), cy = GRID_TOP + Math.floor(i / 6) * ROW;
        ctx.fillStyle = C.paper; rr(ctx, cx, cy, cw, CELL_H, 18); ctx.fill();
        ctx.fillStyle = C.v[m.verdict]; ctx.fillRect(cx + 14, cy + CELL_H - 8, cw - 28, 6);
        text(ctx, m.weather.icon, cx + cw / 2, cy + 50, `38px ${SANS}`, C.ink, 'center');
        text(ctx, m.solarMonth + '월', cx + cw / 2, cy + 84, `700 25px ${SANS}`, C.ink2, 'center');
      });
    } else {
      // 무료 카드에는 풀이를 싣지 않고, 열두 달을 물음표로만 보여 줍니다.
      text(ctx, '나의 열두 달 날씨는?', W / 2, y + 20, `900 46px ${SANS}`, C.ink, 'center'); y += 70;
      const cw = (W - 280 - 5 * 14) / 6;
      r.months.forEach((m, i) => {
        const cx = 140 + (i % 6) * (cw + 14), cy = y + Math.floor(i / 6) * 134;
        ctx.fillStyle = C.paper; rr(ctx, cx, cy, cw, 120, 18); ctx.fill();
        text(ctx, '?', cx + cw / 2, cy + 80, `900 56px ${SANS}`, '#B26BFF', 'center');
      });
      para(ctx, '맑은 달과 우산이 필요한 달, 결과지에서 확인해 보세요', W / 2, Math.max(y + 340, 1540), 840, `700 34px ${SANS}`, 50, C.ink3, 2, 'center');
    }

    // 바닥
    text(ctx, 'gunghapcore.kr/newyear', W / 2, H - 140, `900 42px ${SANS}`, C.ink, 'center');
    text(ctx, '사주 명리를 바탕으로 한 참고용 해석입니다', W / 2, H - 90, `400 28px ${SANS}`, C.ink3, 'center');
    return cv;
  }

  function toBlob(cv) { return new Promise(ok => cv.toBlob(ok, 'image/png')); }
  root.NewYearCard = { draw, toBlob };
})(window);
