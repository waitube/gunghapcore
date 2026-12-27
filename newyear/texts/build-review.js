// 해석 문구 점검 + 검수용 문서 만들기
// 실행: node build-review.js [검수용 문서 저장 경로]   — 경로를 주면 검수용 문서도 만든다(사이트 폴더 밖에 저장할 것)
// 1) 십성 10개 × 분야 9개 × (good·byeong·neutral·deep), 총운·돌아보기 4판정이 다 있는지 확인
// 2) 금지 표현 검사 (CLAUDE.md "쓰면 안 되는 표현")
// 3) 경로를 주면 검수용_전체문구.md 생성
const fs = require('fs');
const path = require('path');
const dir = __dirname;
['texts-common.js', 'texts-1-bigyeop-siksang.js', 'texts-2-sanggwan-jaeseong.js', 'texts-3-gwanseong-inseong.js']
  .forEach(f => require(path.join(dir, f)));
const T = globalThis.SINNYEON;

const ORDER = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
const V4 = ['good', 'yak', 'neutral', 'byeong'];
const FIELD_KEYS = ['good', 'byeong', 'neutral', 'deep'];
const BANNED = [/과학적으로 증명/, /뇌과학/, /의학적 진단/, /반드시 합격/, /합격(을|이) 보장/, /100\s*%/, /기신/, /구신/, /조자시/,
  /죽(음|는다)/, /망한다/, /큰일 난다/, /질병에 걸/, /암에 /, /집중력 향상/,
  // 수시매칭 WAI 브레인 리포트와 같은 금지 목록
  /뇌\s?검사/, /뇌를\s?측정/, /뇌\s?측정/, /과학적으로\s?(증명|입증)/, /입증된/, /호르몬\s?수치/, /ADHD/, /우울증/, /발달\s?지연/, /뇌과학\s?기반/];

const problems = [];
let paragraphs = 0, chars = 0;
const walk = (where, s) => {
  if (typeof s !== 'string' || !s.trim()) { problems.push(`빈 칸: ${where}`); return; }
  paragraphs++; chars += s.length;
  BANNED.forEach(re => { if (re.test(s)) problems.push(`금지 표현 ${re}: ${where}`); });
};

for (const g of ORDER) {
  const d = T.GODS[g];
  if (!d) { problems.push(`십성 없음: ${g}`); continue; }
  ['hormone', 'hormoneText', 'summary', 'motto'].forEach(k => walk(`${g}.${k}`, d[k]));
  V4.forEach(v => { walk(`${g}.total.${v}`, d.total && d.total[v]); walk(`${g}.past.${v}`, d.past && d.past[v]); });
  for (const f of T.FIELDS) {
    const fd = d.fields && d.fields[f];
    if (!fd) { problems.push(`분야 없음: ${g}.${f}`); continue; }
    FIELD_KEYS.forEach(k => walk(`${g}.${f}.${k}`, fd[k]));
  }
}

// 검수용 문서
const L = [];
L.push('# 신년운세 해석 문구 — 검수용 전체본', '');
L.push(`> 자동 생성: build-review.js · 십성 ${ORDER.length}개 · 문단 ${paragraphs}개 · 약 ${chars.toLocaleString()}자`);
L.push('> 고칠 곳은 이 문서에 메모해 주시면 원본 파일(texts-*.js)에 반영합니다.', '');
L.push('## 읽는 법', '');
L.push('- **판정**: 그해 세운 지지 오행이 내 사주에서 무엇인지 — 나를 돕는 해(용신·희신) / 부담을 덜어 주는 해(약신) / 무난한 해(중립) / 다듬고 단련하는 해(병신)');
L.push('- **분야 문구**: 약신의 해는 "나를 돕는 해" 문구를 같이 씁니다(총운·돌아보기만 따로).');
L.push('- **더 자세히**: 사용자가 고른 대상의 중심 분야(학생·학부모=학업·진로, 직장인=커리어·재물, 일반=고른 분야)에만 덧붙는 문단입니다.');
L.push('- **12운성 세기 문장**(심명 12운성: 양간 완만형·음간 급변형)은 맨 아래에 있습니다.', '');
const VL = { good: '나를 돕는 해', yak: '부담을 덜어 주는 해', neutral: '무난한 해', byeong: '다듬고 단련하는 해' };
for (const g of ORDER) {
  const d = T.GODS[g];
  L.push('---', '', `## ${g}`, '');
  L.push(`- 키워드: ${d.keywords.join(', ')}`);
  L.push(`- 호르몬 비유: ${d.hormone} — ${d.hormoneText}`);
  L.push(`- 올해의 한마디: ${d.motto}`);
  L.push(`- 한 줄 요약(무료): ${d.summary}`, '');
  L.push('### 총운', '');
  V4.forEach(v => L.push(`**${VL[v]}** — ${d.total[v]}`, ''));
  for (const f of T.FIELDS) {
    const fd = d.fields[f];
    L.push(`### ${f}`, '');
    L.push(`- 나를 돕는 해: ${fd.good}`);
    L.push(`- 단련하는 해: ${fd.byeong}`);
    L.push(`- 무난한 해: ${fd.neutral}`);
    L.push(`- **더 자세히**: ${fd.deep}`, '');
  }
  L.push('### 지난해 돌아보기', '');
  V4.forEach(v => L.push(`- ${VL[v]}: ${d.past[v]}`));
  L.push('');
}
L.push('---', '', '## 12운성 세기 문장', '');
for (const yy of ['yang', 'yin']) for (const t of ['강', '보통', '약']) L.push(`- ${yy === 'yang' ? '양간' : '음간'} · ${t}: ${T.TIER[yy][t]}`);
L.push('', '## 공통 안내', '', `- ${T.HORMONE_NOTE}`, `- ${T.DISCLAIMER}`, '');
const out = process.argv[2];
if (out) fs.writeFileSync(out, L.join('\n'));

console.log(`십성 ${ORDER.filter(g => T.GODS[g]).length}/10, 문단 ${paragraphs}개, 약 ${chars}자`);
if (problems.length) { console.log('문제:\n' + problems.join('\n')); process.exit(1); }
console.log('빈 칸·금지 표현 없음.' + (out ? ' 검수용 문서: ' + out : ''));
