/* 진행 상태 저장 — localStorage 만 사용(외부 전송 없음). 저장이 막힌 환경에서는 메모리로 동작 */
(function (JQ) {
  'use strict';
  const K_RUN = 'jini-adventure.run.v1', K_REW = 'jini-adventure.reward.v1', K_SET = 'jini-adventure.settings.v1';
  const mem = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : (mem[k] || null); } catch (e) { return mem[k] || null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 비공개 모드 */ } },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* 무시 */ } },
  };
  const freshRun = () => ({ phase: 'prologue', stage: 1, x: null, hearts: [], candies: [], quizzes: [], portal: {}, exp: 0, level: 1, hp: 100, affection: 0 });
  const freshReward = () => ({ clears: 0, coupons: 0, couponUsed: 0, title: '' });
  const merge = (base, v) => Object.assign(base, v && typeof v === 'object' ? v : {});

  JQ.save = {
    run: null, reward: merge(freshReward(), store.get(K_REW)), settings: merge({ bgm: true, sfx: true }, store.get(K_SET)),
    load() { const v = store.get(K_RUN); this.run = v ? merge(freshRun(), v) : null; return this.run; },
    newRun() { this.run = freshRun(); this.commit(); return this.run; },
    commit() { if (this.run) store.set(K_RUN, this.run); store.set(K_REW, this.reward); },
    saveSettings() { store.set(K_SET, this.settings); },
    clearRun() { this.run = null; store.del(K_RUN); },
    wipe() { this.run = null; this.reward = freshReward(); store.del(K_RUN); store.del(K_REW); },
    /* 레벨: 필요 경험치 = 40 + 레벨*20 */
    need(lv) { return 40 + lv * 20; },
    MAX: 99,
    addExp(n) { const r = this.run; let ups = 0; r.exp += n; while (r.level < this.MAX && r.exp >= this.need(r.level)) { r.exp -= this.need(r.level); r.level++; ups++; } if (r.level >= this.MAX) r.exp = Math.min(r.exp, this.need(r.level)); return ups; },
  };
})(window.JQ);
