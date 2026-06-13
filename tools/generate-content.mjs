#!/usr/bin/env node
/**
 * 永田町クエスト コンテンツジェネレーター
 * Usage: node tools/generate-content.mjs --theme 霞が関 [--floor 3] [--output js|json] [--dry-run]
 */

import Anthropic from "@anthropic-ai/sdk";
import { writeFileSync } from "fs";
import { resolve } from "path";

// ─── 引数パース ───────────────────────────────────────────────
const argv = process.argv.slice(2);
function getArg(flag, def = null) {
  const i = argv.indexOf(flag);
  return i !== -1 && argv[i + 1] ? argv[i + 1] : def;
}

if (argv.includes("--help") || argv.includes("-h")) {
  console.log(`
永田町クエスト コンテンツジェネレーター

使い方:
  node tools/generate-content.mjs --theme <テーマ> [オプション]
  npm run generate -- --theme <テーマ> [オプション]

オプション:
  --theme <名前>     生成するエリアのテーマ (必須)  例: 霞が関 赤坂 六本木
  --floor <数値>     フロアレベル 1〜5 (デフォルト: 3)。大きいほど敵が強い
  --output js|json   出力形式 (デフォルト: js)
  --out <ファイル>    出力先ファイルパス (省略時は標準出力)
  --dry-run          APIを呼ばずにダミーデータで動作確認
  --help             このヘルプを表示

環境変数:
  ANTHROPIC_API_KEY  Anthropic API キー (必須、--dry-run 時は不要)

例:
  node tools/generate-content.mjs --theme 赤坂 --floor 2 --output js
  node tools/generate-content.mjs --theme 六本木 --floor 4 --out src/generated/roppongi.js
  node tools/generate-content.mjs --theme 霞が関 --dry-run
`);
  process.exit(0);
}

const theme = getArg("--theme") ?? argv.find((a) => !a.startsWith("--"));
const floorNum = parseInt(getArg("--floor", "3"), 10);
const outputFmt = getArg("--output", "js");
const outFile = getArg("--out");
const dryRun = argv.includes("--dry-run");

if (!theme) {
  console.error("エラー: --theme を指定してください (例: --theme 霞が関)\n使い方: node tools/generate-content.mjs --help");
  process.exit(1);
}

if (floorNum < 1 || floorNum > 10 || isNaN(floorNum)) {
  console.error("エラー: --floor は 1〜10 の数値で指定してください");
  process.exit(1);
}

// ─── 既存データ (スケール参考) ────────────────────────────────
const REFERENCE = {
  floors: [
    { name: "永田町のまち", rate: 0.15, difficulty: 1 },
    { name: "国会議事堂・1階", rate: 0.18, difficulty: 2 },
    { name: "国会議事堂・2階", rate: 0.13, difficulty: 3 },
  ],
  enemies: {
    yaji:    { hp: 26, atk: 9,  def: 2,  exp: 12, gold: 180  },
    bunshun: { hp: 22, atk: 12, def: 1,  exp: 14, gold: 220  },
    enjou:   { hp: 36, atk: 8,  def: 4,  exp: 17, gold: 250  },
    kanryou: { hp: 46, atk: 13, def: 6,  exp: 26, gold: 380  },
    sontaku: { hp: 70, atk: 17, def: 10, exp: 48, gold: 800  },
    don:     { hp: 230,atk: 18, def: 10, exp: 999,gold: 30000, boss: true },
  },
};

