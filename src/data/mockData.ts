// Bible books data
export const bibleBooks = [
  { name: "Genesis", chapters: 50, testament: "OT" },
  { name: "Exodus", chapters: 40, testament: "OT" },
  { name: "Leviticus", chapters: 27, testament: "OT" },
  { name: "Numbers", chapters: 36, testament: "OT" },
  { name: "Deuteronomy", chapters: 34, testament: "OT" },
  { name: "Joshua", chapters: 24, testament: "OT" },
  { name: "Judges", chapters: 21, testament: "OT" },
  { name: "Ruth", chapters: 4, testament: "OT" },
  { name: "1 Samuel", chapters: 31, testament: "OT" },
  { name: "2 Samuel", chapters: 24, testament: "OT" },
  { name: "Psalms", chapters: 150, testament: "OT" },
  { name: "Proverbs", chapters: 31, testament: "OT" },
  { name: "Isaiah", chapters: 66, testament: "OT" },
  { name: "Jeremiah", chapters: 52, testament: "OT" },
  { name: "Matthew", chapters: 28, testament: "NT" },
  { name: "Mark", chapters: 16, testament: "NT" },
  { name: "Luke", chapters: 24, testament: "NT" },
  { name: "John", chapters: 21, testament: "NT" },
  { name: "Acts", chapters: 28, testament: "NT" },
  { name: "Romans", chapters: 16, testament: "NT" },
  { name: "1 Corinthians", chapters: 16, testament: "NT" },
  { name: "2 Corinthians", chapters: 13, testament: "NT" },
  { name: "Galatians", chapters: 6, testament: "NT" },
  { name: "Ephesians", chapters: 6, testament: "NT" },
  { name: "Philippians", chapters: 4, testament: "NT" },
  { name: "Colossians", chapters: 4, testament: "NT" },
  { name: "1 Thessalonians", chapters: 5, testament: "NT" },
  { name: "2 Thessalonians", chapters: 3, testament: "NT" },
  { name: "1 Timothy", chapters: 6, testament: "NT" },
  { name: "2 Timothy", chapters: 4, testament: "NT" },
  { name: "Titus", chapters: 3, testament: "NT" },
  { name: "Hebrews", chapters: 13, testament: "NT" },
  { name: "James", chapters: 5, testament: "NT" },
  { name: "1 Peter", chapters: 5, testament: "NT" },
  { name: "2 Peter", chapters: 3, testament: "NT" },
  { name: "1 John", chapters: 5, testament: "NT" },
  { name: "Revelation", chapters: 22, testament: "NT" },
];

export const sampleVerses: Record<string, string[]> = {
  "John 3": [
    "There was a man of the Pharisees, named Nicodemus, a ruler of the Jews:",
    "The same came to Jesus by night, and said unto him, Rabbi, we know that thou art a teacher come from God: for no man can do these miracles that thou doest, except God be with him.",
    "Jesus answered and said unto him, Verily, verily, I say unto thee, Except a man be born again, he cannot see the kingdom of God.",
    "Nicodemus saith unto him, How can a man be born when he is old? can he enter the second time into his mother's womb, and be born?",
    "Jesus answered, Verily, verily, I say unto thee, Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God.",
    "That which is born of the flesh is flesh; and that which is born of the Spirit is spirit.",
    "Marvel not that I said unto thee, Ye must be born again.",
    "The wind bloweth where it listeth, and thou hearest the sound thereof, but canst not tell whence it cometh, and whither it goeth: so is every one that is born of the Spirit.",
    "Nicodemus answered and said unto him, How can these things be?",
    "Jesus answered and said unto him, Art thou a master of Israel, and knowest not these things?",
    "Verily, verily, I say unto thee, We speak that we do know, and testify that we have seen; and ye receive not our witness.",
    "If I have told you earthly things, and ye believe not, how shall ye believe, if I tell you of heavenly things?",
    "And no man hath ascended up to heaven, but he that came down from heaven, even the Son of man which is in heaven.",
    "And as Moses lifted up the serpent in the wilderness, even so must the Son of man be lifted up:",
    "That whosoever believeth in him should not perish, but have eternal life.",
    "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
    "For God sent not his Son into the world to condemn the world; but that the world through him might be saved.",
  ],
  "Acts 2": [
    "And when the day of Pentecost was fully come, they were all with one accord in one place.",
    "And suddenly there came a sound from heaven as of a rushing mighty wind, and it filled all the house where they were sitting.",
    "And there appeared unto them cloven tongues like as of fire, and it sat upon each of them.",
    "And they were all filled with the Holy Ghost, and began to speak with other tongues, as the Spirit gave them utterance.",
    "And there were dwelling at Jerusalem Jews, devout men, out of every nation under heaven.",
    "Now when this was noised abroad, the multitude came together, and were confounded, because that every man heard them speak in his own language.",
    "And they were all amazed and marvelled, saying one to another, Behold, are not all these which speak Galilaeans?",
  ],
  "Romans 8": [
    "There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.",
    "For the law of the Spirit of life in Christ Jesus hath made me free from the law of sin and death.",
    "For what the law could not do, in that it was weak through the flesh, God sending his own Son in the likeness of sinful flesh, and for sin, condemned sin in the flesh:",
    "That the righteousness of the law might be fulfilled in us, who walk not after the flesh, but after the Spirit.",
    "For they that are after the flesh do mind the things of the flesh; but they that are after the Spirit the things of the Spirit.",
  ],
};

