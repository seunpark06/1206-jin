/* ==========================================================================
 * 게임 문구 설정 — 제목, 프롤로그, 대사, 보상, 엔딩을 수정할 수 있습니다.
 * ========================================================================== */
window.JQ_CONFIG = window.JQ_CONFIG || {};

JQ_CONFIG.story = {
  title: '진이의 모험',
  subtitle: 'Birthday Quest',
  footer: 'Made with love by 세은',

  prologue: [
    { who: '시스템', text: '어느 평화로운 날, 모험가에게 특별한 퀘스트가 도착했습니다.' },
    { who: '시스템', text: '여자친구가 당신을 기다리고 있습니다.' },
    { who: '시스템', text: '흩어진 하트와 추억의 조각을 모아 여자친구를 만나러 가세요!' },
  ],
  questCard: {
    name: '여자친구를 만나러 가자!',
    from: '세은',
    goal: ['하트 5개 모으기', '추억의 조각 5개 모으기', '별빛 언덕에서 여자친구 만나기'],
    reward: '??? (아주 특별함)',
  },

  stages: {
    1: { name: '설렘의 숲', label: 'STAGE 01', quest: '하트를 모으자', item: '하트' },
    2: { name: '추억의 마을', label: 'STAGE 02', quest: '추억 퀴즈를 풀자', item: '추억의 조각' },
    3: { name: '별빛 언덕', label: 'STAGE 03', quest: '여자친구를 만나자', item: '' },
  },
  portalOpen: '포탈이 열렸다! 오른쪽 끝으로 가 보자.',
  water: '풍덩! 물방울 요정이 건져 줬다.',

  meeting: [
    { who: '여자친구', text: '오빠, 여기까지 왔네!' },
    { who: '여자친구', text: '생각보다 게임 잘하는데? ㅋㅋㅋ' },
    { who: '여자친구', text: '특별한 보상을 준비했어.' },
  ],

  reward: {
    exp: 9999,
    affection: 100,
    title: '여자친구 전용 모험가',
    coupon: {
      name: '여자친구 뽀뽀 교환권',
      flavor: '세은이 직접 발행한 세상에 하나뿐인 교환권.',
      rows: [['등급', 'LEGENDARY'], ['거래', '불가능'], ['사용 조건', '여자친구와 함께 있을 때'], ['효과', '합의하에 즉시 사용 가능'], ['사용 기한', '없음']],
      reusable: false, // true 로 바꾸면 몇 번이든 사용할 수 있어요
    },
  },

  credits: [
    { big: 'GAME CLEAR' },
    { role: '주인공', name: '오빠' },
    { role: '기획', name: '세은' },
    { role: '개발', name: '세은' },
    { role: '퀘스트 담당 NPC', name: '세은' },
    { role: '보상 지급 담당자', name: '세은' },
    { line: '플레이해 줘서 고마워 ♡' },
    { small: 'To be continued...' },
  ],
};
