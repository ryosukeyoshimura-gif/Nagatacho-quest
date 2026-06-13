import { useState, useEffect, useRef, useCallback } from "react";

// ============ データ定義 ============
const MAPS = [
  {
    name: "永田町のまち",
    rate: 0.15,
    enemies: ["yaji", "bunshun", "enjou"],
    midBoss: "senkyou",
    grid: [
      "###########",
      "#S.hh.t..I#",
      "#..hh.tf..#",
      "#....M....#",
      "#hh.tft.hh#",
      "#hh.tHt.hh#",
      "#...tft...#",
      "#I...f..>##",
      "###########",
    ],
  },
  {
    name: "国会議事堂・1階",
    rate: 0.18,
    enemies: ["kanryou", "zokugiin", "shuisho"],
    midBoss: "iinkai",
    grid: [
      "###########",
      "#S...#..I.#",
      "#.##.#.##.#",
      "#.#..H..#.#",
      "#.#.###.#.#",
      "#.#..M..#.#",
      "#.#####.#.#",
      "#I......#>#",
      "###########",
    ],
  },
  {
    name: "霞が関・省庁街",
    rate: 0.17,
    enemies: ["yosan", "shingi", "kyariya"],
    midBoss: "jimujikan",
    grid: [
      "###########",
      "#S.f.....I#",
      "#.......h.#",
      "#.hh......#",
      "#.........#",
      "#...M..H..#",
      "#.f.......#",
      "#I......>.#",
      "###########",
    ],
  },
  {
    name: "国会議事堂・2階",
    rate: 0.14,
    enemies: ["sontaku", "zokugiin"],
    midBoss: "inaitoso",
    grid: [
      "#########",
      "#...M...#",
      "#.##.##.#",
      "#.#.Y.#.#",
      "#.#.H.#.#",
      "#.##.##.#",
      "#...S...#",
      "#.>.....#",
      "#########",
    ],
  },
  {
    name: "国会議事堂・最深部",
    rate: 0.0,
    enemies: [],
    grid: [
      "###########",
      "#....B....#",
      "#.........#",
      "#....I....#",
      "#.........#",
      "#....H....#",
      "#.........#",
      "#....S....#",
      "###########",
    ],
  },
];

const ENEMIES = {
  yaji:    { name: "ヤジ将軍",       glyph: "野", hp: 26, atk: 9,  def: 2,  exp: 12, gold: 180,  sp: { name: "怒号", mult: 1.5, p: 0.25 } },
  bunshun: { name: "スクープ記者",   glyph: "文", hp: 22, atk: 12, def: 1,  exp: 14, gold: 220,  sp: { name: "一面スクープ", mult: 1.8, p: 0.2 } },
  enjou:   { name: "SNS大炎上",      glyph: "炎", hp: 36, atk: 8,  def: 4,  exp: 17, gold: 250,  sp: { name: "リプ爆撃", mult: 1.4, p: 0.3 } },
  kanryou: { name: "深夜の官僚レイス", glyph: "官", hp: 46, atk: 13, def: 6,  exp: 26, gold: 380,  sp: { name: "想定問答1000ページ", mult: 1.5, p: 0.25 } },
  zokugiin:{ name: "族議員ゴーレム", glyph: "族", hp: 62, atk: 15, def: 9,  exp: 34, gold: 520,  sp: { name: "圧力", mult: 1.6, p: 0.25 } },
  shuisho: { name: "質問主意書の山", glyph: "質", hp: 52, atk: 11, def: 11, exp: 30, gold: 420,  sp: { name: "紙の雪崩", mult: 1.5, p: 0.25 } },
  sontaku: { name: "忖度ナイト",     glyph: "忖", hp: 70, atk: 17, def: 10, exp: 48, gold: 800,  sp: { name: "先回りの一撃", mult: 1.6, p: 0.3 } },
  don:     { name: "派閥のドン",     glyph: "派", hp: 230, atk: 18, def: 10, exp: 999, gold: 30000, sp: { name: "重鎮の圧", mult: 1.8, p: 0.35 }, spList: [{ name: "強めの答弁", mult: 1.7 }, { name: "ドリル答弁", mult: 2.3 }, { name: "伝家の宝刀・解散", mult: 3.6 }], boss: true },
  // 霞が関 通常敵
  yosan:    { name: "予算折衝ゴースト",     glyph: "予", hp: 55, atk: 14, def: 8,  exp: 30, gold: 500,  sp: { name: "概算要求の幻",   mult: 1.5, p: 0.25 } },
  shingi:   { name: "審議拒否マシン",       glyph: "拒", hp: 48, atk: 16, def: 5,  exp: 28, gold: 450,  sp: { name: "欠席戦術",       mult: 1.6, p: 0.2  } },
  kyariya:  { name: "キャリア官僚エリート", glyph: "菁", hp: 65, atk: 13, def: 12, exp: 35, gold: 600,  sp: { name: "東大話法",       mult: 1.4, p: 0.3  } },
  // 中ボス (各フロア1体)
  senkyou:  { name: "選挙参謀レイス",   glyph: "謀", hp: 80,  atk: 15, def: 7,  exp: 55, gold: 900,  sp: { name: "世論操作の呪縛",   mult: 1.6, p: 0.3  }, midBoss: true, defeatLine: "謀「……票より真実が大事な政治家を、最後に見たのはいつだ」" },
  iinkai:   { name: "委員会バロン",     glyph: "委", hp: 110, atk: 17, def: 10, exp: 80, gold: 1400, sp: { name: "審議打ち切り",     mult: 1.7, p: 0.28 }, midBoss: true, defeatLine: "委「……委員会の数だけ、見えない圧力もあると知れ」" },
  jimujikan:{ name: "事務次官ゴーレム", glyph: "務", hp: 145, atk: 20, def: 13, exp: 110,gold: 2000, sp: { name: "前例踏襲の一撃", mult: 1.8, p: 0.28 }, midBoss: true, defeatLine: "務「……前例がなければ、次の前例を作るだけだ」" },
  inaitoso: { name: "院内総務シャドウ", glyph: "総", hp: 175, atk: 22, def: 15, exp: 140,gold: 2800, sp: { name: "根回しの連鎖",   mult: 1.9, p: 0.3  }, midBoss: true, defeatLine: "総「……院内を制するのは、答弁ではなく根回しだ」" },
};

