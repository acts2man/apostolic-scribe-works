/**
 * Geography for the Bible Reader's map panel.
 *
 * Coastlines are real: src/data/maps/*.json is Natural Earth land, clipped to
 * each region by scripts/build-bible-maps.cjs.
 *
 * The inland water and rivers below are NOT survey data. Natural Earth's lake
 * and river layers are not in the world-atlas package, so the Sea of Galilee,
 * the Dead Sea and the Jordan are hand-traced from their real extents and are
 * accurate to roughly a kilometre — enough to orient a reader, not enough to
 * measure anything. The panel says so on its face rather than letting the map
 * imply a precision it does not have.
 *
 * Settlement coordinates are the modern sites of the ancient places. Where a
 * site is disputed (Emmaus, Cana) the conventional identification is used and
 * noted. Distances between them are real; that is the part that matters when
 * you are reading how far someone walked.
 */

export type RegionId = "levant" | "near-east" | "mediterranean";

export interface Place {
  id: string;
  name: string;
  /** [longitude, latitude] */
  at: [number, number];
  /** One line on why this place matters. */
  note?: string;
  /** Larger dot + earlier label priority. */
  major?: boolean;
}

export interface WaterBody {
  id: string;
  name: string;
  /** Closed ring, [lon, lat]. Hand-traced — see the file header. */
  ring: [number, number][];
  /** Where to drop the label, if not the centroid. */
  labelAt?: [number, number];
}

export interface River {
  id: string;
  name: string;
  path: [number, number][];
}

/* ── Places ─────────────────────────────────────────────────────────────── */

