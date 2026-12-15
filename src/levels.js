/**
 * 10 handcrafted classic Day Adventure levels (with authentic progressive plant unlocks
 * and PopCap-paced wave curves) + Endless Survival wave generator.
 */

import { PLANT_ORDER } from './constants.js';

export const ADVENTURE_LEVELS = [
  // Level 1: 3 center lanes (rows 1,2,3), welcoming opening -> unlocks Cherry Bomb
  {
    level: 1,
    name: '阳光前院',
    activeRows: [1, 2, 3],
    startingPlants: ['sunflower', 'peashooter'],
    unlocks: 'cherry_bomb',
    daveIntro:
      '歪！宝宝我把家里锅戴头上啦！僵尸快到门口了，先种向日葵攒阳光，再用豌豆射手守护咱俩和猫狗的家！',
    waves: [
      { delay: 14, spawns: [{ type: 'basic', count: 1 }] },
      { delay: 16, spawns: [{ type: 'basic', count: 1 }] },
      { delay: 16, spawns: [{ type: 'basic', count: 2 }] },
      { delay: 17, spawns: [{ type: 'basic', count: 2 }] },
      { delay: 18, spawns: [{ type: 'basic', count: 3 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'basic', count: 5 },
        ],
      },
    ],
  },

  // Level 2: Full 5 lanes open! Introduces Coneheads -> unlocks Wall-nut
  {
    level: 2,
    name: '五路齐开',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: ['sunflower', 'peashooter', 'cherry_bomb'],
    unlocks: 'wallnut',
    daveIntro:
      '五条草坪全开啦！这关有戴路障帽的铁头僵尸，刚解锁的樱桃炸弹救急超猛，另外底线还有狗子和猫主子兜底哦！',
    waves: [
      { delay: 14, spawns: [{ type: 'basic', count: 1 }] },
      { delay: 15, spawns: [{ type: 'basic', count: 2 }] },
      { delay: 16, spawns: [{ type: 'conehead', count: 1 }, { type: 'basic', count: 1 }] },
      { delay: 16, spawns: [{ type: 'basic', count: 3 }] },
      { delay: 17, spawns: [{ type: 'conehead', count: 2 }, { type: 'basic', count: 1 }] },
      { delay: 17, spawns: [{ type: 'conehead', count: 2 }, { type: 'basic', count: 2 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'conehead', count: 3 },
          { type: 'basic', count: 6 },
        ],
      },
    ],
  },

  // Level 3: Conehead pressure with Wall-nut -> unlocks Potato Mine
  {
    level: 3,
    name: '坚果防线',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: ['sunflower', 'peashooter', 'cherry_bomb', 'wallnut'],
    unlocks: 'potato_mine',
    daveIntro:
      '坚果墙到货！前排立个坚果挡住路障僵尸，后排就能安安心心攒阳光放豌豆啦～',
    waves: [
      { delay: 13, spawns: [{ type: 'basic', count: 1 }] },
      { delay: 15, spawns: [{ type: 'conehead', count: 1 }] },
      { delay: 15, spawns: [{ type: 'basic', count: 3 }] },
      { delay: 16, spawns: [{ type: 'conehead', count: 2 }, { type: 'basic', count: 1 }] },
      {
        delay: 19,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'conehead', count: 2 },
          { type: 'basic', count: 5 },
        ],
      },
      { delay: 17, spawns: [{ type: 'conehead', count: 2 }, { type: 'basic', count: 2 }] },
      { delay: 17, spawns: [{ type: 'conehead', count: 3 }, { type: 'basic', count: 2 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'conehead', count: 4 },
          { type: 'basic', count: 7 },
        ],
      },
    ],
  },

  // Level 4: Introduces Pole Vaulting Zombies -> unlocks Snow Pea
  {
    level: 4,
    name: '撑杆突袭',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: ['sunflower', 'peashooter', 'cherry_bomb', 'wallnut', 'potato_mine'],
    unlocks: 'snow_pea',
    daveIntro:
      '小心！这关来了撑杆跳僵尸，会跳过碰到的第一棵植物！记得提前种点土豆雷或拿便宜植物骗他起跳！',
    waves: [
      { delay: 13, spawns: [{ type: 'basic', count: 1 }] },
      { delay: 15, spawns: [{ type: 'pole_vaulter', count: 1 }] },
      { delay: 15, spawns: [{ type: 'conehead', count: 1 }, { type: 'basic', count: 2 }] },
      { delay: 16, spawns: [{ type: 'pole_vaulter', count: 1 }, { type: 'conehead', count: 1 }] },
      {
        delay: 19,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'pole_vaulter', count: 2 },
          { type: 'conehead', count: 2 },
          { type: 'basic', count: 5 },
        ],
      },
      { delay: 17, spawns: [{ type: 'pole_vaulter', count: 2 }, { type: 'basic', count: 2 }] },
      { delay: 17, spawns: [{ type: 'conehead', count: 3 }, { type: 'pole_vaulter', count: 1 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'pole_vaulter', count: 3 },
          { type: 'conehead', count: 4 },
          { type: 'basic', count: 6 },
        ],
      },
    ],
  },

  // Level 5: Snow Pea shines against fast push -> unlocks Chomper
  {
    level: 5,
    name: '寒冰减速',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: ['sunflower', 'peashooter', 'cherry_bomb', 'wallnut', 'potato_mine', 'snow_pea'],
    unlocks: 'chomper',
    daveIntro:
      '解锁寒冰射手啦！冰豌豆能让僵尸和撑杆手全部变慢动作，配合豌豆射手火力翻倍舒服！',
    waves: [
      { delay: 12, spawns: [{ type: 'basic', count: 2 }] },
      { delay: 14, spawns: [{ type: 'conehead', count: 2 }] },
      { delay: 15, spawns: [{ type: 'pole_vaulter', count: 2 }, { type: 'basic', count: 1 }] },
      { delay: 16, spawns: [{ type: 'conehead', count: 2 }, { type: 'pole_vaulter', count: 1 }] },
      {
        delay: 19,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'pole_vaulter', count: 2 },
          { type: 'conehead', count: 4 },
          { type: 'basic', count: 5 },
        ],
      },
      { delay: 16, spawns: [{ type: 'conehead', count: 3 }, { type: 'pole_vaulter', count: 1 }] },
      { delay: 16, spawns: [{ type: 'pole_vaulter', count: 2 }, { type: 'conehead', count: 2 }, { type: 'basic', count: 2 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'pole_vaulter', count: 3 },
          { type: 'conehead', count: 5 },
          { type: 'basic', count: 7 },
        ],
      },
    ],
  },

  // Level 6: Introduces Newspaper Zombie! -> unlocks Repeater
  {
    level: 6,
    name: '暴走读报',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: ['sunflower', 'peashooter', 'cherry_bomb', 'wallnut', 'potato_mine', 'snow_pea', 'chomper'],
    unlocks: 'repeater',
    daveIntro:
      '注意读报老头！他报纸被打烂后会气到发飙狂奔！寒冰射手减速，或者拿大嘴花一口吞掉最解气！',
    waves: [
      { delay: 12, spawns: [{ type: 'basic', count: 2 }] },
      { delay: 14, spawns: [{ type: 'newspaper', count: 1 }, { type: 'basic', count: 1 }] },
      { delay: 15, spawns: [{ type: 'conehead', count: 2 }, { type: 'newspaper', count: 1 }] },
      { delay: 15, spawns: [{ type: 'pole_vaulter', count: 1 }, { type: 'newspaper', count: 2 }] },
      {
        delay: 19,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'newspaper', count: 3 },
          { type: 'conehead', count: 3 },
          { type: 'basic', count: 5 },
        ],
      },
      { delay: 16, spawns: [{ type: 'newspaper', count: 2 }, { type: 'pole_vaulter', count: 2 }] },
      { delay: 16, spawns: [{ type: 'conehead', count: 3 }, { type: 'newspaper', count: 2 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'newspaper', count: 4 },
          { type: 'pole_vaulter', count: 2 },
          { type: 'conehead', count: 4 },
          { type: 'basic', count: 6 },
        ],
      },
    ],
  },

  // Level 7: Introduces Buckethead Zombies! -> unlocks Jalapeno
  {
    level: 7,
    name: '铁桶来袭',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: ['sunflower', 'peashooter', 'cherry_bomb', 'wallnut', 'potato_mine', 'snow_pea', 'chomper', 'repeater'],
    unlocks: 'jalapeno',
    daveIntro:
      '铁桶僵尸血超级厚！好在双发射手已就位，配合土豆雷、大嘴花和樱桃炸弹，铁桶也得乖乖趴下！',
    waves: [
      { delay: 12, spawns: [{ type: 'basic', count: 2 }] },
      { delay: 14, spawns: [{ type: 'conehead', count: 2 }] },
      { delay: 15, spawns: [{ type: 'buckethead', count: 1 }, { type: 'basic', count: 2 }] },
      { delay: 15, spawns: [{ type: 'newspaper', count: 2 }, { type: 'conehead', count: 1 }] },
      {
        delay: 19,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 2 },
          { type: 'conehead', count: 3 },
          { type: 'basic', count: 6 },
        ],
      },
      { delay: 16, spawns: [{ type: 'buckethead', count: 1 }, { type: 'pole_vaulter', count: 2 }, { type: 'newspaper', count: 1 }] },
      { delay: 16, spawns: [{ type: 'buckethead', count: 2 }, { type: 'conehead', count: 2 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 3 },
          { type: 'newspaper', count: 3 },
          { type: 'conehead', count: 4 },
          { type: 'basic', count: 6 },
        ],
      },
    ],
  },

  // Level 8: Jalapeno debut & mixed heavy assault -> unlocks Threepeater
  {
    level: 8,
    name: '烈焰清场',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: ['sunflower', 'peashooter', 'cherry_bomb', 'wallnut', 'potato_mine', 'snow_pea', 'chomper', 'repeater', 'jalapeno'],
    unlocks: 'threepeater',
    daveIntro:
      '火爆辣椒解锁啦！现在你有 9 种植物可以自由挑 8 张上场，哪行压力大直接一根辣椒烧穿整排！',
    waves: [
      { delay: 12, spawns: [{ type: 'conehead', count: 2 }] },
      { delay: 14, spawns: [{ type: 'pole_vaulter', count: 2 }, { type: 'basic', count: 2 }] },
      { delay: 15, spawns: [{ type: 'buckethead', count: 1 }, { type: 'newspaper', count: 2 }] },
      { delay: 15, spawns: [{ type: 'buckethead', count: 2 }, { type: 'conehead', count: 2 }] },
      {
        delay: 19,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 2 },
          { type: 'pole_vaulter', count: 3 },
          { type: 'newspaper', count: 2 },
          { type: 'basic', count: 6 },
        ],
      },
      { delay: 16, spawns: [{ type: 'buckethead', count: 2 }, { type: 'newspaper', count: 2 }, { type: 'conehead', count: 2 }] },
      { delay: 16, spawns: [{ type: 'pole_vaulter', count: 2 }, { type: 'buckethead', count: 2 }, { type: 'conehead', count: 2 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 4 },
          { type: 'pole_vaulter', count: 3 },
          { type: 'newspaper', count: 3 },
          { type: 'basic', count: 7 },
        ],
      },
    ],
  },

  // Level 9: Full 10-plant Seed Selection! Tactical 2-flag showdown
  {
    level: 9,
    name: '三线火力网',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: [...PLANT_ORDER],
    unlocks: null,
    daveIntro:
      '10 种经典植物全部集齐！三线射手种在中间超霸气，挑好你最顺手的 8 张卡，准备迎接双波大军！',
    waves: [
      { delay: 11, spawns: [{ type: 'conehead', count: 2 }, { type: 'basic', count: 1 }] },
      { delay: 14, spawns: [{ type: 'newspaper', count: 2 }, { type: 'pole_vaulter', count: 1 }] },
      { delay: 14, spawns: [{ type: 'buckethead', count: 2 }, { type: 'basic', count: 2 }] },
      { delay: 15, spawns: [{ type: 'pole_vaulter', count: 2 }, { type: 'conehead', count: 3 }] },
      {
        delay: 18,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 3 },
          { type: 'newspaper', count: 3 },
          { type: 'pole_vaulter', count: 2 },
          { type: 'basic', count: 6 },
        ],
      },
      { delay: 15, spawns: [{ type: 'buckethead', count: 2 }, { type: 'conehead', count: 3 }, { type: 'newspaper', count: 2 }] },
      { delay: 16, spawns: [{ type: 'buckethead', count: 3 }, { type: 'pole_vaulter', count: 2 }, { type: 'basic', count: 3 }] },
      {
        delay: 19,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 5 },
          { type: 'newspaper', count: 4 },
          { type: 'pole_vaulter', count: 3 },
          { type: 'conehead', count: 4 },
          { type: 'basic', count: 6 },
        ],
      },
    ],
  },

  // Level 10: Grand Day Finale — 3 Huge Waves!
  {
    level: 10,
    name: '花园终极保卫战',
    activeRows: [0, 1, 2, 3, 4],
    startingPlants: [...PLANT_ORDER],
    unlocks: null,
    daveIntro:
      '最后一关啦！三波超大规模僵尸来袭，不过有全家猫狗和全套植物助阵，宝宝你肯定稳稳守住咱们的家 ♥',
    waves: [
      { delay: 11, spawns: [{ type: 'conehead', count: 2 }, { type: 'basic', count: 2 }] },
      { delay: 13, spawns: [{ type: 'buckethead', count: 1 }, { type: 'newspaper', count: 2 }] },
      { delay: 14, spawns: [{ type: 'pole_vaulter', count: 2 }, { type: 'conehead', count: 3 }] },
      {
        delay: 18,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 3 },
          { type: 'conehead', count: 4 },
          { type: 'newspaper', count: 2 },
          { type: 'basic', count: 5 },
        ],
      },
      { delay: 15, spawns: [{ type: 'buckethead', count: 2 }, { type: 'pole_vaulter', count: 3 }, { type: 'newspaper', count: 2 }] },
      { delay: 15, spawns: [{ type: 'buckethead', count: 3 }, { type: 'conehead', count: 3 }, { type: 'basic', count: 3 }] },
      {
        delay: 18,
        huge: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 4 },
          { type: 'pole_vaulter', count: 3 },
          { type: 'newspaper', count: 3 },
          { type: 'conehead', count: 4 },
        ],
      },
      { delay: 15, spawns: [{ type: 'buckethead', count: 3 }, { type: 'newspaper', count: 3 }, { type: 'pole_vaulter', count: 2 }] },
      {
        delay: 20,
        huge: true,
        final: true,
        spawns: [
          { type: 'flag', count: 1 },
          { type: 'buckethead', count: 6 },
          { type: 'pole_vaulter', count: 4 },
          { type: 'newspaper', count: 4 },
          { type: 'conehead', count: 5 },
          { type: 'basic', count: 7 },
        ],
      },
    ],
  },
];