// ─── プロンプト構築 ───────────────────────────────────────────
const SYSTEM_PROMPT = `あなたは日本の政治風刺RPG「永田町クエスト」のコンテンツデザイナーです。
プレイヤーは女性総理「ぽよ子」として永田町エリアを冒険し、政界の敵と戦うRPGです。
ユーモアと風刺を交えた、クスッと笑えるコンテンツを生成してください。

## ゲームデータ形式

### MAPS (マップ定義)
\`\`\`
{
  name: "マップ名",
  rate: 0.15,          // エンカウント率 0.10〜0.20
  enemies: ["key1", "key2", "key3"],  // 出現する敵のキー
  grid: [              // 文字列の配列。各行は同じ長さ
    "###########",
    "#S.......I#",
    "#.hh...tt.#",
    "#.........#",
    "#..H......#",
    "#.........#",
    "#I......>.#",
    "###########",
  ]
}
\`\`\`

グリッドのタイル記号:
- \`#\` 壁 (通行不可)
- \`.\ \` 床 (歩ける)
- \`S\` プレイヤーのスタート位置 (必須、1つだけ)
- \`>\` 次フロアへの階段/出口 (必須、1つだけ)
- \`h\` 家/建物 (通行不可の装飾)
- \`t\` 木 (通行不可の装飾)
- \`f\` 花 (通れる装飾)
- \`H\` 休憩所 (HP/MP全回復)
- \`I\` アイテム宝箱
- \`Y\` 幽霊NPC (オプション、特殊イベント)
- \`B\` ボスキャラクターの位置 (ボスフロアのみ)

制約:
- グリッドは必ず \`#\` で囲む
- 幅 9〜13、高さ 8〜10 が理想
- \`S\` と \`>\` は必ず \`.\ \` (床) タイルの上に置く
- ボスフロア (isFinal=true) は \`>\` の代わりに \`B\` を使う
- \`h\`, \`t\` は通行不可なので通路を塞がないよう配置する

### ENEMIES (敵定義)
\`\`\`
{
  key: "romaji_id",
  name: "敵の名前",
  glyph: "漢", // 1文字の漢字
  hp: 30,
  atk: 10,
  def: 3,
  exp: 15,
  gold: 200,
  sp: { name: "特殊技の名前", mult: 1.5, p: 0.25 },
  boss: false
}
\`\`\`

難易度ガイドライン (フロアレベル ${floorNum}):
- 雑魚敵: hp ${40 + floorNum * 15}〜${70 + floorNum * 20}, atk ${10 + floorNum * 3}〜${16 + floorNum * 4}, def ${3 + floorNum * 2}〜${8 + floorNum * 3}
- exp ${15 + floorNum * 8}〜${35 + floorNum * 10}, gold ${250 + floorNum * 100}〜${600 + floorNum * 150}
- ボス (boss:true): hp ${120 + floorNum * 50}〜${200 + floorNum * 60}, atk ${20 + floorNum * 3}〜${26 + floorNum * 4}

### STORY_EVENTS (ストーリーイベント)
\`\`\`
{
  floorEnter: "フロアに入ったときのセリフ/ナレーション",
  npcDialogue: ["NPCのセリフ1行目", "NPCのセリフ2行目"],  // Yタイルのイベント
  bossIntro: ["ボス登場セリフ1", "ボス登場セリフ2"],
  bossDefeat: "ボスを倒した後のセリフ",
  itemFound: "アイテム発見時のテキスト例"
}
\`\`\`

## 出力形式
必ず有効なJSONのみを返してください。コードブロックや説明文は不要です。

\`\`\`json
{
  "map": { ...MAPS形式 },
  "enemies": [ ...ENEMIES形式の配列 ],
  "story": { ...STORY_EVENTS形式 }
}
\`\`\``;

const USER_PROMPT = `テーマ「${theme}」のフロア${floorNum}を生成してください。

要件:
- テーマ: ${theme}
- フロアレベル: ${floorNum} (数字が大きいほど強い敵)
- ボスフロア: ${floorNum >= 3 ? "はい (isFinal=true、グリッドに B タイルを含む)" : "いいえ (> で次フロアへ)"}
- 敵は3体生成 (最後の1体はボスフロアのみボス)
- ${theme}らしい日本語の固有名詞・役職・出来事をユーモラスに使用すること
- ストーリーイベントは${theme}の雰囲気に合わせた政治風刺を含めること

JSONのみ返してください。`;

// ─── API呼び出し ──────────────────────────────────────────────
async function generate() {
  console.error(`🗾 テーマ「${theme}」のコンテンツを生成中...`);

  if (dryRun) {
    console.error("(--dry-run モード: APIを呼び出しません)");
    console.log(buildDryRunOutput());
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error("エラー: ANTHROPIC_API_KEY 環境変数が設定されていません");
    process.exit(1);
  }

  const client = new Anthropic({ apiKey });

  let raw;
  try {
    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: USER_PROMPT }],
    });
    raw = msg.content[0].text;
  } catch (err) {
    console.error("API エラー:", err.message);
    process.exit(1);
  }

  // JSONブロックを抽出
  const jsonMatch = raw.match(/```json\s*([\s\S]*?)\s*```/) ?? raw.match(/(\{[\s\S]*\})/);
  const jsonStr = jsonMatch ? jsonMatch[1] : raw;

  let data;
  try {
    data = JSON.parse(jsonStr);
  } catch {
    console.error("JSONパース失敗。生の出力:\n", raw);
    process.exit(1);
  }

  validateAndFix(data);
  output(data);
}

// ─── バリデーション・修正 ─────────────────────────────────────
function validateAndFix(data) {
  const { map, enemies } = data;

  // gridの全行を同じ長さに揃える
  if (map?.grid) {
    const maxLen = Math.max(...map.grid.map((r) => r.length));
    map.grid = map.grid.map((r) => r.padEnd(maxLen, "#"));
  }

  // Sタイルがなければ追加
  if (map?.grid) {
    const hasS = map.grid.some((r) => r.includes("S"));
    if (!hasS) {
      map.grid[1] = "#S" + map.grid[1].slice(2);
      console.error("警告: S タイルが存在しないため自動追加しました");
    }
  }

  // 敵キーをkeyフィールドから取り出してmap.enemiesと整合させる
  if (enemies?.length) {
    map.enemies = enemies.filter((e) => !e.boss).map((e) => e.key);
  }
}