export const PLACES: Record<string, Place> = {
  jerusalem:   { id: "jerusalem",   name: "Jerusalem",   at: [35.231, 31.778], major: true,  note: "Temple, trial, crucifixion, Pentecost" },
  bethlehem:   { id: "bethlehem",   name: "Bethlehem",   at: [35.202, 31.705], note: "David's city; the nativity" },
  nazareth:    { id: "nazareth",    name: "Nazareth",    at: [35.304, 32.700], note: "Where Jesus grew up" },
  capernaum:   { id: "capernaum",   name: "Capernaum",   at: [35.575, 32.881], major: true, note: "Base of the Galilean ministry" },
  cana:        { id: "cana",        name: "Cana",        at: [35.339, 32.745], note: "The first sign (site conventional)" },
  bethsaida:   { id: "bethsaida",   name: "Bethsaida",   at: [35.630, 32.911], note: "Home of Philip, Andrew and Peter" },
  tiberias:    { id: "tiberias",    name: "Tiberias",    at: [35.531, 32.790] },
  jericho:     { id: "jericho",     name: "Jericho",     at: [35.444, 31.870], note: "Walls fell; Zacchaeus; blind Bartimaeus" },
  samaria:     { id: "samaria",     name: "Samaria",     at: [35.195, 32.280], note: "Capital of the northern kingdom" },
  sychar:      { id: "sychar",      name: "Sychar",      at: [35.285, 32.213], note: "Jacob's well — the woman at the well" },
  joppa:       { id: "joppa",       name: "Joppa",       at: [34.755, 32.054], note: "Jonah sailed from here; Peter's vision" },
  caesarea:    { id: "caesarea",    name: "Caesarea",    at: [34.892, 32.500], note: "Cornelius; Paul held two years" },
  bethany:     { id: "bethany",     name: "Bethany",     at: [35.262, 31.772], note: "Mary, Martha and Lazarus" },
  emmaus:      { id: "emmaus",      name: "Emmaus",      at: [34.989, 31.839], note: "The road after the resurrection (site conventional)" },
  hebron:      { id: "hebron",      name: "Hebron",      at: [35.095, 31.530], note: "Abraham, Sarah and the patriarchs buried" },
  beersheba:   { id: "beersheba",   name: "Beersheba",   at: [34.791, 31.252], note: "The south edge — 'Dan to Beersheba'" },
  dan:         { id: "dan",         name: "Dan",         at: [35.652, 33.249], note: "The north edge — 'Dan to Beersheba'" },
  shiloh:      { id: "shiloh",      name: "Shiloh",      at: [35.289, 32.056], note: "The tabernacle before the temple" },
  bethel:      { id: "bethel",      name: "Bethel",      at: [35.223, 31.931], note: "Jacob's ladder" },
  gilgal:      { id: "gilgal",      name: "Gilgal",      at: [35.500, 31.880] },
  megiddo:     { id: "megiddo",     name: "Megiddo",     at: [35.184, 32.585], note: "The pass that decided battles" },
  caesareaphilippi: { id: "caesareaphilippi", name: "Caesarea Philippi", at: [35.694, 33.248], note: "'Whom say ye that I am?'" },
  tyre:        { id: "tyre",        name: "Tyre",        at: [35.194, 33.273] },
  sidon:       { id: "sidon",       name: "Sidon",       at: [35.375, 33.560] },
  damascus:    { id: "damascus",    name: "Damascus",    at: [36.292, 33.513], major: true, note: "The road where Saul was struck down" },
  gaza:        { id: "gaza",        name: "Gaza",        at: [34.466, 31.502], note: "The desert road — the Ethiopian eunuch" },

  // Wider Near East
  ur:          { id: "ur",          name: "Ur",          at: [46.103, 30.962], note: "Where Abram was called out" },
  haran:       { id: "haran",       name: "Haran",       at: [39.031, 36.864], note: "Abram's stop on the way" },
  babylon:     { id: "babylon",     name: "Babylon",     at: [44.421, 32.542], major: true, note: "The exile" },
  nineveh:     { id: "nineveh",     name: "Nineveh",     at: [43.153, 36.359], note: "Where Jonah would not go" },
  susa:        { id: "susa",        name: "Shushan (Susa)", at: [48.258, 32.189], note: "Esther; Daniel's vision" },
  memphis:     { id: "memphis",     name: "Memphis",     at: [31.251, 29.845], note: "Egypt of the patriarchs" },
  goshen:      { id: "goshen",      name: "Goshen",      at: [31.800, 30.800], note: "Where Israel settled and grew" },
  sinai:       { id: "sinai",       name: "Mount Sinai", at: [33.973, 28.539], major: true, note: "The law (traditional site)" },
  kadesh:      { id: "kadesh",      name: "Kadesh-barnea", at: [34.418, 30.683], note: "Where the spies' report cost forty years" },
  mtnebo:      { id: "mtnebo",      name: "Mount Nebo",  at: [35.725, 31.768], note: "Moses saw the land from here" },
  tarsus:      { id: "tarsus",      name: "Tarsus",      at: [34.895, 36.917], note: "Paul's home city" },

  // Paul's world / Revelation
  antioch:     { id: "antioch",     name: "Antioch",     at: [36.161, 36.202], major: true, note: "Where they were first called Christians" },
  ephesus:     { id: "ephesus",     name: "Ephesus",     at: [27.341, 37.941], major: true, note: "Three years of Paul's ministry" },
  philippi:    { id: "philippi",    name: "Philippi",    at: [24.287, 41.013], note: "Lydia; the midnight song in prison" },
  thessalonica:{ id: "thessalonica",name: "Thessalonica",at: [22.935, 40.640] },
  athens:      { id: "athens",      name: "Athens",      at: [23.728, 37.984], note: "Mars' hill" },
  corinth:     { id: "corinth",     name: "Corinth",     at: [22.878, 37.906], note: "Eighteen months; two letters" },
  rome:        { id: "rome",        name: "Rome",        at: [12.496, 41.903], major: true, note: "Paul's letter, and his chains" },
  patmos:      { id: "patmos",      name: "Patmos",      at: [26.543, 37.309], note: "John's exile — the Revelation" },
  smyrna:      { id: "smyrna",      name: "Smyrna",      at: [27.142, 38.419] },
  laodicea:    { id: "laodicea",    name: "Laodicea",    at: [29.108, 37.836] },
  colossae:    { id: "colossae",    name: "Colossae",    at: [29.263, 37.790] },
  crete:       { id: "crete",       name: "Crete",       at: [24.809, 35.240], note: "Titus left to set things in order" },
  malta:       { id: "malta",       name: "Melita (Malta)", at: [14.375, 35.937], note: "Shipwreck on the way to Rome" },
  alexandria:  { id: "alexandria",  name: "Alexandria",  at: [29.919, 31.200] },
  jerusalemW:  { id: "jerusalemW",  name: "Jerusalem",   at: [35.231, 31.778], major: true },
};

