// 일간별 안내 페이지(ilgan/)를 만듭니다: node tools/build-ilgan.mjs
// 글을 고치려면 아래 STEMS·PAIRS 와 pairs-data.mjs 를 고치고 다시 실행하세요. 페이지 파일을 직접 고치면 다음 실행 때 덮어씁니다.
import { PAIR_PAGES } from './pairs-data.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://gunghapcore.kr/';
const ROOT = new URL('../', import.meta.url);

const STEMS = [
  { s: 'gapmok', k: '갑목', h: '甲木', el: '목', img: '큰 나무',
    days: '갑자·갑인·갑진·갑오·갑신·갑술',
    intro: '숲에서 가장 높이 자라는 큰 나무입니다. 방향을 정하면 곧게 올라가고, 자란 만큼 그늘을 만들어 주변을 품습니다.',
    good: '시작하는 힘이 좋고, 원칙이 분명해서 사람들이 기준으로 삼습니다.',
    weak: '한번 정한 것을 돌이키는 일을 어려워합니다. 휘는 대신 버티다가 한꺼번에 지치는 편입니다.',
    love: '마음이 생기면 돌려 말하지 않습니다. 대신 상대가 천천히 다가오는 것을 거절로 오해하기 쉽습니다.',
    work: '맨 앞에 서는 일, 새로 여는 일에서 힘이 납니다. 잔손질이 많은 일은 마무리를 맡아 줄 짝이 있으면 좋습니다.',
    rest: '결론을 내리기 전에 하루를 비워 두세요. 하루가 지나도 같은 마음이면 그때 움직여도 늦지 않습니다.' },
  { s: 'eulmok', k: '을목', h: '乙木', el: '목', img: '꽃과 덩굴',
    days: '을축·을묘·을사·을미·을유·을해',
    intro: '바람에 휘어도 꺾이지 않는 꽃과 덩굴입니다. 막힌 담장을 만나면 부딪치는 대신 타고 올라 길을 찾습니다.',
    good: '분위기를 빨리 읽고, 사람과 환경에 맞춰 살아남는 힘이 있습니다.',
    weak: '괜찮다고 말해 놓고 혼자 서운해합니다. 기댈 곳이 사라지면 크게 흔들립니다.',
    love: '세심하게 챙기며 가까워집니다. 원하는 것을 직접 말하지 않아 상대가 모르고 지나가는 일이 생깁니다.',
    work: '사람 사이를 잇는 일, 다듬고 꾸미는 일에 강합니다. 혼자 모든 책임을 지는 자리에서는 쉽게 지칩니다.',
    rest: '부탁은 돌려 말하지 말고 한 문장으로 해 보세요. "이번 주말은 쉬고 싶어"면 충분합니다.' },
  { s: 'byeonghwa', k: '병화', h: '丙火', el: '화', img: '태양',
    days: '병자·병인·병진·병오·병신·병술',
    intro: '누구에게나 똑같이 비추는 태양입니다. 있는 자리가 환해지고, 숨기는 일에는 서툽니다.',
    good: '밝고 솔직하며, 식은 분위기를 다시 데우는 힘이 있습니다.',
    weak: '생각보다 말이 먼저 나갑니다. 관심이 넓게 퍼져서 가까운 사람이 소홀하다고 느낄 때가 있습니다.',
    love: '좋아하는 티가 바로 납니다. 모두에게 친절한 모습이 상대에게는 헷갈리는 신호가 되기도 합니다.',
    work: '발표, 영업, 사람 앞에 서는 일에서 빛납니다. 오래 혼자 하는 반복 작업에서는 빨리 식습니다.',
    rest: '하루에 한 번은 가까운 한 사람에게만 시간을 써 보세요. 모두를 비추느라 놓친 사람이 보입니다.' },
  { s: 'jeonghwa', k: '정화', h: '丁火', el: '화', img: '촛불',
    days: '정축·정묘·정사·정미·정유·정해',
    intro: '어두운 방을 밝히는 촛불입니다. 멀리 비추지는 않지만, 가까이 있는 사람은 오래 따뜻합니다.',
    good: '한 가지에 깊이 집중하고, 다른 사람의 작은 변화를 잘 알아챕니다.',
    weak: '분위기에 민감해서 남의 기분까지 떠안습니다. 지난 말 한마디를 오래 되새깁니다.',
    love: '천천히 타오르지만 오래갑니다. 말보다 챙기는 행동으로 마음을 보여 줍니다.',
    work: '연구, 글, 손으로 완성하는 일처럼 깊이가 필요한 일에 어울립니다. 어수선한 자리에서는 힘이 새어 나갑니다.',
    rest: '잠들기 전 생각을 종이에 적고 덮어 두세요. 머릿속에서 꺼내 놓기만 해도 불꽃이 덜 흔들립니다.' },
  { s: 'mutto', k: '무토', h: '戊土', el: '토', img: '큰 산',
    days: '무자·무인·무진·무오·무신·무술',
    intro: '쉽게 흔들리지 않는 큰 산입니다. 찾아오는 사람을 가리지 않고, 한번 자리 잡으면 오래 그 자리를 지킵니다.',
    good: '급한 순간에도 침착해서 사람들이 믿고 기댑니다.',
    weak: '움직이기까지 시간이 걸립니다. 속마음을 말하지 않아 무심하다는 오해를 받습니다.',
    love: '한결같음이 가장 큰 매력입니다. 다만 표현이 적어 상대가 확인받고 싶어 합니다.',
    work: '중심을 잡고 관리하는 일, 오래 쌓는 일에 강합니다. 갑자기 바뀌는 일정에는 준비할 시간이 필요합니다.',
    rest: '고마운 일은 그날 말로 전해 보세요. 산은 말이 없어도 되지만, 사람은 들어야 압니다.' },
  { s: 'gito', k: '기토', h: '己土', el: '토', img: '논밭',
    days: '기축·기묘·기사·기미·기유·기해',
    intro: '곡식을 길러 내는 논밭입니다. 눈에 띄지 않아도, 곁에 있는 사람이 자라게 만듭니다.',
    good: '현실 감각이 좋고, 필요한 것을 필요한 만큼 챙겨 줍니다.',
    weak: '속으로 계산하고 걱정하느라 말할 때를 놓칩니다. 해 준 만큼 돌아오지 않으면 조용히 마음을 닫습니다.',
    love: '편안하게 해 주는 사람입니다. 맞춰 주는 데 익숙해서 본인이 원하는 것은 뒤로 미룹니다.',
    work: '가르치고 돌보고 정리하는 일에 어울립니다. 여러 사람의 부탁을 다 받아 주면 정작 내 일이 밀립니다.',
    rest: '부탁을 받으면 바로 답하지 말고 "확인하고 알려 줄게"라고 말해 보세요.' },
  { s: 'gyeonggeum', k: '경금', h: '庚金', el: '금', img: '바위와 쇠',
    days: '경자·경인·경진·경오·경신·경술',
    intro: '아직 다듬지 않은 쇠와 단단한 바위입니다. 겉은 차가워 보여도 한번 맺은 의리는 쉽게 놓지 않습니다.',
    good: '결단이 빠르고, 해야 할 말을 피하지 않습니다.',
    weak: '맞는 말을 세게 해서 내용보다 말투가 남습니다. 지는 것을 싫어해 작은 일도 승부가 됩니다.',
    love: '말보다 행동으로 지켜 주는 편입니다. 상대는 그 마음을 알기까지 시간이 걸립니다.',
    work: '문제를 끊어 내고 바로잡는 일에 강합니다. 눈치를 봐야 하는 자리에서는 답답해합니다.',
    rest: '지적하기 전에 잘한 점 하나를 먼저 말해 보세요. 같은 말이 전혀 다르게 들립니다.' },
  { s: 'singeum', k: '신금', h: '辛金', el: '금', img: '보석',
    days: '신축·신묘·신사·신미·신유·신해',
    intro: '세공을 마친 보석입니다. 작지만 또렷하게 빛나고, 흠집 하나도 그냥 지나치지 않습니다.',
    good: '감각이 섬세하고 완성도를 끝까지 챙깁니다.',
    weak: '기준이 높아 스스로를 가장 먼저 깎아내립니다. 상처받은 티를 내지 않아 주변이 늦게 압니다.',
    love: '존중받는다고 느낄 때 마음을 엽니다. 함부로 던진 농담 하나로 멀어지기도 합니다.',
    work: '디자인, 분석, 검수처럼 정밀한 일에 어울립니다. 대충 빨리 하자는 분위기에서는 힘들어합니다.',
    rest: '80점에서 한 번 내보내 보세요. 남은 20점은 상대의 반응을 듣고 채워도 됩니다.' },
  { s: 'imsu', k: '임수', h: '壬水', el: '수', img: '바다와 강',
    days: '임자·임인·임진·임오·임신·임술',
    intro: '어디로든 흘러가는 큰 강과 바다입니다. 품이 넓고, 한곳에 가두면 답답해합니다.',
    good: '생각의 폭이 넓고, 처음 보는 상황에도 금방 적응합니다.',
    weak: '속을 다 보여 주지 않아 알다가도 모를 사람이라는 말을 듣습니다. 시작한 일이 여러 갈래로 퍼집니다.',
    love: '자유롭게 두면 오히려 돌아옵니다. 매시간 확인하는 연애는 힘들어합니다.',
    work: '기획, 해외, 이동이 많은 일처럼 판이 큰 일에 어울립니다. 끝을 맺어 줄 마감 날짜가 꼭 필요합니다.',
    rest: '벌여 둔 일을 세 개로 줄여 보세요. 물길이 좁아지면 물살이 세집니다.' },
  { s: 'gyesu', k: '계수', h: '癸水', el: '수', img: '빗물과 이슬',
    days: '계축·계묘·계사·계미·계유·계해',
    intro: '소리 없이 스며드는 빗물과 이슬입니다. 드러나지 않게 다가와 필요한 곳을 적셔 줍니다.',
    good: '눈치가 빠르고, 남이 말하지 않은 마음까지 헤아립니다.',
    weak: '생각이 많아 시작이 늦습니다. 주변 분위기에 따라 기분이 크게 오르내립니다.',
    love: '조용히 오래 지켜보다 마음을 줍니다. 서운함을 말 대신 침묵으로 표현하기 쉽습니다.',
    work: '상담, 기록, 기획처럼 듣고 정리하는 일에 강합니다. 큰 소리가 오가는 자리에서는 능력이 가려집니다.',
    rest: '서운한 일은 사흘을 넘기지 말고 짧게 말해 보세요. 빗물도 고이면 탁해집니다.' },
];

