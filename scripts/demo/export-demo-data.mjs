#!/usr/bin/env node
// Builds the data the standalone demo runs on (see src/demo/README.md).
//
// Writes demo-public/demo-data/ (git-ignored):
//   bible/<n>.json   one per book (1 = Genesis): KJV text, Strong's-tagged words, cross-references
//   lexicon.json     Strong's number -> [original word, short definition]
//   user.json        the owner's chosen sermons, studies, notes, knowledge base and voice report,
//                    copied under the demo's own user id, plus the reference rows the screens read
//
// Read-only on production: it only runs SELECTs through the Supabase Management API.
//   SUPABASE_ACCESS_TOKEN=sbp_… node scripts/demo/export-demo-data.mjs
// In the Claude cloud the proxy injects the token: NODE_USE_ENV_PROXY=1 node scripts/demo/export-demo-data.mjs

import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";

const REF = "bxsoxypoztuahqffutge";
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN || "proxy-injected";
const OWNER = "69558ec4-5821-4f48-8f80-a28cc57f7a58";
export const DEMO_USER = "de000000-0000-4000-8000-000000000001";
const OUT = path.resolve("demo-public/demo-data");

// The owner's sermons shown in the demo (owner's choice, 2026-12-19: "use my work").
// Duplicates, test rows and unfinished fragments are left out.
const SERMONS = [
  "The God Who Reaches", "From Deliverance to Destiny", "To God Be the Glory", "Behold the Lamb",
  "Saved by Grace", "In The Beginning Was The Word (Good One)", "What Must We Do?", "Born Again (evangelistic)",
  "There Is Therefore Now No Condemnation", "The Blood Still Works", "What Prayer Does", "The Faithfulness of God",
  "The Blessed Man", "Romans Chapter 1: The Gospel That Is Not Ashamed", "THE MEASURE OF FAITH",
  "ROOTED: Men and the Vine", "THE FATHER IS SEEKING", "The Parable of the Sower and the Seed",
  "Whose Report Will You Believe?",
];

const BOOKS = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"];

async function q(sql) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query: sql }),
    });
    if (res.ok) return res.json();
    if (attempt === 3) throw new Error(`${res.status} ${await res.text()}`);
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
  }
}
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

mkdirSync(path.join(OUT, "bible"), { recursive: true });

// ---- Bible, one file per book
for (let i = 0; i < BOOKS.length; i++) {
  const file = path.join(OUT, "bible", `${i + 1}.json`);
  if (existsSync(file) && !process.argv.includes("--fresh")) continue;
  const b = lit(BOOKS[i]);
  const [row] = await q(`select json_build_object(
    'v', (select json_agg(json_build_array(chapter, verse, text_kjv) order by chapter, verse) from verses where book = ${b}),
    's', (select json_agg(json_build_array(chapter, verse,
            (select json_agg(json_build_array(w->>'word', w->>'strongs')) from jsonb_array_elements(words) w)) order by chapter, verse)
          from kjv_strongs where book = ${b}),
    'x', (select json_agg(json_build_array(source_verse, target_verse)) from cross_references
          where source_verse like ${lit(BOOKS[i] + " %")})
  ) j`);
  const j = row.j;
  const x = {};
  for (const [src, tgt] of j.x ?? []) {
    const key = src.slice(BOOKS[i].length + 1); // "3:16"
    if (!/^\d+:\d+$/.test(key)) continue;
    (x[key] ??= []).push(tgt);
  }
  writeFileSync(file, JSON.stringify({ book: BOOKS[i], v: j.v ?? [], s: j.s ?? [], x }));
  console.log(`${i + 1} ${BOOKS[i]}`);
}

// ---- Lexicon
{
  const [row] = await q(`select json_object_agg(strongs_number, json_build_array(word, definition)) j from lexicon`);
  writeFileSync(path.join(OUT, "lexicon.json"), JSON.stringify(row.j));
}

// ---- The owner's work, under the demo's id
const sermonIds = `(select id from sermons where user_id = ${lit(OWNER)} and title in (${SERMONS.map(lit).join(",")}))`;
const own = (t, extra = "") => `select * from ${t} where user_id = ${lit(OWNER)} ${extra}`;
const tables = {
  sermons: `select * from sermons where id in ${sermonIds}`,
  study_entries: own("study_entries"),
  study_results: own("study_results"),
  study_notes: own("study_notes", "and coalesce(content, '') <> 'hello'"),
  study_notes_v2: own("study_notes_v2"),
  knowledge_base_entries: own("knowledge_base_entries"),
  voice_profiles: own("voice_profiles"),
  voice_preferences: own("voice_preferences"),
  phrasebook_v2: own("phrasebook_v2"),
  study_to_message_queue: own("study_to_message_queue"),
  profiles: own("profiles"),
  // Shared reference rows the screens read (not anyone's own data).
  credit_prices: "select * from credit_prices",
  plan_catalog: "select * from plan_catalog",
  victory_field_manuals: "select * from victory_field_manuals",
  victory_area_teachings: "select * from victory_area_teachings",
  victory_guide_sections: "select * from victory_guide_sections",
  message_builder_guide_sections: "select * from message_builder_guide_sections",
};
const user = {};
for (const [t, sql] of Object.entries(tables)) {
  const rows = await q(sql);
  for (const r of rows) {
    if ("user_id" in r && r.user_id === OWNER) r.user_id = DEMO_USER;
    delete r.embedding; // large, and nothing in the demo searches by meaning
  }
  user[t] = rows;
  console.log(`${t}: ${rows.length}`);
}
for (const s of user.sermons) s.title = s.title.replace(/\s*\(Good One\)\s*$/i, "");
for (const p of user.profiles) { p.avatar_url = null; p.victory_pin_hash = null; p.tours_seen = {}; }
writeFileSync(path.join(OUT, "user.json"), JSON.stringify(user));
console.log("done");