/* ── Water ──────────────────────────────────────────────────────────────── */

export const WATER: WaterBody[] = [
  {
    id: "galilee",
    name: "Sea of Galilee",
    labelAt: [35.70, 32.80],
    ring: [
      [35.540, 32.884], [35.590, 32.878], [35.628, 32.853], [35.648, 32.816],
      [35.650, 32.780], [35.634, 32.742], [35.600, 32.709], [35.560, 32.700],
      [35.524, 32.718], [35.509, 32.757], [35.512, 32.808], [35.524, 32.853],
    ],
  },
  {
    id: "deadsea",
    name: "Dead Sea",
    labelAt: [35.64, 31.45],
    ring: [
      [35.468, 31.772], [35.528, 31.740], [35.566, 31.660], [35.580, 31.570],
      [35.562, 31.480], [35.512, 31.420], [35.470, 31.380], [35.455, 31.300],
      [35.448, 31.190], [35.432, 31.090], [35.398, 31.010], [35.366, 31.040],
      [35.372, 31.140], [35.392, 31.260], [35.412, 31.390], [35.428, 31.520],
      [35.436, 31.640], [35.446, 31.730],
    ],
  },
];

export const RIVERS: River[] = [
  {
    id: "jordan",
    name: "Jordan",
    path: [
      [35.600, 33.200], [35.588, 33.050], [35.572, 32.920], [35.568, 32.700],
      [35.570, 32.600], [35.552, 32.470], [35.558, 32.330], [35.540, 32.190],
      [35.552, 32.060], [35.536, 31.940], [35.534, 31.850], [35.520, 31.780],
    ],
  },
];

/* ── Scenes ─────────────────────────────────────────────────────────────── */

export interface MapScene {
  id: string;
  region: RegionId;
  title: string;
  blurb: string;
  places: string[];
  /**
   * [west, south, east, north] to frame on.
   *
   * Fitting to the places alone framed the Gospel scene on a narrow north-south
   * strip, so a landscape canvas filled with empty sea either side and the clip
   * edge of the land sheet showed as a straight vertical coastline. These
   * frames are chosen to sit inside their sheet and roughly match the canvas.
   */
  frame: [number, number, number, number];
}

const GOSPEL_SCENE: MapScene = {
  id: "gospels",
  region: "levant",
  title: "Galilee and Judea in the time of Jesus",
  blurb: "Most of the Gospel story happens inside a strip of land you could walk end to end in a week.",
  frame: [32.9, 30.5, 38.5, 34.4],
  places: ["jerusalem", "bethlehem", "nazareth", "capernaum", "cana", "bethsaida", "tiberias", "jericho", "samaria", "sychar", "bethany", "emmaus", "caesarea", "caesareaphilippi", "tyre", "sidon", "joppa"],
};

const JUDEA_SCENE: MapScene = {
  id: "judea",
  region: "levant",
  title: "The land of Israel",
  blurb: "From Dan to Beersheba — the span the Old Testament keeps measuring itself by.",
  frame: [32.6, 29.9, 38.8, 34.3],
  places: ["jerusalem", "bethlehem", "hebron", "beersheba", "dan", "shiloh", "bethel", "gilgal", "jericho", "megiddo", "samaria", "joppa", "gaza", "mtnebo", "damascus"],
};