// 두 일간이 만났을 때. 키는 작은 번호-큰 번호(갑0 … 계9). 어떤 사이인지만 적습니다.
// 푸는 방법은 두 사람의 사주를 모두 봐야 하므로 여기 쓰지 않고 궁합 보기로 안내합니다.
const PAIRS = {
  '0-0': '큰 나무 두 그루가 나란히 선 사이입니다. 목표가 같을 때는 든든하지만, 앞자리는 하나라서 은근한 경쟁이 생깁니다.',
  '0-1': '덩굴이 큰 나무를 타고 오르는 사이입니다. 갑목은 기댈 자리가 되고, 을목은 딱딱한 갑목에게 부드러움을 더합니다.',
  '0-2': '나무가 햇빛을 받아 자라고, 그 나무가 다시 불을 키웁니다. 함께 있으면 일이 빨리 커집니다.',
  '0-3': '장작과 불씨의 사이입니다. 갑목이 밀어주면 정화의 재능이 오래 타오릅니다.',
  '0-4': '산에 뿌리내린 큰 나무입니다. 갑목은 바꾸고 싶어 하고 무토는 지키고 싶어 해서 속도가 어긋납니다.',
  '0-5': '갑기합, 서로 끌리는 짝입니다. 너른 밭이 큰 나무를 받아 주는 그림이라 빨리 가까워집니다.',
  '0-6': '도끼와 큰 나무의 사이입니다. 부딪히는 소리가 크지만, 다듬어지면 재목이 됩니다.',
  '0-7': '작은 칼로 큰 나무에 글씨를 새기는 사이입니다. 신금의 지적이 갑목에게는 자꾸 걸리는 가시처럼 느껴집니다.',
  '0-8': '강물이 큰 나무를 키우는 사이입니다. 임수의 넓은 생각이 갑목에게 새 방향을 줍니다.',
  '0-9': '봄비가 나무를 적시는 사이입니다. 갑목이 지쳤을 때 계수의 조용한 위로가 잘 스며듭니다.',
  '1-1': '같은 들판의 꽃입니다. 말하지 않아도 통하지만, 둘 다 눈치를 보느라 정하는 사람이 없습니다.',
  '1-2': '꽃이 햇빛을 만난 사이입니다. 병화 곁에서 을목은 표정이 밝아지고 숨은 재능이 드러납니다.',
  '1-3': '꽃밭에 켜 둔 작은 등불입니다. 둘 다 섬세해서 잔잔하고 다정합니다.',
  '1-4': '산에 핀 꽃입니다. 무토는 든든한 배경이 되고, 을목은 산에 색을 입힙니다.',
  '1-5': '밭에 뿌리내린 덩굴입니다. 가까워지기는 쉽지만 기토가 챙기는 쪽으로 기울기 쉽습니다.',
  '1-6': '을경합, 서로 끌리는 짝입니다. 덩굴이 바위를 감싸는 그림처럼 정반대라서 눈이 갑니다.',
  '1-7': '꽃과 가위의 사이입니다. 신금의 정확한 말이 을목에게는 유독 깊게 박힙니다.',
  '1-8': '큰물 위에 뜬 꽃입니다. 임수는 을목을 넓은 곳으로 데려가지만, 뿌리내릴 틈이 없을 때도 있습니다.',
  '1-9': '이슬 맺힌 꽃입니다. 계수의 배려가 을목에게 꼭 맞는 크기로 닿습니다.',
  '2-2': '하늘에 뜬 두 개의 태양입니다. 신나게 달아오르지만, 둘 다 주인공이 되고 싶어 합니다.',
  '2-3': '낮의 태양과 밤의 촛불입니다. 같은 불이지만 병화가 앞에 서면 정화의 빛이 가려집니다.',
  '2-4': '산을 비추는 햇볕입니다. 병화가 무거운 무토를 움직이게 합니다.',
  '2-5': '논밭에 드는 햇살입니다. 병화가 용기를 주면 기토가 그것을 결과로 만듭니다.',
  '2-6': '불과 무쇠의 사이입니다. 둘 다 물러서지 않아 불꽃이 튀지만 뒤끝은 짧습니다.',
  '2-7': '병신합, 서로 끌리는 짝입니다. 햇빛 아래에서 보석이 가장 빛나는 것과 같습니다.',
  '2-8': '바다 위에 뜬 태양입니다. 서로 누르는 관계이지만, 규모가 커서 멋진 풍경이 되기도 합니다.',
  '2-9': '해를 가리는 비구름입니다. 신난 병화에게 계수의 걱정이 찬물처럼 들립니다.',
  '3-3': '촛불 두 개를 켜 둔 방입니다. 작은 마음까지 통하지만, 한쪽이 흔들리면 같이 흔들립니다.',
  '3-4': '산속의 등불입니다. 정화는 무토의 속마음을 찾아내고, 무토는 바람을 막아 줍니다.',
  '3-5': '온기가 도는 밭입니다. 서로 챙기는 방식이 비슷해 오래 편안합니다.',
  '3-6': '대장간의 불과 쇠입니다. 정화의 꾸준함이 거친 경금을 쓸모 있게 다듬는다고 봅니다.',
  '3-7': '불 가까이 둔 보석입니다. 정화의 관심이 신금에게는 간섭처럼 뜨거울 수 있습니다.',
  '3-8': '정임합, 서로 끌리는 짝입니다. 밤바다와 등대처럼 멀리서도 서로를 찾습니다.',
  '3-9': '촛불에 떨어지는 빗방울입니다. 무심한 한마디가 정화의 마음을 꺼뜨리기 쉽습니다.',
  '4-4': '마주 선 두 산입니다. 믿음은 깊은데 먼저 움직이는 사람이 없습니다.',
  '4-5': '산과 그 아래 논밭입니다. 큰 틀은 무토가, 살림은 기토가 맡으면 잘 돌아갑니다.',
  '4-6': '산에서 나온 무쇠입니다. 무토가 믿어 줄수록 경금은 앞으로 나갑니다.',
  '4-7': '산속에 묻힌 보석입니다. 무토의 보호가 고맙지만, 지나치면 신금의 빛이 묻힙니다.',
  '4-8': '강을 막아선 산입니다. 임수에게 방향을 잡아 주지만, 가두는 느낌을 주기도 합니다.',
  '4-9': '무계합, 서로 끌리는 짝입니다. 큰 산에 내리는 비처럼 조용히 스며듭니다.',
  '5-5': '나란히 붙은 두 논밭입니다. 생활 방식이 닮아 편하지만, 걱정도 두 배가 됩니다.',
  '5-6': '흙이 쇠를 품는 사이입니다. 기토의 뒷받침이 있을 때 경금의 추진력이 오래갑니다.',
  '5-7': '흙에서 캐낸 보석입니다. 기토가 다정하게 챙기지만, 잔소리가 되면 보석에 흙이 묻습니다.',
  '5-8': '큰물 앞의 작은 밭입니다. 기토가 잡아 주려 해도 임수의 폭이 커서 벅찹니다.',
  '5-9': '촉촉하게 젖은 밭입니다. 서로 조심스러워 다툼은 적지만, 결정이 늦어집니다.',
  '6-6': '바위와 바위가 맞닿은 사이입니다. 솔직해서 시원하고, 한번 부딪히면 소리가 큽니다.',
  '6-7': '무쇠와 보석입니다. 같은 쇠라도 경금은 크고 빠르게, 신금은 작고 정확하게 움직입니다.',
  '6-8': '바위에서 솟아 강이 되는 물입니다. 경금의 결단이 임수의 생각을 현실로 흐르게 합니다.',
  '6-9': '바위틈에서 맺히는 물방울입니다. 경금이 계수를 감싸 주지만 말투가 차갑게 느껴질 수 있습니다.',
  '7-7': '보석함 속의 두 보석입니다. 취향이 통해 즐겁지만, 서로의 흠도 잘 보입니다.',
  '7-8': '맑은 강물에 씻긴 보석입니다. 임수 곁에서 신금의 재능이 또렷해집니다.',
  '7-9': '보석에 맺힌 이슬입니다. 섬세한 두 사람이라 작은 배려에도 크게 감동합니다.',
  '8-8': '강과 강이 만난 사이입니다. 이야기가 끝없이 이어지지만, 어디로 갈지 정하기 어렵습니다.',
  '8-9': '비가 모여 바다가 되는 사이입니다. 계수는 임수에게서 넓은 세상을, 임수는 계수에게서 섬세함을 배웁니다.',
  '9-9': '안개 낀 새벽 같은 사이입니다. 서로의 기분을 금방 알아채고, 그래서 함께 가라앉기도 합니다.',
};