export const translations = ["KJV", "NKJV", "ESV", "Apostolic Study"];

export const sermonDrafts = [
  {
    id: "1",
    title: "Faith in the Fire",
    scripture: "Daniel 3:16-18",
    date: "2026-04-05",
    status: "draft" as const,
    topic: "Faith",
    audience: "General",
  },
  {
    id: "2",
    title: "The Power of Pentecost",
    scripture: "Acts 2:1-4",
    date: "2026-04-01",
    status: "complete" as const,
    topic: "Holy Spirit",
    audience: "Believers",
  },
  {
    id: "3",
    title: "Identity in Christ",
    scripture: "Ephesians 2:10",
    date: "2026-03-28",
    status: "draft" as const,
    topic: "Identity",
    audience: "Youth",
  },
];

export const apostolicResources = [
  {
    id: "1",
    title: "The Oneness of God",
    author: "David K. Bernard",
    type: "Doctrine",
    category: "Oneness",
    description: "A comprehensive study of the monotheistic theology of the Apostolic faith.",
  },
  {
    id: "2",
    title: "In Search of Holiness",
    author: "David K. Bernard",
    type: "Book",
    category: "Holiness",
    description: "A practical guide to holy living in a modern world.",
  },
  {
    id: "3",
    title: "The New Birth",
    author: "David K. Bernard",
    type: "Doctrine",
    category: "Acts 2:38",
    description: "Understanding repentance, baptism in Jesus' name, and the gift of the Holy Ghost.",
  },
  {
    id: "4",
    title: "Spiritual Gifts",
    author: "Kenneth Haney",
    type: "Sermon",
    category: "Pentecost",
    description: "An exploration of the gifts of the Spirit in the apostolic church.",
  },
  {
    id: "5",
    title: "Apostolic Leadership",
    author: "James L. Tyson",
    type: "Article",
    category: "Leadership",
    description: "Principles of biblical leadership for the modern minister.",
  },
  {
    id: "6",
    title: "Prayer: The Foundation of Revival",
    author: "T.F. Tenney",
    type: "Sermon",
    category: "Prayer",
    description: "A powerful call to return to fervent, effectual prayer.",
  },
];

export const topicCategories = [
  { name: "Doctrine", icon: "BookOpen", count: 24 },
  { name: "Revival", icon: "Flame", count: 18 },
  { name: "Discipleship", icon: "Users", count: 15 },
  { name: "Youth", icon: "Sparkles", count: 12 },
  { name: "Family", icon: "Heart", count: 20 },
  { name: "Holiness", icon: "Crown", count: 16 },
  { name: "Prayer", icon: "HandMetal", count: 22 },
  { name: "Faith", icon: "Shield", count: 19 },
  { name: "Leadership", icon: "Star", count: 11 },
  { name: "Evangelism", icon: "Globe", count: 14 },
  { name: "Spiritual Warfare", icon: "Swords", count: 9 },
  { name: "Suffering", icon: "CloudRain", count: 8 },
];

export const sampleIllustrations = [
  {
    id: "1",
    title: "The Eagle and the Storm",
    category: "Faith",
    preview: "While other birds flee from storms, eagles use the wind to soar higher. When life's storms come...",
    emotion: "Courage",
  },
  {
    id: "2",
    title: "The Refiner's Fire",
    category: "Suffering",
    preview: "A silversmith holds the silver in the hottest part of the flame. He watches carefully, because if left too long...",
    emotion: "Hope",
  },
  {
    id: "3",
    title: "The Lighthouse Keeper",
    category: "Evangelism",
    preview: "In the 1800s, a lighthouse keeper noticed a ship heading toward the rocks. Despite the raging storm...",
    emotion: "Urgency",
  },
  {
    id: "4",
    title: "Broken Pottery, Beautiful Mosaic",
    category: "Redemption",
    preview: "In Japan, the art of Kintsugi repairs broken pottery with gold. The cracks become the most beautiful part...",
    emotion: "Restoration",
  },
];

