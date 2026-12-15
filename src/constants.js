/**
 * PopCap PvZ 1 (2009) authentic stats, 5x9 landscape lawn geometry,
 * 10 Day Adventure plants, and 6 classic zombies.
 */

export const WORLD = {
  WIDTH: 960,
  HEIGHT: 480,
  ROWS: 5,
  COLS: 9,
  GRID_LEFT: 148,
  GRID_TOP: 36,
  CELL_W: 84,
  CELL_H: 84,
  MOWER_X: 108,
  MOWER_TRIGGER_X: 132,
  HOUSE_LOSS_X: 62,
  ZOMBIE_SPAWN_X: 942,
};

export const ECONOMY = {
  STARTING_SUN: 50,
  SUN_VALUE: 25,
  FIRST_SKY_SUN_DELAY: 4.5,
  SKY_SUN_INTERVAL: 9.5,
  SUN_LIFETIME: 10.5,
  SUN_HIT_RADIUS: 44, // generous iPhone touch target
  MAX_SEED_SLOTS: 8,
  PEA_SPEED: 380, // logical px/s
  MOWER_SPEED: 540, // charging pet guardian speed
};

export const PLANT_ORDER = [
  'sunflower',
  'peashooter',
  'cherry_bomb',
  'wallnut',
  'potato_mine',
  'snow_pea',
  'chomper',
  'repeater',
  'jalapeno',
  'threepeater',
];

/**
 * Exact PopCap PvZ 1 numerical ratios (1 normal pea = 20 dmg, basic zombie = 200 HP).
 */
export const PLANT_SPECS = {
  sunflower: {
    id: 'sunflower',
    name: '向日葵',
    shortName: '向日葵',
    cost: 50,
    cooldown: 7.5,
    initialCooldown: 0,
    hp: 300,
    firstSunDelay: 6.5,
    sunInterval: 24,
    description: '每隔一段时间生产 25 点阳光，开局必种的经济核心。',
    daveTip: '开局先种两排向日葵，阳光自由才能随便种！',
  },
  peashooter: {
    id: 'peashooter',
    name: '豌豆射手',
    shortName: '豌豆',
    cost: 100,
    cooldown: 7.5,
    initialCooldown: 0,
    hp: 300,
    fireInterval: 1.425,
    damage: 20,
    description: '向本行僵尸发射豌豆，每颗造成 20 点伤害。',
    daveTip: '最靠谱的老伙计，哪行来僵尸就先放一颗！',
  },
  cherry_bomb: {
    id: 'cherry_bomb',
    name: '樱桃炸弹',
    shortName: '樱桃',
    cost: 150,
    cooldown: 50,
    initialCooldown: 18,
    hp: 300,
    fuseTime: 0.95,
    damage: 1800,
    blastRadius: 136, // 3x3 grid radius
    description: '种下瞬间引爆周围 3×3 范围内的所有僵尸！',
    daveTip: '僵尸扎堆别慌，扔颗樱桃炸弹直接全场清静！',
  },
  wallnut: {
    id: 'wallnut',
    name: '坚果墙',
    shortName: '坚果',
    cost: 50,
    cooldown: 30,
    initialCooldown: 10,
    hp: 4000,
    description: '4000 点超高血量，稳稳挡住僵尸保护后排植物。',
    daveTip: '皮糙肉厚的坚果盾牌，放前面给后排争取输出时间！',
  },
  potato_mine: {
    id: 'potato_mine',
    name: '土豆地雷',
    shortName: '土豆雷',
    cost: 25,
    cooldown: 30,
    initialCooldown: 10,
    hp: 300,
    armTime: 14,
    damage: 1800,
    blastRadius: 70,
    description: '仅需 25 阳光！埋地 14 秒蓄力完成，一碰即秒杀铁桶僵尸。',
    daveTip: '前期超省钱神器！提前埋在左边，僵尸走过来正好炸飞！',
  },
  snow_pea: {
    id: 'snow_pea',
    name: '寒冰射手',
    shortName: '寒冰',
    cost: 175,
    cooldown: 7.5,
    initialCooldown: 0,
    hp: 300,
    fireInterval: 1.425,
    damage: 20,
    chillDuration: 10,
    chillFactor: 0.5,
    description: '发射冰豌豆，造成伤害并让僵尸移速与啃咬速度减半 10 秒！',
    daveTip: '冰豌豆能让疯狂冲刺的读报僵尸和撑杆僵尸瞬间冷静！',
  },
  chomper: {
    id: 'chomper',
    name: '大嘴花',
    shortName: '大嘴花',
    cost: 150,
    cooldown: 7.5,
    initialCooldown: 0,
    hp: 300,
    reach: 126, // ~1.5 tiles ahead
    chewTime: 42,
    damage: 1800,
    description: '一口吞掉前方整只僵尸（含铁桶！），咀嚼 42 秒后可再次吞食。',
    daveTip: '种在坚果墙后面最香，坚果抗伤害、大嘴花直接一口闷！',
  },
  repeater: {
    id: 'repeater',
    name: '双发射手',
    shortName: '双发',
    cost: 200,
    cooldown: 7.5,
    initialCooldown: 0,
    hp: 300,
    fireInterval: 1.425,
    burstCount: 2,
    burstGap: 0.18,
    damage: 20,
    description: '每次连发两颗豌豆，单行双倍火力压制！',
    daveTip: '中后期主力输出，一排双发配寒冰，铁桶僵尸也扛不住！',
  },
  jalapeno: {
    id: 'jalapeno',
    name: '火爆辣椒',
    shortName: '辣椒',
    cost: 125,
    cooldown: 50,
    initialCooldown: 20,
    hp: 300,
    fuseTime: 0.85,
    damage: 1800,
    description: '点燃整条草坪，瞬间烧毁一整行的全部僵尸！',
    daveTip: '哪一行防线要崩了，种一根火爆辣椒直接整行清空！',
  },
  threepeater: {
    id: 'threepeater',
    name: '三线射手',
    shortName: '三线',
    cost: 325,
    cooldown: 7.5,
    initialCooldown: 0,
    hp: 300,
    fireInterval: 1.425,
    damage: 20,
    description: '同时向本行、上一行、下一行三条路线发射豌豆！',
    daveTip: '种在中间三行性价比最高，三路齐射超解压！',
  },
};