const GEN = { 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' }, CTRL = { 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' };
const HAP = new Set(['0-5', '1-6', '2-7', '3-8', '4-9']);
const jong = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 !== 0; };
const J = (w, a, b) => w + (jong(w) ? a : b);
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const key = (a, b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
const pairSlug = (a, b) => `${STEMS[Math.min(a, b)].s}-${STEMS[Math.max(a, b)].s}`;
const pairName = (a, b) => `${STEMS[a].k} ${STEMS[b].k}`;
const linkTo = (S, t) => `<a href="../${S.s}/">${t || S.k}</a>`;

function kind(a, b) { // 나(a)를 기준으로 본 상대(b)
  const A = STEMS[a].el, B = STEMS[b].el;
  if (A === B) return 'same';
  if (GEN[B] === A) return 'gives';
  if (GEN[A] === B) return 'takes';
  return CTRL[A] === B ? 'leads' : 'careful';
}
const GROUPS = [
  ['gives', S => `${J(S.k, '을', '를')} 키워 주는 사람`],
  ['takes', S => `${J(S.k, '이', '가')} 힘을 보태는 사람`],
  ['same', () => `같은 기운의 사람`],
  ['leads', S => `${J(S.k, '이', '가')} 이끌기 쉬운 사람`],
  ['careful', S => `${J(S.k, '이', '가')} 속도를 맞춰야 하는 사람`],
];

const cta = (S, from, text) => `<a class="btn-seal cta" href="../../#love" onclick="window.gcTrack&&gcTrack('ilgan_cta',{stem:'${S.s}',from:'${from}'})">${text}</a>`;

const css = `<style>
.il-pair{padding:14px 0;border-top:1px solid rgba(255,255,255,.1)}
.top .cta{margin-top:18px}
.il-pair h3{font-size:16px;margin:0 0 4px}
.il-pair p{margin:4px 0 0}
.il-report li{margin:6px 0}
.il-hap{display:inline-block;font:700 12px/1.6 var(--sans);color:var(--seal);border:1px solid var(--seal);border-radius:99px;padding:0 8px;margin-left:6px;vertical-align:2px}
.il-list{list-style:none;margin:0;padding:0}
.il-list li{border-top:1px solid rgba(255,255,255,.1)}
.il-list li:first-child{border-top:0}
.il-list a{display:block;padding:12px 0;text-decoration:none;color:inherit}
.il-list b{color:var(--seal);margin-right:8px}
.il-row{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px}
.il-row select,.il-find select{width:100%;font:inherit;font-size:16px;padding:12px 8px;border:1px solid;border-radius:12px}
.il-find button{border:0;cursor:pointer}
.il-out{margin-top:16px}
.il-err{color:var(--hwa);min-height:1.4em;margin:8px 0 0}
</style>`;

function page({ path, up, title, desc, h1, lead, body, faq, top = '', foot = '', scripts = '' }) {
  const url = SITE + path;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['궁합코어', SITE], ['일간 10가지', SITE + 'ilgan/'], ...(path === 'ilgan/' ? [] : [[h1, url]])].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) },
  ];
  return `<!DOCTYPE html>
<html lang="ko" data-theme="midnight"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:url" content="${url}"><meta property="og:site_name" content="궁합코어">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}og-image-v2.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0A0F24"><link rel="icon" href="${up}icon-192.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;700;900&family=Noto+Sans+KR:wght@400;500;700&display=swap">
<link rel="stylesheet" href="${up}styles.css">
${css}
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script src="${up}config.js"></script>
<script src="${up}analytics.js"></script>
</head><body>
<header class="top"><div class="wrap">
<div class="brand-row"><div class="seal-mark" aria-hidden="true">宮<br>合</div><div><p class="brand"><a href="${up}" style="color:inherit;text-decoration:none">궁합코어</a></p><p class="brand-sub">심명 사주코어 엔진</p></div></div>
<h1 class="hero-title">${h1}</h1>
<p class="lead">${lead}</p>
${top}</div></header>
<main class="wrap guide">
${body}
<section class="panel"><h2>자주 묻는 질문</h2><dl class="faq">${faq.map(([q, a]) => `<dt>${q}</dt><dd>${a}</dd>`).join('')}</dl></section>
${foot}
</main>
<footer><div class="wrap"><p>궁합코어 · 심명 사주코어 엔진 · 와이튜브</p><p style="margin-top:8px">궁합코어의 모든 결과는 명리학 이론에 따른 참고용 해설이며, 관계의 결과를 보장하지 않습니다.</p><p style="margin-top:8px"><a href="${up}#terms">이용약관·환불</a> · <a href="${up}#privacy">개인정보 처리방침</a></p></div></footer>
${scripts}
</body></html>
`;
}
const save = (path, html) => { mkdirSync(new URL(path, ROOT), { recursive: true }); writeFileSync(new URL(path + 'index.html', ROOT), html); };