const SKILLS = [
  { id: "kouben",  name: "強めの答弁",       mp: 4,  mult: 1.7, lv: 1, msg: "ぽよ子の強めの答弁!" },
  { id: "kikoenai",name: "聞こえないフリ",   mp: 6,  guard: true, lv: 2, msg: "ぽよ子は聞こえないフリをした! 次の被ダメージ半減!" },
  { id: "drill",   name: "ドリル答弁",       mp: 9,  mult: 2.3, lv: 4, msg: "ぽよ子のドリル答弁! 議場が揺れる!" },
  { id: "kaisan",  name: "伝家の宝刀・解散", mp: 16, mult: 3.6, lv: 6, msg: "ぽよ子は伝家の宝刀を抜いた! 解散ァァァ!!" },
];

const LEVEL_MONOLOGUE = {
  2: "ぽよ子「日本を変える……もう少しで変えられる気がするぽよ!」",
  3: "ぽよ子「国民の声が聞こえる。この答弁で変えてみせるぽよ!」",
  4: "ぽよ子「……改革には、それ相応の時間が必要ぽよ」",
  5: "ぽよ子「現実と理想の間には、合理的な距離感というものがあるぽよ」",
  6: "ぽよ子「私は変わっていません。状況が、そう……合理的に——」",
  7: "ぽよ子「……私は最初から、こういうつもりでしたぽよ」",
};

const ITEMS = {
  kimitsu: { name: "官房機密費(回復薬)", heal: 55 },
  drink:   { name: "議員会館の栄養ドリンク", mp: 22 },
};

const rnd = (a, b) => a + Math.random() * (b - a);
const fmt = (n) => Math.round(n).toLocaleString("ja-JP");

function dmgCalc(atk, def, mult = 1) {
  return Math.max(1, Math.round((atk * mult - def / 2) * rnd(0.85, 1.15)));
}
function expNeed(lv) { return lv * 24; }

function findStart(grid) {
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[r].length; c++)
      if (grid[r][c] === "S") return { r, c };
  return { r: 1, c: 1 };
}

const initGame = () => ({
  phase: "title",
  floor: 0,
  pos: findStart(MAPS[0].grid),
  lv: 1, hp: 60, maxHp: 60, mp: 20, maxMp: 20, atk: 12, def: 6,
  exp: 0, gold: 0,
  items: { kimitsu: 2, drink: 1 },
  picked: {},
  usedSkills: {},
  midBossDone: {},
  bossDone: false,
  yukio: false,
  battle: null,
  busy: false,
  menu: null,
  log: ["─ 永田町RPG ─"],
});

const PALETTE = {
  k: "#1a1c2c", w: "#f4f0e1", s: "#eec39a", r: "#b13e53", o: "#ef7d57",
  y: "#ffcd75", n: "#a7886c", N: "#5d4037", g: "#38b764", G: "#2a7d4f",
  b: "#41a6f6", B: "#3b5dc9", D: "#29366f", l: "#94b0c2", d: "#566c86",
  p: "#cfe3f3", f: "#e58aa0",
};

function Px({ data, size }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const h = data.length;
    const w = Math.max(...data.map((r) => r.length));
    cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    data.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        const col = PALETTE[ch];
        if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
      });
    });
  }, [data]);
  return <canvas ref={ref} style={{ width: size, height: size, imageRendering: "pixelated", display: "block" }} />;
}