export const ZOMBIE_SPECS = {
  basic: {
    id: 'basic',
    name: '普通僵尸',
    hp: 200,
    armor: 0,
    armorType: null,
    speed: 17.5, // ~4.8s per 84px tile (PopCap classic)
    dps: 100,
  },
  flag: {
    id: 'flag',
    name: '旗帜僵尸',
    hp: 200,
    armor: 0,
    armorType: null,
    speed: 20.5,
    dps: 100,
  },
  conehead: {
    id: 'conehead',
    name: '路障僵尸',
    hp: 200,
    armor: 370,
    armorType: 'cone',
    speed: 17.5,
    dps: 100,
  },
  pole_vaulter: {
    id: 'pole_vaulter',
    name: '撑杆跳僵尸',
    hp: 500,
    armor: 0,
    armorType: null,
    speed: 32, // sprints until vaulting first plant, then 17.5
    walkSpeedAfterVault: 17.5,
    dps: 100,
    canVault: true,
  },
  buckethead: {
    id: 'buckethead',
    name: '铁桶僵尸',
    hp: 200,
    armor: 1100,
    armorType: 'bucket',
    speed: 17.5,
    dps: 100,
  },
  newspaper: {
    id: 'newspaper',
    name: '读报僵尸',
    hp: 200,
    armor: 150,
    armorType: 'newspaper',
    speed: 17.5,
    enragedSpeed: 38,
    dps: 100,
    enragedDps: 200,
  },
};

export function cellCenterX(col) {
  return WORLD.GRID_LEFT + col * WORLD.CELL_W + WORLD.CELL_W / 2;
}

export function cellCenterY(row) {
  return WORLD.GRID_TOP + row * WORLD.CELL_H + WORLD.CELL_H / 2;
}

export function worldToGrid(x, y) {
  const col = Math.floor((x - WORLD.GRID_LEFT) / WORLD.CELL_W);
  const row = Math.floor((y - WORLD.GRID_TOP) / WORLD.CELL_H);
  if (col < 0 || col >= WORLD.COLS || row < 0 || row >= WORLD.ROWS) {
    return null;
  }
  return { row, col };
}
