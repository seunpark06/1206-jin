/* ==========================================================================
 * 캐릭터 설정 파일 — 여기 값만 바꾸면 게임 속 외형이 전부 바뀝니다.
 *
 * hair.style  : 'dandy'(댄디컷) 'short'(짧은머리) 'curly'(곱슬) 'long'(긴생머리)
 *               'wave'(긴웨이브) 'bob'(단발) 'ponytail'(포니테일) 'twintail'(양갈래)
 * top.style   : 'hoodie' 'tee' 'shirt' 'knit' 'dress'
 * bottom.style: 'pants' 'shorts' 'skirt'   (top 이 dress 면 무시)
 * accessories : 여러 개 가능 — 'scarf' 'glasses' 'ribbon' 'hairpin' 'cap' 'flower'
 * 색상은 '#rrggbb' 형식. 명암과 외곽선은 자동으로 계산됩니다.
 * ========================================================================== */
window.JQ_CONFIG = window.JQ_CONFIG || {};

JQ_CONFIG.characters = {
  // 플레이어(남자친구)
  boyfriend: {
    name: '진이',              // 머리 위 닉네임
    skin: '#ffe0c4',
    blush: '#ff9d97',
    eyes: '#3d2b3a',
    hair: { style: 'dandy', color: '#4a3436' },
    top: { style: 'hoodie', color: '#6c9bea', accent: '#ffffff' },
    bottom: { style: 'pants', color: '#454d78' },
    shoes: '#f5efe6',
    accessories: ['scarf'],
    accessoryColor: '#f0655f',
  },
  // 여자친구
  girlfriend: {
    name: '세은',
    skin: '#ffe6d2',
    blush: '#ff8fa0',
    eyes: '#4a2f3f',
    hair: { style: 'wave', color: '#7a4a3c' },
    top: { style: 'dress', color: '#ff9fb8', accent: '#fff4f0' },
    bottom: { style: 'skirt', color: '#ff9fb8' },
    shoes: '#c2506c',
    accessories: ['ribbon'],
    accessoryColor: '#fff0c9',
  },
};