// ─── 出力 ─────────────────────────────────────────────────────
function output(data) {
  let result;
  if (outputFmt === "json") {
    result = JSON.stringify(data, null, 2);
  } else {
    result = toJsModule(data);
  }

  if (outFile) {
    const absPath = resolve(process.cwd(), outFile);
    writeFileSync(absPath, result, "utf8");
    console.error(`✅ 書き出し完了: ${absPath}`);
  } else {
    console.log(result);
  }
}

function toJsModule(data) {
  const { map, enemies, story } = data;

  const gridLines = map.grid.map((r) => `    "${r}",`).join("\n");
  const enemyEntries = enemies
    .map((e) => {
      const boss = e.boss ? ",\n    boss: true" : "";
      return `  ${e.key}: {
    name: "${e.name}", glyph: "${e.glyph}",
    hp: ${e.hp}, atk: ${e.atk}, def: ${e.def}, exp: ${e.exp}, gold: ${e.gold},
    sp: { name: "${e.sp.name}", mult: ${e.sp.mult}, p: ${e.sp.p} }${boss}
  }`;
    })
    .join(",\n");

  const npcLines = story.npcDialogue
    ? story.npcDialogue.map((l) => `      "${l}",`).join("\n")
    : '      "……"';

  const bossIntroLines = story.bossIntro
    ? story.bossIntro.map((l) => `      "${l}",`).join("\n")
    : "";

  return `// ===== 生成コンテンツ: テーマ「${theme}」 フロア${floorNum} =====
// 生成日時: ${new Date().toLocaleString("ja-JP")}
// このファイルを NagatachoRPG.jsx の MAPS/ENEMIES に追記してください

// ── MAPS に追加 ──────────────────────────────────────────────
export const GENERATED_MAP = {
  name: "${map.name}",
  rate: ${map.rate},
  enemies: ${JSON.stringify(map.enemies)},
  grid: [
${gridLines}
  ],
};

// ── ENEMIES に追加 ───────────────────────────────────────────
export const GENERATED_ENEMIES = {
${enemyEntries}
};

// ── ストーリーイベント ────────────────────────────────────────
export const STORY_EVENTS = {
  floorEnter: "${story.floorEnter ?? ""}",
  npcDialogue: [
${npcLines}
  ],
  bossIntro: [
${bossIntroLines}
  ],
  bossDefeat: "${story.bossDefeat ?? ""}",
  itemFound: "${story.itemFound ?? ""}",
};

// ── NagatachoRPG.jsx への適用方法 ──────────────────────────────
//
// 1) MAPS 配列に GENERATED_MAP を追加:
//    const MAPS = [...existingMaps, GENERATED_MAP];
//
// 2) ENEMIES オブジェクトに GENERATED_ENEMIES をマージ:
//    const ENEMIES = { ...existingEnemies, ...GENERATED_ENEMIES };
//
// 3) STORY_EVENTS の各セリフを対応するイベントハンドラーに組み込む
`;
}

// ─── dry-run 用ダミー出力 ────────────────────────────────────
function buildDryRunOutput() {
  const dummyData = {
    map: {
      name: `${theme}のまち`,
      rate: 0.15,
      enemies: ["kanbu", "chinjusha", "kurumiza"],
      grid: [
        "###########",
        "#S..h...I.#",
        "#.hh..tt..#",
        "#.........#",
        "#...H.....#",
        "#.........#",
        "#I......>.#",
        "#.........#",
        "###########",
      ],
    },
    enemies: [
      { key: "kanbu", name: `${theme}の幹部`, glyph: "幹", hp: 50 + floorNum * 15, atk: 12 + floorNum * 3, def: 5 + floorNum * 2, exp: 20 + floorNum * 8, gold: 300 + floorNum * 100, sp: { name: "官僚答弁", mult: 1.5, p: 0.25 } },
      { key: "chinjusha", name: `${theme}の陳情者`, glyph: "陳", hp: 60 + floorNum * 15, atk: 14 + floorNum * 3, def: 6 + floorNum * 2, exp: 25 + floorNum * 8, gold: 400 + floorNum * 100, sp: { name: "書類爆撃", mult: 1.6, p: 0.2 } },
      { key: "kurumiza", name: `${theme}の車座`, glyph: "車", hp: 150 + floorNum * 50, atk: 22 + floorNum * 3, def: 12 + floorNum * 2, exp: 80 + floorNum * 15, gold: 2000 + floorNum * 500, sp: { name: "根回し一撃", mult: 1.8, p: 0.3 }, boss: true },
    ],
    story: {
      floorEnter: `秘書官「総理! ${theme}に不穏な動きがあります!」`,
      npcDialogue: [`亡霊「${theme}を恨み続けて三十年……もう休ませてくれ」`],
      bossIntro: [`${theme}の車座「お前の答弁など、ここでは通用せんぞ」`],
      bossDefeat: `車座「……うむ、よい答弁だった」`,
      itemFound: `${theme}特産の回復薬を発見!`,
    },
  };
  if (outputFmt === "json") return JSON.stringify(dummyData, null, 2);
  return toJsModule(dummyData);
}

generate();