const SPR = {
  poyoko: [
    "................",
    "....kkkkkkkk....",
    "...kkkkkkkkkk...",
    "..kkkkkkkkkkkk..",
    "..kksssssssskk..",
    "..kksksssskskk..",
    "..kksssssssskk..",
    "..kksssrrssskk..",
    "...kssssssssk...",
    "....kwwwwwwk....",
    "...krrrrrrrrk...",
    "..krrrrwwrrrrk..",
    "..krrrrwwrrrrk..",
    "..krrrrrrrrrrk..",
    "....kk....kk....",
    "................",
  ],
  yaji: [
    "................",
    "....ssssssss....",
    "..lssssssssssl..",
    "..lsskkskksssl..",
    "..lssksssksssl..",
    "..lssskkkksssl..",
    "...ssskrrksss...",
    "....sskkkkss....",
    "...kDDDDDDDDk...",
    ".sskDDDwwDDDkss.",
    ".sskDDDwwDDDkss.",
    "...kDDDDDDDDk...",
    "...kkkkkkkkkk...",
    "................",
    "................",
    "................",
  ],
  bunshun: [
    "................",
    "...kBBBBBBBBk...",
    "..kBBBBBBBBBBk..",
    "..kkkkkkkkkkkk..",
    "..ksssskkkkkkk..",
    "..ksskskkbbkky..",
    "..ksssskkkkkkk..",
    "...kssssssk.....",
    "..knnnnnnnnnnk..",
    "..knnnnnnnnnnk..",
    "..krrnnnnnnnnk..",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
    "................",
    "................",
  ],
  enjou: [
    "................",
    ".......r........",
    "......rr....r...",
    ".....rrrr..rr...",
    "....rrrrrrrrr...",
    "...rrooooorrr...",
    "...roooyyooorr..",
    "..rrookyykooor..",
    "..rrooyyyyoorr..",
    "...rooyyyyoor...",
    "....royyyyor....",
    "....kkkkkkkk....",
    "....kbbbbbbk....",
    "....kkkkkkkk....",
    "................",
    "................",
  ],
  kanryou: [
    "................",
    ".....kkkkkk.....",
    "....kllllllk....",
    "...kllllllllk...",
    "...klkllllklk...",
    "...kldllldllk...",
    "...kllllllllk...",
    "...klllDDlllk...",
    "...klllDDlllk...",
    "...kllllllllk...",
    "...kl.kl.kl.kl..",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  zokugiin: [
    "................",
    "...kkkkkkkkkk...",
    "..kddddddddddk..",
    "..kdkdddddkddk..",
    "..kddkkkkkdddk..",
    "..kddddddddddk..",
    ".kddddddddddddk.",
    ".kdddDkkkkDdddk.",
    ".kdddDDyyDDdddk.",
    ".kddddddddddddk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  shuisho: [
    "................",
    "................",
    "....kwwwwwww....",
    "...kwwwwwwwww...",
    "...kwkwwwwkww...",
    "..kwwwwwwwwwww..",
    "..kwllwwwllwww..",
    ".kwwwwwwwwwwwww.",
    ".kwllwwwwllwwww.",
    "kwwwwwwwwwwwwwwk",
    "kwwrrwwwwwwwwwwk",
    "kkkkkkkkkkkkkkkk",
    "................",
    "................",
    "................",
    "................",
  ],
  sontaku: [
    "................",
    ".....kkkkkkk....",
    "....klllllllk...",
    "....kkkkkkkkk...",
    "....kkyykkyyk...",
    "....klllllllk...",
    "kDDDkdddddddk...",
    "kDyDkdddddddk...",
    "kDDDkdddddddk...",
    "kDDDkdddddddk...",
    ".kDk.kdddddk....",
    ".....kkkkkkk....",
    "................",
    "................",
    "................",
    "................",
  ],
  don: [
    "................",
    "...kkkkkkkkkk...",
    "..kllllllllllk..",
    "..kllllllllllk..",
    "..kssssssssssk..",
    "..kskkkkskkkksk.",
    "..kssssssssssk..",
    "..ksskkkkksssk..",
    "...kssssssssk...",
    "..kDDDDDDDDDDk..",
    ".kDDDwwrrwwDDDk.",
    ".kDDDDwrrwDDDDk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
  ],
  house: [
    "................",
    ".......kk.......",
    "......krrk......",
    ".....krrrrk.....",
    "....krrrrrrk....",
    "...krrrrrrrrk...",
    "..krrrrrrrrrrk..",
    ".kkkkkkkkkkkkkk.",
    ".kwwwwwwwwwwwwk.",
    ".kwbbwwwwwwbbwk.",
    ".kwbbwwNNwwbbwk.",
    ".kwwwwwNNwwwwwk.",
    ".kwwwwwNNwwwwwk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
  ],
  tree: [
    "................",
    ".....kkkkkk.....",
    "....kggggggk....",
    "...kggggggggk...",
    "..kggggggggggk..",
    "..kgGgggggggGk..",
    "..kggggggggggk..",
    "...kgggGGgggk...",
    "....kkkggkkk....",
    "......kNNk......",
    "......kNNk......",
    "......kNNk......",
    ".....kNNNNk.....",
    "................",
    "................",
    "................",
  ],
  flower: [
    "................",
    "................",
    "................",
    "...ff......yy...",
    "...ff......yy...",
    "....G.......G...",
    "....G.......G...",
    ".g....g....g....",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  rest: [
    "................",
    "................",
    "................",
    ".....p...p......",
    "......p...p.....",
    "................",
    "..kkkkkkkkkkkk..",
    "..kwwwwwwwwwwk..",
    "..kggggggggggk..",
    "..kwwwwwwwwwwk..",
    "...kwwwwwwwwk...",
    "....kkkkkkkk....",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
    "................",
  ],
  chest: [
    "................",
    "..y....y.....y..",
    "................",
    "...kkkkkkkkkk...",
    "..kNnnnnnnnnNk..",
    "..kNnnnnnnnnNk..",
    "..kkkkkkkkkkkk..",
    "..kNNNNyyNNNNk..",
    "..kNNNNyyNNNNk..",
    "..kNNNNNNNNNNk..",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  gate: [
    "................",
    "................",
    ".....kkkkkk.....",
    "....klllllk.....",
    "...kllllllllk...",
    "..kkkkkkkkkkkk..",
    "..kllkDDDDkllk..",
    "..kllkDDDDkllk..",
    "..kllkDDDDkllk..",
    "..kllkDDDDkllk..",
    "..kllkDDDDkllk..",
    "..kllkDDDDkllk..",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
  ],
  stairs: [
    "................",
    ".......yy.......",
    "......yyyy......",
    ".......yy.......",
    "................",
    ".......kkkkkkkk.",
    ".......kllllllk.",
    "....kkkkkkkkkkk.",
    "....kdddddddddk.",
    ".kkkkkkkkkkkkkk.",
    ".kddddddddddddk.",
    ".kkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
    "................",
  ],
  ghost: [
    "................",
    "................",
    ".....kkkkkk.....",
    "....kppppppk....",
    "...kppppppppk...",
    "...kpkppppkpk...",
    "...kppppppppk...",
    "...kpppkkpppk...",
    "...kppppppppk...",
    "...kp.kp.kp.kp..",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  wall: [
    "dddddddkdddddddd",
    "dddddddkdddddddd",
    "dddddddkdddddddd",
    "kkkkkkkkkkkkkkkk",
    "dddkdddddddkdddd",
    "dddkdddddddkdddd",
    "dddkdddddddkdddd",
    "kkkkkkkkkkkkkkkk",
    "dddddddkdddddddd",
    "dddddddkdddddddd",
    "dddddddkdddddddd",
    "kkkkkkkkkkkkkkkk",
    "dddkdddddddkdddd",
    "dddkdddddddkdddd",
    "dddkdddddddkdddd",
    "kkkkkkkkkkkkkkkk",
  ],
  hedge: [
    "gGggggGgggGgggGg",
    "ggGggggggGgggggG",
    "GggggGggggggGggg",
    "ggggGgggGgggggGg",
    "gGggggGgggGgggGg",
    "ggGggggggGgggggG",
    "GggggGggggggGggg",
    "ggggGgggGgggggGg",
    "gGggggGgggGgggGg",
    "ggGggggggGgggggG",
    "GggggGggggggGggg",
    "ggggGgggGgggggGg",
    "gGggggGgggGgggGg",
    "ggGggggggGgggggG",
    "GggggGggggggGggg",
    "ggggGgggGgggggGg",
  ],
  // 中ボスタイルマーカー(M)
  midguard: [
    "................",
    "....rrrrrrrr....",
    "...rrsssssrrr...",
    "...rskkkksrrr...",
    "...rsssssssrr...",
    "...rsrrrrsrrr...",
    "...rssssssrrr...",
    "..rrddddddrrrr..",
    "..rrddddddrrrr..",
    "..rrddddddrrrr..",
    "..rrrrrrrrrrrr..",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  // 通常敵: 霞が関
  yosan: [
    "................",
    ".....pppppp.....",
    "....pppppppp....",
    "....ppkppkpp....",
    "....pppppppp....",
    "....pppllppp....",
    "....pppppppp....",
    "....p.pp.ppp....",
    "....kkkkkkkk....",
    "....kwwwwwwk....",
    "....kwbbwwwk....",
    "....kwwwwwwk....",
    "....kkkkkkkk....",
    "................",
    "................",
    "................",
  ],
  shingi: [
    "................",
    "....kkkkkkkk....",
    "...kddddddddk...",
    "...kddkddkddk...",
    "...kdddddddddk..",
    "...kddrrrrdddk..",
    "...kdddddddddk..",
    "..kdddddddddddk.",
    "..kdddddddddddk.",
    "..kdddddddddddk.",
    "..kkddkdddkddkk.",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  kyariya: [
    "................",
    ".....kkkkkk.....",
    "....ksssssssk...",
    "....ksbbkbbsk...",
    "....ksssssssk...",
    "....kssrrrsk....",
    "....ksssssssk...",
    ".....kkkkkk.....",
    "...kBBBBBBBBk...",
    "...kBByyyBBBk...",
    "...kBByyyBBBk...",
    "...kBBBBBBBBk...",
    "...kkkkkkkkk....",
    "................",
    "................",
    "................",
  ],
  // 中ボス敵スプライト
  senkyou: [
    "................",
    "....kkkkkkkk....",
    "...kppppppppk...",
    "...kpkppppkpk...",
    "...kppppppppk...",
    "...kpprrrrppk...",
    "...kppppppppk...",
    "...kp.kpp.kpk...",
    "..kkkppppppkkk..",
    "..kllllllllllk..",
    "..kllllllllllk..",
    "..kllllllllllk..",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
    "................",
  ],
  iinkai: [
    "................",
    "..kkkkkkkkkk....",
    ".ksssssssssssk..",
    ".kssksskssksk...",
    ".ksssssssssssk..",
    ".kssrrrrrsssk...",
    ".ksssssssssssk..",
    ".kDDDDDDDDDDDk..",
    "kDDDDwwwwDDDDk..",
    "kDDDDwwwwDDDDk..",
    "kDDDDDDDDDDDDk..",
    "kkkkkkkkkkkkkkk.",
    "................",
    "................",
    "................",
    "................",
  ],
  jimujikan: [
    "................",
    "....dddddddd....",
    "...dddddddddd...",
    "...dddkkddkdd...",
    "...dddddddddd...",
    "...ddddrddddd...",
    "...dddddddddd...",
    "..kdddddddddddk.",
    "..kdddDddDddddk.",
    "..kddddDDddddddk",
    "..kdddddddddddk.",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
    "................",
    "................",
  ],
  inaitoso: [
    "................",
    "...kkkkkkkkk....",
    "..kDDDDDDDDDk...",
    "..kDkDDDDkDDk...",
    "..kDrDDDDrDDk...",
    "..kDDDDDDDDDk...",
    "..kDDrrrrrDDk...",
    "..kDDDDDDDDDk...",
    "..kDDDDDDDDDk...",
    "..kDDDDDDDDDk...",
    "...kkDDDDkkkk...",
    "....kDDDDk......",
    "....kkkkkk......",
    "................",
    "................",
    "................",
  ],
};

function PoyoMini({ size = 26 }) {
  return <Px data={SPR.poyoko} size={size} />;
}

function EnemySprite({ k, size = 110 }) {
  return <div style={{ display: "flex", justifyContent: "center" }}><Px data={SPR[k]} size={size} /></div>;
}

function TileArt({ t, size }) {
  const key = { h: "house", t: "tree", f: "flower", H: "rest", I: "chest", gate: "gate", stairs: "stairs", B: "don", Y: "ghost", M: "midguard", wall: "wall", hedge: "hedge" }[t];
  return <Px data={SPR[key]} size={size} />;
}

export default function NagatachoRPG() {
  const [g, setG] = useState(initGame);
  const gRef = useRef(g);
  gRef.current = g;

  const pushLog = (st, ...msgs) => ({ ...st, log: [...st.log, ...msgs].slice(-30) });

  const move = useCallback((dr, dc) => {
    setG((s) => {
      if (s.phase !== "explore" || s.busy) return s;
      const map = MAPS[s.floor];
      const nr = s.pos.r + dr, nc = s.pos.c + dc;
      const tile = map.grid[nr]?.[nc];
      if (!tile || tile === "#" || tile === "h" || tile === "t") return s;
      let st = { ...s, pos: { r: nr, c: nc } };
      const key = `${s.floor}-${nr}-${nc}`;

      if (tile === "I" && !s.picked[key]) {
        const got = Math.random() < 0.6 ? "kimitsu" : "drink";
        st.picked = { ...s.picked, [key]: true };
        st.items = { ...s.items, [got]: s.items[got] + 1 };
        return pushLog(st, `${ITEMS[got].name} を拾った!`);
      }
      if (tile === "Y" && !s.yukio) {
        st.yukio = true;
        st.atk = s.atk + 6;
        return pushLog(st,
          "青白い炎の中に、鎧の武人が浮かび上がった──",
          "霊「……来たか、新しき総理よ。我は伝説の戦士・ゆきお」",
          "霊「かつてドンに政も誇りも追い詰められ、武人の習いに従い自ら腹を切って果てた身……」",
          "霊「だが無念は晴れぬ。我が魂の刀を持っていけ。ドンに、貴殿の答弁を見せてやれ」",
          "★ ゆきおの魂刀を授かった! 攻撃力+6!");
      }
      if (tile === "H") {
        st.hp = st.maxHp; st.mp = st.maxMp;
        return pushLog(st, "休憩所でひと息ついた… HP/MPが全回復した!");
      }
      if (tile === ">") {
        const nf = s.floor + 1;
        st.floor = nf;
        st.pos = findStart(MAPS[nf].grid);
        return pushLog(st, `── ${MAPS[nf].name} に進んだ ──`);
      }
      if (tile === "M" && !s.midBossDone[s.floor]) {
        const ek = map.midBoss;
        const e = ENEMIES[ek];
        st.phase = "battle";
        st.battle = { key: ek, hp: e.hp, maxHp: e.hp, boss: false, midBoss: true, guard: false };
        st.menu = null;
        return pushLog(st, `${e.name} が立ちはだかった!!`);
      }
      if (tile === "B" && !s.bossDone) {
        const e = ENEMIES.don;
        st.phase = "battle";
        st.battle = { key: "don", hp: e.hp, maxHp: e.hp, boss: true, guard: false, enraged: false };
        st.menu = null;
        const intro = ["派閥のドン「……来たか」", "派閥のドン「お前もようやくここまで来たか」"];
        if (s.yukio) intro.push("ドン「……その刀、ゆきおか。亡霊にまで嫌われたもんじゃのう」", "魂刀が静かに震えている──");
        intro.push("派閥のドンが立ちはだかった!!");
        return pushLog(st, ...intro);
      }
      if ((tile === "." || tile === "S") && Math.random() < map.rate) {
        const pool = map.enemies;
        const ek = pool[Math.floor(Math.random() * pool.length)];
        const e = ENEMIES[ek];
        st.phase = "battle";
        st.battle = { key: ek, hp: e.hp, maxHp: e.hp, boss: false, guard: false };
        st.menu = null;
        return pushLog(st, `${e.name} が現れた!`);
      }
      return st;
    });
  }, []);

  useEffect(() => {
    const h = (e) => {
      const k = e.key;
      if (k === "ArrowUp") { e.preventDefault(); move(-1, 0); }
      else if (k === "ArrowDown") { e.preventDefault(); move(1, 0); }
      else if (k === "ArrowLeft") { e.preventDefault(); move(0, -1); }
      else if (k === "ArrowRight") { e.preventDefault(); move(0, 1); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [move]);

  const gainAndCheck = (st, e) => {
    let out = pushLog(st, `${e.name} を打ち負かした! 支持率EXP+${e.exp} 政治資金+${fmt(e.gold)}円`);
    out.exp = st.exp + e.exp;
    out.gold = st.gold + e.gold;
    while (out.exp >= expNeed(out.lv)) {
      out.exp -= expNeed(out.lv);
      out.lv += 1;
      out.maxHp += 13; out.maxMp += 6; out.atk += 3; out.def += 2;
      out.hp = out.maxHp; out.mp = out.maxMp;
      out = pushLog(out, `★ レベル${out.lv}に上がった! 全回復!`);
      const learned = SKILLS.find((sk) => sk.lv === out.lv);
      if (learned) out = pushLog(out, `★ スキル「${learned.name}」を覚えた!`);
      const mono = LEVEL_MONOLOGUE[out.lv];
      if (mono) out = pushLog(out, mono);
    }
    if (st.battle.boss) {
      out.bossDone = true;
      out.phase = "ending";
      out.battle = null;
      return out;
    }
    if (st.battle.midBoss) {
      out.midBossDone = { ...out.midBossDone, [out.floor]: true };
      const e2 = ENEMIES[st.battle.key];
      if (e2.defeatLine) out = pushLog(out, e2.defeatLine);
      out.phase = "explore";
      out.battle = null;
      return out;
    }
    out.phase = "explore";
    out.battle = null;
    return out;
  };

  const enemyTurn = () => {
    setTimeout(() => {
      setG((s) => {
        if (s.phase !== "battle" || !s.battle) return s;
        const e = ENEMIES[s.battle.key];
        let st = { ...s, busy: false, battle: { ...s.battle } };
        let atk = e.atk + (st.battle.enraged ? 5 : 0);
        let mult = 1, label = "の攻撃!";
        if (e.spList && Math.random() < e.sp.p) {
          const sp = e.spList[Math.floor(Math.random() * e.spList.length)];
          mult = sp.mult; label = `の${sp.name}!!`;
        } else if (!e.spList && Math.random() < e.sp.p) {
          mult = e.sp.mult; label = `の${e.sp.name}!!`;
        }
        let dmg = dmgCalc(atk, st.def, mult);
        if (st.battle.guard) { dmg = Math.ceil(dmg / 2); st.battle.guard = false; }
        st.hp = Math.max(0, st.hp - dmg);
        st = pushLog(st, `${e.name}${label} ぽよ子に${dmg}のダメージ`);
        if (st.hp <= 0) {
          st.phase = "gameover";
          st.battle = null;
          return pushLog(st, "ぽよ子は倒れた… 内閣総辞職……");
        }
        if (st.battle.boss && !st.battle.enraged && st.battle.hp < st.battle.maxHp * 0.45) {
          st.battle.enraged = true;
          st = pushLog(st, "派閥のドンの目つきが変わった——「……お前、わしに似てきたな」");
        }
        return st;
      });
    }, 550);
  };

  const playerAttack = (mult = 1, msg = "ぽよ子の答弁!", mpCost = 0, guard = false, skillId = null) => {
    setG((s) => {
      if (s.phase !== "battle" || s.busy || !s.battle) return s;
      if (mpCost > s.mp) return pushLog(s, "MP(政治力)が足りない!");
      const e = ENEMIES[s.battle.key];
      let st = { ...s, busy: true, menu: null, mp: s.mp - mpCost, battle: { ...s.battle } };
      if (skillId) st.usedSkills = { ...st.usedSkills, [skillId]: (st.usedSkills[skillId] || 0) + 1 };
      st = pushLog(st, msg);
      if (guard) {
        st.battle.guard = true;
        st.busy = true;
      } else {
        const dmg = dmgCalc(st.atk, e.def, mult);
        st.battle.hp = Math.max(0, st.battle.hp - dmg);
        st = pushLog(st, `${e.name}に${dmg}のダメージ!`);
        if (st.battle.hp <= 0) {
          st.busy = false;
          return gainAndCheck(st, e);
        }
      }
      return st;
    });
    setTimeout(() => {
      if (gRef.current.phase === "battle" && gRef.current.battle) enemyTurn();
      else setG((s) => ({ ...s, busy: false }));
    }, 60);
  };

  const useItem = (id) => {
    setG((s) => {
      if (s.busy || s.items[id] <= 0) return s;
      let st = { ...s, busy: true, menu: null, items: { ...s.items, [id]: s.items[id] - 1 } };
      const it = ITEMS[id];
      if (it.heal) { st.hp = Math.min(st.maxHp, st.hp + it.heal); st = pushLog(st, `${it.name}を使った! HPが${it.heal}回復!`); }
      if (it.mp) { st.mp = Math.min(st.maxMp, st.mp + it.mp); st = pushLog(st, `${it.name}を飲んだ! MPが${it.mp}回復!`); }
      return st;
    });
    setTimeout(() => {
      if (gRef.current.phase === "battle" && gRef.current.battle) enemyTurn();
      else setG((s) => ({ ...s, busy: false }));
    }, 60);
  };

  const tryRun = () => {
    setG((s) => {
      if (s.busy || !s.battle) return s;
      if (s.battle.boss) return pushLog(s, "ドンからは逃げられない!!");
      if (s.battle.midBoss) return pushLog(s, "立ちはだかる相手から逃げるわけにはいかない!");
      if (Math.random() < 0.6) {
        let st = { ...s, phase: "explore", battle: null, menu: null };
        return pushLog(st, "公用車で颯爽と逃げ出した!");
      }
      return pushLog({ ...s, busy: true }, "逃げられない! 記者に囲まれた!");
    });
    setTimeout(() => {
      if (gRef.current.phase === "battle" && gRef.current.battle && gRef.current.busy) enemyTurn();
    }, 60);
  };

  const reset = () => setG(initGame());
  const begin = () => setG((s) => pushLog({ ...s, phase: "explore" },
    "秘書官「総理! 派閥のドンが議事堂最深部で法案潰しに動いています!」",
    "ぽよ子「日本を変える! ……議事堂まで、跳ばずに歩いて行くぽよ」",
    "── 矢印キー or 十字キーで移動 ──"));

  const map = MAPS[g.floor];
  const e = g.battle ? ENEMIES[g.battle.key] : null;
  const skills = SKILLS.filter((sk) => sk.lv <= g.lv);

  const Bar = ({ val, max, color }) => (
    <div style={{ flex: 1, height: 8, borderRadius: 4, background: "#243648", overflow: "hidden" }}>
      <div style={{ width: `${(val / max) * 100}%`, height: "100%", background: color, transition: "width .3s ease" }} />
    </div>
  );

  const Btn = ({ children, onClick, disabled, accent }) => (
    <button onClick={onClick} disabled={disabled} style={{
      fontFamily: "inherit", fontSize: 13, fontWeight: 700, letterSpacing: "0.06em",
      padding: "10px 12px", borderRadius: 8, cursor: disabled ? "default" : "pointer",
      border: `1px solid ${accent ? "#c8472f" : "#3c4f63"}`,
      background: accent ? "#c8472f" : "rgba(36,54,72,.6)",
      color: disabled ? "#52606f" : accent ? "#f5efe2" : "#dfe6ec",
      opacity: disabled ? 0.5 : 1, transition: "all .15s ease",
    }}>{children}</button>
  );

  return (
    <div style={{
      minHeight: "100vh",
      background: "radial-gradient(ellipse at 50% -10%, #1f3247 0%, #141f2c 55%, #0e1620 100%)",
      color: "#e9e2d0",
      fontFamily: "'DotGothic16', 'Zen Kaku Gothic New', sans-serif",
      display: "flex", flexDirection: "column", alignItems: "center",
      padding: "22px 12px 40px", userSelect: "none",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@700;800&family=Zen+Kaku+Gothic+New:wght@400;500;700&family=DotGothic16&display=swap');
        @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
        @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-5px)} 75%{transform:translateX(5px)} }
        @keyframes rise { from { transform: translateY(10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        button:focus-visible { outline: 2px solid #d9a441; outline-offset: 2px; }
      `}</style>

      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 11, letterSpacing: "0.45em", color: "#8fa3b8", marginBottom: 5 }}>そうりぽよ外伝</div>
        <h1 style={{ fontFamily: "'Shippori Mincho B1', serif", fontSize: "clamp(24px,6.5vw,34px)", margin: 0, letterSpacing: "0.14em", color: "#f0e9d6" }}>
          永田町クエスト<span style={{ color: "#c8472f" }}>。</span>
        </h1>
      </div>

      {g.phase === "title" && (
        <div style={{ textAlign: "center", marginTop: 24, animation: "rise .4s ease", maxWidth: 320 }}>
          <PoyoMini size={72} />
          <p style={{ fontSize: 13, color: "#a9b8c6", lineHeight: 2.1, margin: "18px 0 22px" }}>
            重要法案の採決前夜。<br />
            「派閥のドン」が法案潰しに動き出した。<br />
            女性総理・ぽよ子は永田町を駆け抜け、<br />
            議事堂最深部のドンに立ち向かう──。
          </p>
          <Btn accent onClick={begin}>冒険(国政)に出る</Btn>
        </div>
      )}

      {(g.phase === "explore" || g.phase === "battle") && (
        <div style={{ width: "min(94vw,420px)", background: "rgba(36,54,72,.45)", borderRadius: 10, padding: "10px 14px", marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#a9b8c6", marginBottom: 6 }}>
            <span><b style={{ color: "#f0e9d6" }}>ぽよ子総理</b> Lv.{g.lv}</span>
            <span>資金 {fmt(g.gold)}円</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: 11, width: 64, color: "#8fa3b8" }}>HP {g.hp}/{g.maxHp}</span>
            <Bar val={g.hp} max={g.maxHp} color={g.hp / g.maxHp < 0.3 ? "#c8472f" : "#7fb08d"} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, width: 64, color: "#8fa3b8" }}>MP {g.mp}/{g.maxMp}</span>
            <Bar val={g.mp} max={g.maxMp} color="#6f9fc8" />
          </div>
          <div style={{ fontSize: 10, color: "#5d6d7d", marginTop: 5 }}>次のLvまで EXP {expNeed(g.lv) - g.exp}</div>
        </div>
      )}

      {g.phase === "explore" && (
        <>
          <div style={{ fontSize: 12, letterSpacing: "0.2em", color: "#d9a441", marginBottom: 8 }}>{map.name}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 0, background: "#0b121b", padding: 6, borderRadius: 6, border: "2px solid #f4f0e1", boxShadow: "0 8px 30px rgba(0,0,0,.5)" }}>
            {map.grid.map((row, r) => (
              <div key={r} style={{ display: "flex", gap: 0 }}>
                {row.split("").map((t, c) => {
                  const isP = g.pos.r === r && g.pos.c === c;
                  const picked = g.picked[`${g.floor}-${r}-${c}`];
                  const cell = Math.min(34, Math.floor((Math.min(420, typeof window !== "undefined" ? window.innerWidth * 0.94 : 420) - 16) / row.length) - 2);
                  const town = g.floor === 0;
                  const chk = (r + c) % 2 === 0;
                  let bg = town ? (chk ? "#2a4030" : "#273b2d") : (chk ? "#26384c" : "#223346");
                  let content = null;
                  if (t === "#") content = <TileArt t={town ? "hedge" : "wall"} size={cell} />;
                  if (t === "h" || t === "t" || t === "f") content = <TileArt t={t} size={cell} />;
                  if (t === "H") content = <TileArt t="H" size={cell} />;
                  if (t === "I" && !picked) content = <TileArt t="I" size={cell} />;
                  if (t === ">") content = <TileArt t={town ? "gate" : "stairs"} size={cell} />;
                  if (t === "Y" && !g.yukio) content = <TileArt t="Y" size={cell} />;
                  if (t === "M" && !g.midBossDone[g.floor]) content = <TileArt t="M" size={cell} />;
                  if (t === "B" && !g.bossDone) content = <TileArt t="B" size={cell} />;
                  return (
                    <div key={c} style={{
                      width: cell, height: cell, background: bg,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      {isP ? <PoyoMini size={cell} /> : content}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 54px)", gap: 6, marginTop: 16 }}>
            <div />
            <Btn onClick={() => move(-1, 0)}>▲</Btn>
            <div />
            <Btn onClick={() => move(0, -1)}>◀</Btn>
            <div />
            <Btn onClick={() => move(0, 1)}>▶</Btn>
            <div />
            <Btn onClick={() => move(1, 0)}>▼</Btn>
            <div />
          </div>
        </>
      )}

      {g.phase === "battle" && e && (
        <div style={{ width: "min(94vw,420px)", animation: "rise .3s ease" }}>
          <div style={{
            background: "rgba(11,18,27,.85)", borderRadius: 12, padding: "20px 16px",
            textAlign: "center", border: `1px solid ${g.battle.boss ? "#c8472f" : "#3c4f63"}`,
            animation: g.busy ? "shake .25s ease" : "none",
          }}>
            <div style={{
              filter: g.battle.boss ? "drop-shadow(0 0 18px rgba(200,71,47,.45))" : "none",
              padding: "4px 0",
            }}>
              <EnemySprite k={g.battle.key} size={120} />
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: "0.1em", marginTop: 6, color: "#f0e9d6" }}>{e.name}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 8, maxWidth: 240, margin: "8px auto 0" }}>
              <span style={{ fontSize: 10, color: "#8fa3b8" }}>HP</span>
              <Bar val={g.battle.hp} max={g.battle.maxHp} color="#c8472f" />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            {!g.menu && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <Btn accent disabled={g.busy} onClick={() => playerAttack(1, "ぽよ子の答弁!")}>答弁(攻撃)</Btn>
                <Btn disabled={g.busy} onClick={() => setG((s) => ({ ...s, menu: "skill" }))}>政策(スキル)</Btn>
                <Btn disabled={g.busy} onClick={() => setG((s) => ({ ...s, menu: "item" }))}>アイテム</Btn>
                <Btn disabled={g.busy} onClick={tryRun}>公用車で逃げる</Btn>
              </div>
            )}
            {g.menu === "skill" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {skills.map((sk) => (
                  <Btn key={sk.id} disabled={g.busy || g.mp < sk.mp}
                    onClick={() => playerAttack(sk.mult || 0, sk.msg, sk.mp, sk.guard, sk.id)}>
                    {sk.name} <span style={{ color: "#6f9fc8", fontSize: 11 }}>MP{sk.mp}</span>
                  </Btn>
                ))}
                <Btn onClick={() => setG((s) => ({ ...s, menu: null }))}>もどる</Btn>
              </div>
            )}
            {g.menu === "item" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {Object.entries(ITEMS).map(([id, it]) => (
                  <Btn key={id} disabled={g.busy || g.items[id] <= 0} onClick={() => useItem(id)}>
                    {it.name} ×{g.items[id]}
                  </Btn>
                ))}
                <Btn onClick={() => setG((s) => ({ ...s, menu: null }))}>もどる</Btn>
              </div>
            )}
          </div>
        </div>
      )}

      {g.phase === "ending" && (
        <div style={{ textAlign: "center", marginTop: 24, animation: "rise .5s ease", maxWidth: 360 }}>
          <div style={{ fontFamily: "'Shippori Mincho B1', serif", fontSize: 24, letterSpacing: "0.2em", color: "#d9a441", marginBottom: 14 }}>
            法案、可決<span style={{ color: "#c8472f" }}>。</span>
          </div>
          <p style={{ fontSize: 13, color: "#a9b8c6", lineHeight: 2.1 }}>
            ドン「……ワシの負けじゃ。ええ総理になれよ」<br />
            ぽよ子「最初からそう言えぽよ」<br /><br />
            {g.yukio && <>夜風の中、ゆきおの魂が静かに頷いた気がした。<br />長い無念は、ようやく晴れた──。<br /><br /></>}
            こうして永田町に、つかの間の平和が訪れた。
          </p>

          <div style={{ borderTop: "1px solid #243648", paddingTop: 16, margin: "16px 0", fontSize: 13, lineHeight: 2.4, textAlign: "left" }}>
            <div style={{ color: "#8fa3b8" }}>国民「何が変わったんですか？」</div>
            <div style={{ color: "#f0e9d6" }}>ぽよ子「スキルポイントの振り方です」</div>
          </div>

          <div style={{ border: "1px solid #2d3f52", borderRadius: 6, padding: "14px 16px", textAlign: "left", marginBottom: 16 }}>
            <div style={{ fontSize: 10, color: "#5d6d7d", letterSpacing: "0.25em", marginBottom: 10 }}>── 習得スキルツリー ──</div>
            {SKILLS.map((sk) => {
              const learned = sk.lv <= g.lv;
              const uses = g.usedSkills[sk.id] || 0;
              return (
                <div key={sk.id} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12, lineHeight: 2.2, opacity: learned ? 1 : 0.3 }}>
                  <span style={{ color: learned ? "#d9a441" : "#3c4f63", fontSize: 10 }}>{learned ? "◆" : "◇"}</span>
                  <span style={{ color: "#5d6d7d", minWidth: 28, fontSize: 11 }}>Lv{sk.lv}</span>
                  <span style={{ color: learned ? "#f0e9d6" : "#3c4f63", flex: 1 }}>{sk.name}</span>
                  {learned && (
                    <span style={{ color: uses > 0 ? "#d9a441" : "#5d6d7d", fontSize: 11 }}>
                      {uses > 0 ? `×${uses}` : "未使用"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ fontSize: 12, color: "#8fa3b8", margin: "0 0 20px", lineHeight: 2 }}>
            最終レベル {g.lv} ／ 集めた政治資金 {fmt(g.gold)}円<br />
            <span style={{ fontSize: 10, color: "#5d6d7d" }}>※政治資金はちゃんと収支報告書に記載されました</span>
          </div>
          <Btn accent onClick={reset}>タイトルへ</Btn>
        </div>
      )}

      {g.phase === "gameover" && (
        <div style={{ textAlign: "center", marginTop: 24, animation: "rise .5s ease" }}>
          <div style={{ fontFamily: "'Shippori Mincho B1', serif", fontSize: 24, letterSpacing: "0.2em", color: "#c8472f", marginBottom: 12 }}>
            内閣総辞職<span style={{ color: "#8fa3b8" }}>。</span>
          </div>
          <p style={{ fontSize: 13, color: "#a9b8c6", lineHeight: 2, marginBottom: 20 }}>
            ぽよ子は静かに官邸を後にした……<br />しかし政界に「引退」の二文字はない。
          </p>
          <Btn accent onClick={reset}>再選を目指す(リトライ)</Btn>
        </div>
      )}

      {g.phase !== "title" && (
        <div style={{
          width: "min(94vw,420px)", marginTop: 16, background: "#000",
          border: "2px solid #f4f0e1", borderRadius: 8, padding: "10px 14px",
          fontSize: 13, lineHeight: 1.9, color: "#f4f0e1", minHeight: 76,
        }}>
          {g.log.slice(-4).map((m, i, arr) => (
            <div key={i} style={{ opacity: 0.45 + (i / arr.length) * 0.55 }}>{m}</div>
          ))}
        </div>
      )}
    </div>
  );
}