STEMS.forEach((S, a) => {
  const hapB = STEMS.findIndex((_, b) => a !== b && HAP.has(key(a, b))), H = STEMS[hapB];
  const groups = GROUPS.map(([k, name]) => {
    const list = STEMS.map((_, b) => b).filter(b => kind(a, b) === k);
    return `<h2>${name(S)}: ${list.map(b => STEMS[b].k).join('·')}</h2>` + list.map(b => {
      const t = PAIRS[key(a, b)], hap = HAP.has(key(a, b));
      const name2 = a === b ? `${S.k} × ${S.k}` : `${S.k} × ${linkTo(STEMS[b])}`;
      return `<div class="il-pair"><h3>${name2}${hap ? '<span class="il-hap">천간합</span>' : ''}</h3><p>${t} <a href="../${pairSlug(a, b)}/">${pairName(a, b)} 궁합 자세히</a></p></div>`;
    }).join('') + (k === 'takes' ? cta(S, 'middle', '그 사람은 나에게 어떤 사람일까?') : '');
  }).join('\n');
  const gives = STEMS.filter((_, b) => kind(a, b) === 'gives').map(x => x.k).join('과 ').replace('화과', '화와').replace('토과', '토와').replace('수과', '수와');
  save(`ilgan/${S.s}/`, page({
    path: `ilgan/${S.s}/`, up: '../../',
    title: `${S.k} 일간 특징과 궁합 — ${J(S.k, '과', '와')} 잘 맞는 일간 10가지 | 궁합코어`,
    desc: `${S.k}(${S.h}) 일간은 ${S.img}에 비유돼요. 성격과 연애, 일하는 방식, 그리고 열 가지 일간과 만났을 때의 궁합을 하나씩 풀었어요.`,
    h1: `${S.k} 일간, 나는 ${S.img}`,
    lead: S.intro,
    top: cta(S, 'top', '그 사람과 내 궁합 무료로 보기') + '\n',
    body: `<section class="panel"><h2>${S.k} 일간의 성격</h2><p>${S.good}</p><p>${S.weak}</p>
<h2>연애할 때</h2><p>${S.love}</p><h2>일할 때</h2><p>${S.work}</p><h2>지쳤을 때 해 볼 것</h2><p>${S.rest}</p>
<p class="muted">태어난 날의 간지가 ${S.days}이면 ${S.k} 일간입니다. <a href="../">내 일간 찾기</a></p></section>
<section class="panel">${groups}
</section>
<section class="panel il-report"><h2>일간만으로는 알 수 없는 것</h2>
<p>같은 ${S.k} 일간이라도 태어난 해와 달, 날의 다른 글자에 따라 궁합이 달라집니다. 두 사람의 생년월일을 넣으면 여덟 가지 기준 중 두 가지와 궁합 점수를 무료로 보여 드려요.</p>
<p>상세 리포트(9,900원)에는 이런 내용이 들어 있습니다.</p>
<ul><li>나머지 여섯 가지 기준의 결과와 풀이</li><li>두 사람이 부딪히기 쉬운 장면과 푸는 방법</li><li>앞으로 10년 가운데 함께 힘이 나는 해와 조심할 해</li><li>서로에게 힘이 되는 일과 장소</li></ul>
${cta(S, 'end', '두 사람 궁합 무료로 보기')}
<p class="muted"><a href="../../sample/">상세 리포트 예시 먼저 보기</a></p></section>`,
    faq: [
      [`${J(S.k, '과', '와')} 가장 잘 맞는 일간은 무엇인가요?`, `힘을 주는 쪽은 ${gives}, 서로 끌리는 천간합 짝은 ${H.k}입니다. 다만 일간만으로 궁합이 정해지지는 않아서 태어난 달과 날의 다른 글자도 함께 봐야 합니다.`],
      [`${S.k} 일간인지 어떻게 알 수 있나요?`, `태어난 날의 간지 첫 글자가 '${S.k[0]}'${J(S.k[0], '이면', '면').slice(1)} ${S.k} 일간입니다. 일간 찾기에 생년월일을 넣으면 바로 나옵니다.`],
    ],
    foot: `<section class="panel"><h2>다른 일간 보기</h2><p class="guide-links">${STEMS.filter(x => x !== S).map(x => linkTo(x)).join('')}</p><p class="guide-links"><a href="../../2027/">2027 신년운세 무료</a><a href="../../sample/">상세 리포트 예시</a></p></section>`,
  }));
});