export function getAdventureLevel(levelNum) {
  const idx = Math.max(0, Math.min(ADVENTURE_LEVELS.length - 1, Math.floor(levelNum) - 1));
  return ADVENTURE_LEVELS[idx];
}

/**
 * Generates escalating Endless Survival waves (every 5th wave is a Huge Flag Wave).
 */
export function buildEndlessWave(waveIndex) {
  const w = Math.max(1, Math.floor(waveIndex));
  const isHuge = w % 5 === 0;
  const spawns = [];

  if (isHuge) {
    spawns.push({ type: 'flag', count: 1 });
  }

  const budget = Math.round((isHuge ? 8 : 3.5) + w * (isHuge ? 2.4 : 1.15));
  let remaining = budget;

  if (w >= 4) {
    const buckets = Math.min(8, Math.floor(remaining / 5.5));
    if (buckets > 0) {
      spawns.push({ type: 'buckethead', count: buckets });
      remaining -= buckets * 4;
    }
  }
  if (w >= 3) {
    const papers = Math.min(6, Math.floor(remaining / 4.2));
    if (papers > 0) {
      spawns.push({ type: 'newspaper', count: papers });
      remaining -= papers * 2.5;
    }
  }
  if (w >= 2) {
    const vaulters = Math.min(6, Math.floor(remaining / 4));
    if (vaulters > 0) {
      spawns.push({ type: 'pole_vaulter', count: vaulters });
      remaining -= vaulters * 2.5;
    }
  }
  const cones = Math.max(isHuge ? 2 : 0, Math.min(8, Math.floor(remaining / 2.2)));
  if (cones > 0) {
    spawns.push({ type: 'conehead', count: cones });
    remaining -= cones * 1.8;
  }
  const basics = Math.max(1, Math.min(10, Math.ceil(remaining)));
  spawns.push({ type: 'basic', count: basics });

  return {
    delay: w === 1 ? 11 : isHuge ? 18 : Math.max(11, 16 - Math.floor(w / 6)),
    huge: isHuge,
    final: false,
    spawns,
  };
}

export const RECOMMENDED_DECK = [
  'sunflower',
  'peashooter',
  'wallnut',
  'snow_pea',
  'repeater',
  'cherry_bomb',
  'jalapeno',
  'threepeater',
];