// Knowledge Base - Sermon Uploads
export interface SermonUpload {
  id: string;
  title: string;
  date: string;
  scripture: string[];
  topics: string[];
  tone: string;
  audience: string;
  series?: string;
  type: "Transcript" | "Notes" | "Outline" | "Manuscript";
  wordCount: number;
  doctrine?: string[];
}

export const sermonUploads: SermonUpload[] = [
  {
    id: "su-1",
    title: "Faith in the Fire",
    date: "2026-03-22",
    scripture: ["Daniel 3:16-18", "Hebrews 11:1"],
    topics: ["Faith", "Perseverance", "Trust"],
    tone: "Revival",
    audience: "General",
    series: "Furnace Series",
    type: "Transcript",
    wordCount: 4200,
    doctrine: ["Faith", "Holiness"],
  },
  {
    id: "su-2",
    title: "The Cost of Discipleship",
    date: "2026-03-08",
    scripture: ["Luke 14:27-33", "Matthew 16:24"],
    topics: ["Discipleship", "Commitment", "Sacrifice"],
    tone: "Teaching",
    audience: "Leaders",
    series: "Following Jesus",
    type: "Manuscript",
    wordCount: 5800,
    doctrine: ["Discipleship"],
  },
  {
    id: "su-3",
    title: "When God Is Silent",
    date: "2026-02-14",
    scripture: ["Psalm 13:1-6", "Habakkuk 2:3"],
    topics: ["Waiting", "Faith", "Patience"],
    tone: "Pastoral",
    audience: "General",
    type: "Transcript",
    wordCount: 3600,
    doctrine: ["Faith"],
  },
  {
    id: "su-4",
    title: "The Power of Pentecost",
    date: "2026-01-28",
    scripture: ["Acts 2:1-4", "Acts 2:38-39"],
    topics: ["Holy Spirit", "Power", "Revival"],
    tone: "Revival",
    audience: "General",
    series: "Foundations",
    type: "Notes",
    wordCount: 2900,
    doctrine: ["Pentecost", "Acts 2:38"],
  },
  {
    id: "su-5",
    title: "Identity in Christ",
    date: "2026-01-12",
    scripture: ["2 Corinthians 5:17", "Ephesians 2:10"],
    topics: ["Identity", "New Creation", "Purpose"],
    tone: "Teaching",
    audience: "Youth",
    series: "Youth Revival",
    type: "Transcript",
    wordCount: 3100,
    doctrine: ["Identity in Christ"],
  },
  {
    id: "su-6",
    title: "Holiness in a Hostile World",
    date: "2025-12-20",
    scripture: ["1 Peter 1:15-16", "Romans 12:1-2"],
    topics: ["Holiness", "Separation", "Consecration"],
    tone: "Prophetic",
    audience: "General",
    type: "Outline",
    wordCount: 1800,
    doctrine: ["Holiness", "Separation"],
  },
  {
    id: "su-7",
    title: "The Name Above Every Name",
    date: "2025-11-30",
    scripture: ["Philippians 2:9-11", "Acts 4:12", "Colossians 3:17"],
    topics: ["Jesus Name", "Authority", "Salvation"],
    tone: "Revival",
    audience: "Evangelistic",
    series: "The Name",
    type: "Transcript",
    wordCount: 4500,
    doctrine: ["Oneness", "Acts 2:38"],
  },
];

export const voiceProfile = {
  confidence: 78,
  level: "Medium-High" as const,
  totalUploads: 7,
  totalWords: 25900,
  tones: [
    { name: "Revival", percentage: 35 },
    { name: "Teaching", percentage: 30 },
    { name: "Pastoral", percentage: 20 },
    { name: "Prophetic", percentage: 15 },
  ],
  styleTraits: ["Structured", "Scripture-heavy", "Narrative-driven", "Builds to climax", "Altar-focused"],
  commonThemes: ["Faith", "Holiness", "Identity in Christ", "Holy Spirit Power", "Consecration"],
  favoriteScriptures: ["Acts 2:38", "Daniel 3:16-18", "Hebrews 11:1", "Romans 12:1-2", "Philippians 2:9-11"],
  summary: "Expository with prophetic edge. You favor structured outlines that build through narrative tension toward a climactic altar moment. Heavy scripture anchoring with modern application.",
};

export const commentaryData = {
  "John 3:5": {
    title: "Born of Water and the Spirit",
    content: "This verse establishes the necessity of water baptism and Spirit baptism for entrance into the kingdom of God. The Apostolic understanding connects this directly to Acts 2:38.",
    crossRefs: ["Acts 2:38", "Titus 3:5", "1 Peter 3:21", "Mark 16:16"],
    greek: {
      word: "γεννηθῇ",
      transliteration: "gennēthē",
      definition: "to be born, to be begotten; to be brought forth",
      morphology: "Verb - Aorist Subjunctive Passive - 3rd Person Singular",
    },
  },
};
