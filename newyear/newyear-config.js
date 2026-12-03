/* ============================================================
   newyear-config.js — 심명 신년운세 운영 설정 (대표님이 고치는 파일은 이것 하나)
   · 결제 서버 주소, 토스 키, 사업자 정보, 카카오 링크는 궁합코어 config.js 를 그대로 씁니다.
   ============================================================ */
window.NEWYEAR_CONFIG = {
  serviceName: '심명 신년운세',
  siteUrl: 'https://gunghapcore.kr/newyear/',

  // 가격 (원)
  priceCurrent: 9900,   // 올해·다음 해 결과지
  pricePast: 4900,      // 지난해 결과지

  // 다음 해 운세를 여는 달 (11 = 매년 11월 1일부터 다음 해 선택 가능)
  openNextYearMonth: 11,

  // 결제 켜기: 결제 서버(Cloudflare Worker)에 신년운세 상품을 추가한 뒤 true 로 바꾸세요.
  //  false 이면 결제 버튼 대신 "결제 준비 중" 안내와 카카오톡 문의가 나옵니다.
  payEnabled: false,

  // 지난해를 몇 년 전까지 고를 수 있게 할지
  pastYears: 10,
};