save('ilgan/', page({
  path: 'ilgan/', up: '../',
  title: '내 일간 찾기 — 사주 일간 10가지 성격과 궁합 | 궁합코어',
  desc: '생년월일만 넣으면 내 일간을 바로 찾아 드려요. 갑목부터 계수까지 일간 10가지의 성격과 서로의 궁합을 쉬운 말로 정리했어요.',
  h1: '내 일간 찾기', lead: '일간은 태어난 날의 첫 글자로, 사주에서 나 자신을 뜻합니다. 생년월일을 넣으면 열 가지 가운데 내가 무엇인지 바로 나옵니다.',
  body: `<section class="panel il-find" id="find"><h2>생년월일 넣기</h2>
<label for="cal">달력</label><select id="cal"><option value="solar">양력</option><option value="lunar">음력</option><option value="leap">음력 윤달</option></select>
<label for="y">생년월일</label><div class="il-row"><select id="y" aria-label="년"></select><select id="m" aria-label="월"></select><select id="d" aria-label="일"></select></div>
<p class="il-err" id="err" role="alert"></p><button type="button" class="btn-seal" id="go">내 일간 보기</button>
<div class="il-out" id="out" aria-live="polite"></div>
<p class="muted small">계산은 이 화면에서만 하고 어디에도 저장하지 않아요. 밤 11시 30분 이후에 태어났다면 다음 날로 넣어 주세요.</p></section>
<section class="panel"><h2>일간 10가지</h2><ul class="il-list">${STEMS.map(S => `<li><a href="${S.s}/"><b>${S.k}</b>${S.img}. ${S.good}</a></li>`).join('')}</ul></section>`,
  foot: `<section class="panel" id="pairs"><h2>두 일간의 궁합 55가지</h2><p>나와 그 사람의 일간을 알면 바로 골라 보세요.</p>${STEMS.map((S, a) => `<h3>${S.k}</h3><p class="guide-links">${STEMS.map((_, b) => b).filter(b => b >= a).map(b => `<a href="${pairSlug(a, b)}/">${pairName(a, b)}</a>`).join('')}</p>`).join('')}</section>`,
  faq: [
    ['일간과 띠는 어떻게 다른가요?', '띠는 태어난 해의 글자이고, 일간은 태어난 날의 글자입니다. 사주에서는 일간을 나 자신으로 봅니다.'],
    ['태어난 시각을 몰라도 되나요?', '네. 일간은 태어난 날만 알면 됩니다. 다만 밤 11시 30분 이후에 태어났다면 다음 날의 일간으로 봅니다.'],
  ],
  scripts: `<script src="../lunar.js"></script>
<script src="../saju-core.js"></script>
<script>
(function(){
  var T=${JSON.stringify(STEMS.map(S => [S.s, S.k, S.img, S.intro]))};
  var $=function(i){return document.getElementById(i)},SC=window.SajuCore,pad=function(n){return String(n).padStart(2,'0')};
  var now=new Date().getFullYear(),h='<option value="">년</option>';
  for(var y=now;y>=1930;y--)h+='<option value="'+y+'"'+(y===1990?' selected':'')+'>'+y+'년</option>';$('y').innerHTML=h;
  h='<option value="">월</option>';for(var i=1;i<13;i++)h+='<option value="'+i+'">'+i+'월</option>';$('m').innerHTML=h;
  h='<option value="">일</option>';for(i=1;i<32;i++)h+='<option value="'+i+'">'+i+'일</option>';$('d').innerHTML=h;
  $('go').addEventListener('click',function(){
    var y=+$('y').value,m=+$('m').value,d=+$('d').value,c=$('cal').value,err=$('err');err.textContent='';$('out').innerHTML='';
    if(!y||!m||!d){err.textContent='생년월일을 모두 골라 주세요.';return}
    if(c==='solar'){if(d>new Date(Date.UTC(y,m,0)).getUTCDate()){err.textContent=m+'월에는 '+d+'일이 없어요.';return}}
    else{
      var lc=new window.KoreanLunarCalendar(),leap=c==='leap';
      if(!lc.setLunarDate(y,m,d,leap)){err.textContent='그 음력 날짜는 없는 날이에요.';return}
      var s=lc.getSolarCalendar();lc.setSolarDate(s.year,s.month,s.day);var b=lc.getLunarCalendar();
      if(b.year!==y||b.month!==m||b.day!==d||!!b.intercalation!==leap){err.textContent='그 음력 날짜는 없는 날이에요.';return}
      y=s.year;m=s.month;d=s.day;
    }
    var t=T[SC.computeSaju(y,m,d,12,0,false,'M','unified').day.stem];
    $('out').innerHTML='<h2>당신은 '+t[1]+' 일간, '+t[2]+'입니다</h2><p>'+t[3]+'</p><a class="btn-seal cta" href="'+t[0]+'/">'+t[1]+'의 성격과 궁합 보기</a><a class="btn-line" href="../#love" id="toG">그 사람과 궁합 보기</a>';
    try{sessionStorage.setItem('gc_me',JSON.stringify({name:'',date:y+'-'+pad(m)+'-'+pad(d),time:''}))}catch(e){}
    window.gcTrack&&gcTrack('ilgan_find',{stem:t[0]});
    $('toG').addEventListener('click',function(){window.gcTrack&&gcTrack('ilgan_cta',{stem:t[0],from:'find'})});
  });
})();
</script>`,
}));