const PATRIARCH_SCENE: MapScene = {
  id: "patriarchs",
  region: "near-east",
  title: "The Fertile Crescent",
  blurb: "Abram's call took him from Ur to Haran to Canaan — the arc the whole Old Testament is staged on.",
  frame: [29.5, 26.8, 48.8, 40.2],
  places: ["ur", "haran", "babylon", "nineveh", "damascus", "jerusalem", "hebron", "memphis", "goshen", "beersheba"],
};

const EXODUS_SCENE: MapScene = {
  id: "exodus",
  region: "near-east",
  title: "Egypt, Sinai and the wilderness",
  blurb: "Out of Goshen, through the sea, to Sinai — then forty years between Kadesh-barnea and the Jordan.",
  frame: [29.2, 26.6, 38.4, 33.2],
  places: ["goshen", "memphis", "sinai", "kadesh", "beersheba", "mtnebo", "jericho"],
};

const EXILE_SCENE: MapScene = {
  id: "exile",
  region: "near-east",
  title: "Assyria, Babylon and the exile",
  blurb: "The prophets speak into the distance between Jerusalem and the empires that carried her away.",
  frame: [29.5, 27.0, 49.0, 40.5],
  places: ["jerusalem", "samaria", "damascus", "nineveh", "babylon", "susa", "haran", "memphis"],
};

const PAUL_SCENE: MapScene = {
  id: "paul",
  region: "mediterranean",
  title: "Paul's world",
  blurb: "From Antioch outward — the letters follow the roads and the sea lanes of the Roman Empire.",
  frame: [10.6, 29.2, 41.4, 45.2],
  places: ["jerusalemW", "antioch", "tarsus", "ephesus", "philippi", "thessalonica", "athens", "corinth", "rome", "crete", "malta", "patmos", "caesarea", "alexandria"],
};

const REVELATION_SCENE: MapScene = {
  id: "revelation",
  region: "mediterranean",
  title: "Patmos and the seven churches",
  blurb: "John writes from exile to seven real congregations on the roads of western Asia Minor.",
  frame: [11.5, 30.0, 40.5, 44.0],
  places: ["patmos", "ephesus", "smyrna", "laodicea", "colossae", "antioch", "rome"],
};

export const SCENES: MapScene[] = [
  GOSPEL_SCENE, JUDEA_SCENE, PATRIARCH_SCENE, EXODUS_SCENE, EXILE_SCENE, PAUL_SCENE, REVELATION_SCENE,
];

const BOOK_SCENE: Record<string, MapScene> = {};
const assign = (books: string[], scene: MapScene) => books.forEach(b => { BOOK_SCENE[b.toLowerCase()] = scene; });

assign(["Genesis"], PATRIARCH_SCENE);
assign(["Exodus", "Leviticus", "Numbers", "Deuteronomy"], EXODUS_SCENE);
assign([
  "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings",
  "1 Chronicles", "2 Chronicles", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon",
], JUDEA_SCENE);
assign([
  "Ezra", "Nehemiah", "Esther", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel",
  "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk",
  "Zephaniah", "Haggai", "Zechariah", "Malachi", "Job",
], EXILE_SCENE);
assign(["Matthew", "Mark", "Luke", "John"], GOSPEL_SCENE);
assign([
  "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians",
  "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy",
  "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter",
  "1 John", "2 John", "3 John", "Jude",
], PAUL_SCENE);
assign(["Revelation"], REVELATION_SCENE);

/**
 * The map that fits what is being read.
 *
 * Book-level, with two chapter exceptions where one book genuinely moves
 * between worlds: Genesis 1–11 is Mesopotamia before the call of Abram, and
 * Acts 1–12 is still Jerusalem and Judea before Paul goes out.
 */
export function sceneFor(book: string, chapter: number): MapScene {
  const key = (book || "").trim().toLowerCase();
  if (key === "genesis" && chapter <= 11) return PATRIARCH_SCENE;
  if (key === "acts" && chapter <= 12) return GOSPEL_SCENE;
  return BOOK_SCENE[key] ?? JUDEA_SCENE;
}