// 두 일간 궁합 55장
const EL = { 목: '나무', 화: '불', 토: '흙', 금: '쇠', 수: '물' };
const HAPNAME = { '0-5': '갑기합', '1-6': '을경합', '2-7': '병신합', '3-8': '정임합', '4-9': '무계합' };
function why(a, b) {
  const A = STEMS[a], B = STEMS[b], k = kind(a, b), e = S => `${EL[S.el]}(${S.el})`;
  let t;
  if (a === b) t = `두 사람의 일간이 똑같이 ${A.k}입니다. 사주에서는 이런 사이를 비견이라고 부르고, 형제나 친구처럼 나란히 선 관계로 봅니다.`;
  else if (k === 'same') t = `${J(A.k, '과', '와')} ${J(B.k, '은', '는')} 같은 ${e(A)} 기운이지만 음양이 다릅니다. 바탕은 닮았고 드러내는 방식이 달라서, 닮은 만큼 비교도 하게 되는 사이로 봅니다.`;
  else if (k === 'takes' || k === 'gives') { const [g, r] = k === 'takes' ? [A, B] : [B, A];
    t = `${e(g)} 기운은 ${e(r)} 기운을 키우는 쪽입니다. 그래서 ${J(g.k, '이', '가')} 힘을 보태고 ${J(r.k, '이', '가')} 그 힘을 받아 자라는 사이로 봅니다. 흐름이 자연스러운 대신, 주는 쪽과 받는 쪽이 정해지기 쉽습니다.`; }
  else { const [g, r] = k === 'leads' ? [A, B] : [B, A];
    t = `${e(g)} 기운은 ${e(r)} 기운을 누르는 쪽입니다. 그래서 ${J(g.k, '이', '가')} 이끌고 ${J(r.k, '이', '가')} 맞추는 모양이 되기 쉽습니다. 긴장감이 있는 만큼 서로를 크게 바꾸기도 합니다.`; }
  if (HAP.has(key(a, b))) t += ` 여기에 더해 두 일간은 ${HAPNAME[key(a, b)]}이라는 천간합 짝입니다. 서로 다른 기운인데도 끌어당긴다고 보는 다섯 짝 가운데 하나입니다.`;
  return t;
}
const pcta = (a, b, from, text) => `<a class="btn-seal cta" href="../../#love" onclick="window.gcTrack&&gcTrack('ilgan_cta',{stem:'${pairSlug(a, b)}',from:'${from}'})">${text}</a>`;
STEMS.forEach((A, a) => STEMS.forEach((B, b) => {
  if (b < a) return;
  const same = a === b, n = pairName(a, b), [hook, x, y, love, work, clash] = PAIR_PAGES[key(a, b)], path = `ilgan/${pairSlug(a, b)}/`;
  const others = S => { const s = STEMS.indexOf(S); return `<h2>${S.k}의 다른 궁합</h2><p class="guide-links">${STEMS.map((_, c) => c).filter(c => key(s, c) !== key(a, b)).map(c => `<a href="../${pairSlug(s, c)}/">${pairName(s, c)}</a>`).join('')}</p>`; };
  save(path, page({
    path, up: '../../',
    title: `${n} 궁합 — ${hook} | 궁합코어`,
    desc: `${n} 궁합을 쉬운 말로 풀었어요. ${same ? '닮아서 편한 점과 어려운 점' : '서로를 어떻게 느끼는지'}, 연인·부부 사이, 친구·동료 사이, 부딪히기 쉬운 장면까지 볼 수 있어요.`,
    h1: `${n} 궁합, ${hook}`,
    lead: PAIRS[key(a, b)],
    top: pcta(a, b, 'pair-top', '우리 두 사람 궁합 무료로 보기') + '\n',
    body: `<section class="panel"><h2>${same ? `${J(A.k, '과', '와')} ${J(A.k, '이', '가')} 만나면` : `${J(A.k, '과', '와')} ${J(B.k, '은', '는')} 어떤 사이일까`}</h2><p>${why(a, b)}</p>
<h2>${same ? '닮아서 편한 점' : `${J(A.k, '이', '가')} 느끼는 ${B.k}`}</h2><p>${x}</p>
<h2>${same ? '닮아서 어려운 점' : `${J(B.k, '이', '가')} 느끼는 ${A.k}`}</h2><p>${y}</p></section>
<section class="panel"><h2>연인·부부라면</h2><p>${love}</p>
<h2>친구·동료라면</h2><p>${work}</p>
<h2>부딪히기 쉬운 장면</h2><p>${clash}</p>
${pcta(a, b, 'pair-middle', '우리도 이런지 확인하기')}</section>
<section class="panel il-report"><h2>같은 ${n}라도 사이가 다른 이유</h2>
<p>일간은 사주 여덟 글자 가운데 한 글자입니다. 태어난 해와 달, 날의 다른 글자에 따라 더 편한 사이가 되기도 하고 더 자주 부딪히기도 합니다. 두 사람의 생년월일을 넣으면 여덟 가지 기준 중 두 가지와 궁합 점수를 무료로 보여 드려요.</p>
<p>상세 리포트(9,900원)에는 나머지 여섯 가지 기준, 두 사람이 부딪히기 쉬운 장면과 푸는 방법, 앞으로 10년의 흐름이 들어 있습니다.</p>
${pcta(a, b, 'pair-end', '두 사람 궁합 무료로 보기')}
<p class="muted"><a href="../../sample/">상세 리포트 예시 먼저 보기</a></p></section>`,
    faq: [
      [`${same ? `${A.k}끼리는` : `${J(A.k, '과', '와')} ${J(B.k, '은', '는')}`} 궁합이 좋은가요?`, `${PAIRS[key(a, b)]} 다만 일간 하나로 좋고 나쁨이 정해지지는 않습니다. 태어난 달과 날의 다른 글자까지 함께 봐야 합니다.`],
      [`${same ? `내가 ${A.k}인지` : `내가 ${A.k}인지 ${B.k}인지`} 어떻게 아나요?`, `태어난 날의 간지 첫 글자가 ${same ? `'${A.k[0]}'${J(A.k[0], '이면', '면').slice(1)} ${A.k}입니다` : `'${A.k[0]}'${J(A.k[0], '이면', '면').slice(1)} ${A.k}, '${B.k[0]}'${J(B.k[0], '이면', '면').slice(1)} ${B.k}입니다`}. 내 일간 찾기에 생년월일을 넣으면 바로 나옵니다.`],
    ],
    foot: `<section class="panel"><h2>${same ? '이 일간' : '두 일간'} 더 알아보기</h2><p class="guide-links">${[...new Set([A, B])].map(S => linkTo(S, `${S.k} 일간의 성격`)).join('')}<a href="../">내 일간 찾기</a></p>${others(A)}${same ? '' : others(B)}</section>`,
  }));
}));

// 사이트 지도와 RSS에 없는 조합 페이지만 더합니다. 글을 고쳤다면 lastmod는 직접 바꿔 주세요.
const now = new Date(Date.now() + 9 * 3600e3), day = now.toISOString().slice(0, 10);
const paths = STEMS.flatMap((_, a) => STEMS.map((_, b) => b).filter(b => b >= a).map(b => [a, b]));
const sm = new URL('sitemap.xml', ROOT), old = readFileSync(sm, 'utf8');
const add = paths.map(([a, b]) => `${SITE}ilgan/${pairSlug(a, b)}/`).filter(u => !old.includes(`<loc>${u}</loc>`));
if (add.length) writeFileSync(sm, old.replace('</urlset>', add.map(u => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${day}</lastmod>\n  </url>\n`).join('') + '</urlset>'));
console.log(`일간 11장, 조합 ${paths.length}장 생성 완료 (사이트 지도에 ${add.length}장 추가)`);
