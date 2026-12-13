// Apostolic Doctrine Data — tags, themes, and sample insights

export const doctrineTags = [
  "Oneness",
  "Salvation (Acts 2:38)",
  "Holiness",
  "Separation",
  "Faith",
  "Revival",
  "Evangelism",
  "Apostolic Identity",
] as const;

export type DoctrineTag = typeof doctrineTags[number];

export interface DoctrinalInsight {
  id: string;
  topic: string;
  apostolicInterpretation: string;
  doctrinalThemes: string[];
  supportingScriptures: { reference: string; connection: string }[];
  preachingAngles: string[];
  relatedResources: string[];
}

export const sampleDoctrinalInsights: DoctrinalInsight[] = [
  {
    id: "di-1",
    topic: "Repentance",
    apostolicInterpretation:
      "Repentance in Apostolic teaching is not merely feeling sorry for sin — it is a complete turning away from sin toward God. It is the first step in the Acts 2:38 salvation experience: 'Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins.' True repentance produces transformation, not just emotion.",
    doctrinalThemes: ["Salvation (Acts 2:38)", "Holiness", "Faith"],
    supportingScriptures: [
      { reference: "Acts 2:38", connection: "Peter's command — repentance as the gateway to new birth" },
      { reference: "Acts 3:19", connection: "Repent and be converted — times of refreshing from the Lord" },
      { reference: "Luke 13:3", connection: "Jesus' warning — repent or perish" },
      { reference: "2 Corinthians 7:10", connection: "Godly sorrow worketh repentance unto salvation" },
      { reference: "Romans 2:4", connection: "The goodness of God leads to repentance" },
    ],
    preachingAngles: [
      "Repentance as the doorway to power — connecting conviction to Spirit infilling",
      "The difference between worldly sorrow and godly repentance",
      "Repentance as a lifestyle, not a one-time event",
      "How repentance unlocks the fullness of Acts 2:38",
    ],
    relatedResources: ["The New Birth", "In Search of Holiness"],
  },
  {
    id: "di-2",
    topic: "The Name of Jesus",
    apostolicInterpretation:
      "The Apostolic Church baptizes in the Name of Jesus Christ, following the pattern established in Acts 2:38, Acts 8:16, Acts 10:48, and Acts 19:5. The Name of Jesus is the revelation of the name of the Father, Son, and Holy Ghost (Matthew 28:19). Colossians 3:17 teaches us to do all things in the name of the Lord Jesus.",
    doctrinalThemes: ["Oneness", "Salvation (Acts 2:38)", "Apostolic Identity"],
    supportingScriptures: [
      { reference: "Acts 4:12", connection: "No other name under heaven given among men for salvation" },
      { reference: "Philippians 2:9-11", connection: "God gave Him a name above every name" },
      { reference: "Colossians 3:17", connection: "Whatsoever ye do, do all in the name of the Lord Jesus" },
      { reference: "Acts 2:38", connection: "Be baptized in the name of Jesus Christ" },
      { reference: "John 14:26", connection: "The Holy Ghost, whom the Father will send in my name" },
    ],
    preachingAngles: [
      "The authority that is carried in the Name of Jesus",
      "Why every church in Acts baptized in Jesus' name",
      "The Name as revelation — connecting Matthew 28:19 to Acts 2:38",
      "Living under the authority of His Name in everyday life",
    ],
    relatedResources: ["The Oneness of God", "The New Birth"],
  },
  {
    id: "di-3",
    topic: "Holiness",
    apostolicInterpretation:
      "Holiness in Apostolic teaching is not legalism — it is a response to God's nature and call. 'Be ye holy; for I am holy' (1 Peter 1:16). Apostolic believers understand that inward holiness should produce outward distinction. Separation from the world is not about rules but about relationship and consecration to God.",
    doctrinalThemes: ["Holiness", "Separation", "Apostolic Identity"],
    supportingScriptures: [
      { reference: "1 Peter 1:15-16", connection: "Be holy in all manner of conversation" },
      { reference: "Romans 12:1-2", connection: "Present your bodies a living sacrifice — be not conformed" },
      { reference: "2 Corinthians 6:17", connection: "Come out from among them and be ye separate" },
      { reference: "Hebrews 12:14", connection: "Follow holiness, without which no man shall see the Lord" },
      { reference: "Titus 2:11-12", connection: "The grace of God teaches us to deny ungodliness" },
    ],
    preachingAngles: [
      "Holiness as identity — who we are, not just what we do",
      "Grace and holiness are not enemies — grace empowers holy living",
      "Raising a generation that embraces consecration",
      "The beauty of separation in a compromising culture",
    ],
    relatedResources: ["In Search of Holiness"],
  },
  {
    id: "di-4",
    topic: "The Holy Spirit",
    apostolicInterpretation:
      "The baptism of the Holy Spirit with the initial evidence of speaking in other tongues is a foundational Apostolic doctrine. Acts 2:4 establishes the pattern: 'They were all filled with the Holy Ghost, and began to speak with other tongues.' This is not optional — it is essential to the new birth experience (John 3:5) and empowerment for service.",
    doctrinalThemes: ["Salvation (Acts 2:38)", "Revival", "Faith"],
    supportingScriptures: [
      { reference: "Acts 2:1-4", connection: "The initial outpouring — the pattern for the church" },
      { reference: "Acts 10:44-46", connection: "Gentiles received the same gift — speaking in tongues" },
      { reference: "Acts 19:1-6", connection: "Ephesian disciples received the Holy Ghost and spoke in tongues" },
      { reference: "John 3:5", connection: "Born of water and Spirit — necessity of Spirit baptism" },
      { reference: "Acts 1:8", connection: "Power to be witnesses — the purpose of the Spirit" },
    ],
    preachingAngles: [
      "Why tongues still matter — the evidence has not changed",
      "The Holy Spirit as the promise of the Father, not just an add-on",
      "Creating an atmosphere for the Spirit to move",
      "Teaching new believers to hunger for the Holy Ghost",
    ],
    relatedResources: ["Spiritual Gifts", "The New Birth"],
  },
];

// Scripture-to-doctrine mapping for Smart Scripture Linking
export const scriptureDoctrineMap: Record<string, {
  themes: string[];
  doctrinalPassages: string[];
  preachingNotes: string;
}> = {
  "John 3:5": {
    themes: ["Salvation (Acts 2:38)", "Revival"],
    doctrinalPassages: ["Acts 2:38", "Titus 3:5", "1 Peter 3:21", "Mark 16:16", "Romans 6:3-4"],
    preachingNotes: "This verse establishes the necessity of water baptism and Spirit baptism. In Apostolic preaching, connect this to Acts 2:38 as the fulfillment of Jesus' teaching on the new birth.",
  },
  "Acts 2:38": {
    themes: ["Salvation (Acts 2:38)", "Oneness", "Revival"],
    doctrinalPassages: ["John 3:5", "Mark 16:16", "Acts 8:16", "Acts 10:48", "Acts 19:5", "Acts 22:16"],
    preachingNotes: "The foundational salvation text for Apostolic doctrine. Peter's answer to 'What shall we do?' — repentance, baptism in Jesus' name, and the gift of the Holy Ghost. Every baptism recorded in Acts follows this pattern.",
  },
  "Acts 2:1-4": {
    themes: ["Revival", "Faith"],
    doctrinalPassages: ["Acts 10:44-46", "Acts 19:6", "Joel 2:28-29", "John 14:16-17"],
    preachingNotes: "The birth of the New Testament church. Emphasize that the same Spirit that fell on the Day of Pentecost is available today. Tongues as the initial evidence is established here.",
  },
  "1 Peter 1:15-16": {
    themes: ["Holiness", "Separation"],
    doctrinalPassages: ["Romans 12:1-2", "2 Corinthians 6:17", "Hebrews 12:14", "Leviticus 11:44"],
    preachingNotes: "God's nature demands a holy people. Apostolic preaching connects inward holiness to outward living — not legalism, but love-driven consecration.",
  },
  "Philippians 2:9-11": {
    themes: ["Oneness", "Apostolic Identity"],
    doctrinalPassages: ["Acts 4:12", "Colossians 3:17", "Isaiah 45:23", "John 14:13-14"],
    preachingNotes: "The exaltation of Jesus' Name. In Oneness theology, this connects to the revelation that Jesus is the Name of the Father, Son, and Holy Ghost.",
  },
};

// Topics & Ideas — sermon starting points any user can pick up and take into the
// Message Builder. Each has a direction, key scriptures, preaching angles and
// suggested titles. `category` must be one of `topicCategories` in mockData.ts;
// the page counts each category from this list, so there is no number to keep
// in step by hand. There are no doctrine tags here on purpose.
export interface EnhancedTopic {
  id: string;
  topic: string;
  category: string;
  doctrinalDirection: string;
  keyScriptures: string[];
  preachingAngles: string[];
  suggestedTitles: string[];
}

export const enhancedTopics: EnhancedTopic[] = [
  {
    id: "t1",
    topic: "When God Is Silent",
    category: "Faith",
    doctrinalDirection: "God's silence is not absence — it is often preparation. Scripture teaches us to trust God's timing and sovereignty, even when we cannot feel His presence.",
    keyScriptures: ["Psalm 13:1-6", "Habakkuk 2:3", "1 Kings 19:12", "Isaiah 55:8-9"],
    preachingAngles: [
      "Silence as a test of faith — will you praise when you can't feel?",
      "The still small voice — God often speaks in the quiet",
      "Waiting seasons produce the deepest breakthroughs",
    ],
    suggestedTitles: ["When Heaven Is Quiet", "The Sound of Silence", "Between the Promise and the Fulfillment", "Learning to Trust What You Can't See"],
  },
  {
    id: "t2",
    topic: "The Cost of Discipleship",
    category: "Discipleship",
    doctrinalDirection: "Discipleship demands total surrender. Jesus didn't call followers — He called disciples. There is a cost to carrying the cross, but the reward far exceeds the sacrifice.",
    keyScriptures: ["Luke 14:27-33", "Matthew 16:24", "Philippians 3:8", "Mark 10:29-30"],
    preachingAngles: [
      "What are you willing to lay down for the calling?",
      "Discipleship vs. casual Christianity",
      "The church needs committed, not comfortable believers",
    ],
    suggestedTitles: ["The Price of the Anointing", "No Cross, No Crown", "Beyond Sunday Morning", "All In or All Out"],
  },
  {
    id: "t3",
    topic: "Fire on the Altar",
    category: "Revival",
    doctrinalDirection: "The fire on the altar in Leviticus represents ongoing devotion and prayer. Churches are built on prayer — when the altar fire goes out, revival dies. Keep the fire burning.",
    keyScriptures: ["Leviticus 6:13", "Romans 12:11", "Acts 2:3", "1 Thessalonians 5:19"],
    preachingAngles: [
      "What happens when the fire goes out — churches without prayer",
      "Rekindling your personal altar",
      "The connection between prayer and the power of the Spirit",
    ],
    suggestedTitles: ["Don't Let the Fire Go Out", "The Unquenchable Flame", "Back to the Altar", "When the Fire Falls"],
  },
  {
    id: "t4",
    topic: "Breaking Generational Patterns",
    category: "Family",
    doctrinalDirection: "A new life in Christ breaks every curse and cycle. If any man be in Christ, he is a new creature: old things pass away and all things become new.",
    keyScriptures: ["Ezekiel 18:20", "2 Corinthians 5:17", "John 8:36", "Galatians 3:13"],
    preachingAngles: [
      "A new creature — the ultimate chain-breaker",
      "You are not defined by your family's past",
      "Freedom is in the Name of Jesus",
    ],
    suggestedTitles: ["The Chain Breaker", "New Blood, New Name", "Free Indeed", "The Cycle Stops Here"],
  },
  {
    id: "t7",
    topic: "Tarry Until",
    category: "Revival",
    doctrinalDirection: "Power is promised, and it is waited for. The upper room came before the street. A church that will not tarry will try to do by effort what only the Spirit can do.",
    keyScriptures: ["Luke 24:49", "Acts 1:8", "Acts 2:1-4", "Joel 2:28"],
    preachingAngles: [
      "The command before the commission — wait first, then go",
      "One accord, one place — what the waiting did to them",
      "The promise is “unto you, and to your children”",
    ],
    suggestedTitles: ["Until", "Ten Days", "The Room Before the Revival", "Endued"],
  },
  {
    id: "t8",
    topic: "Teach Us to Pray",
    category: "Prayer",
    doctrinalDirection: "The disciples never asked Jesus to teach them to preach. They asked Him to teach them to pray. Prayer is learned, and it is learned by doing it.",
    keyScriptures: ["Luke 11:1", "Matthew 6:6", "James 5:16", "1 Thessalonians 5:17"],
    preachingAngles: [
      "They watched Him pray and wanted what He had",
      "The closet before the crowd",
      "Effectual and fervent — prayer that costs something",
    ],
    suggestedTitles: ["Lord, Teach Us", "Shut the Door", "The Closet", "Availeth Much"],
  },
  {
    id: "t9",
    topic: "Holiness Is Not a Costume",
    category: "Holiness",
    doctrinalDirection: "Holiness begins on the inside and works its way out. It is not a look you put on — it is a likeness you grow into, because the One who called you is holy.",
    keyScriptures: ["1 Peter 1:15-16", "Hebrews 12:14", "Romans 12:1-2", "2 Corinthians 7:1"],
    preachingAngles: [
      "“Be ye holy” is a family resemblance before it is anything else",
      "Inside first — a clean heart shows in a clean life",
      "Separation is unto Someone, not only from something",
    ],
    suggestedTitles: ["Be Ye Holy", "Inside Out", "Without Which", "The Family Likeness"],
  },
  {
    id: "t10",
    topic: "As for Me and My House",
    category: "Family",
    doctrinalDirection: "Somebody has to decide for the house. Joshua did not take a vote — he declared. Faith is passed on at the table and on the road, not only in the pew.",
    keyScriptures: ["Joshua 24:15", "Deuteronomy 6:6-7", "Ephesians 6:4", "Psalm 127:1"],
    preachingAngles: [
      "Choose you this day — the decision a house is built on",
      "When thou sittest, when thou walkest — truth in ordinary hours",
      "Except the Lord build the house",
    ],
    suggestedTitles: ["As for Me", "The House That Serves", "Table Talk", "Except the Lord"],
  },
  {
    id: "t11",
    topic: "Remember Now",
    category: "Youth",
    doctrinalDirection: "God asks for the early years, not the leftover ones. Daniel settled it in his heart before the king’s table was ever set in front of him.",
    keyScriptures: ["Ecclesiastes 12:1", "Daniel 1:8", "1 Timothy 4:12", "Psalm 119:9"],
    preachingAngles: [
      "Purposed in his heart — decide before the pressure comes",
      "Let no man despise thy youth — be the example now",
      "The days of thy youth are an offering",
    ],
    suggestedTitles: ["Remember Now", "Purposed", "Before the Table Is Set", "Young and Settled"],
  },
  {
    id: "t12",
    topic: "Come and See",
    category: "Evangelism",
    doctrinalDirection: "The first witnesses had no training. They had met Someone. A witness does not need an argument — a witness tells what he has seen.",
    keyScriptures: ["John 1:46", "John 4:28-29", "Mark 5:19", "Acts 8:35"],
    preachingAngles: [
      "Philip did not debate Nathanael — he invited him",
      "She left her waterpot — the testimony that emptied a city",
      "Go home to thy friends, and tell them",
    ],
    suggestedTitles: ["Come and See", "She Left Her Waterpot", "Tell Them", "Begin at the Same Scripture"],
  },
  {
    id: "t13",
    topic: "The Weapons of Our Warfare",
    category: "Spiritual Warfare",
    doctrinalDirection: "The battle is real, and it is not fought with what the flesh reaches for. Jesus answered every temptation the same way: it is written.",
    keyScriptures: ["2 Corinthians 10:4-5", "Ephesians 6:10-18", "James 4:7", "Matthew 4:1-11"],
    preachingAngles: [
      "Strong holds are thoughts before they are habits",
      "Submit first, then resist — the order matters",
      "It is written — the sword is the Word",
    ],
    suggestedTitles: ["Not Carnal", "It Is Written", "Stand", "Every Thought"],
  },
  {
    id: "t14",
    topic: "Songs in the Night",
    category: "Suffering",
    doctrinalDirection: "Midnight is not the end of the story. Paul and Silas sang before the doors opened, and the prisoners heard them. What you do in the dark preaches.",
    keyScriptures: ["Acts 16:25", "Job 35:10", "Psalm 42:8", "2 Corinthians 4:17"],
    preachingAngles: [
      "They sang with their feet still in the stocks",
      "The prisoners heard them — your midnight has an audience",
      "A light affliction, an eternal weight",
    ],
    suggestedTitles: ["At Midnight", "Songs in the Night", "The Prisoners Heard", "Before the Doors Opened"],
  },
  {
    id: "t15",
    topic: "Hold Up the Hands",
    category: "Leadership",
    doctrinalDirection: "Moses’ hands were heavy. The battle in the valley was decided by who stood beside him on the hill. Every leader needs an Aaron and a Hur, and every saint can be one.",
    keyScriptures: ["Exodus 17:12", "Numbers 11:16-17", "Hebrews 13:17", "1 Thessalonians 5:12-13"],
    preachingAngles: [
      "The battle in the valley follows the hands on the hill",
      "A stone to sit on — practical help is spiritual work",
      "Know them which labour among you",
    ],
    suggestedTitles: ["Heavy Hands", "Aaron and Hur", "On the Hill", "Steady Until Sundown"],
  },
  {
    id: "t16",
    topic: "Continue Stedfastly",
    category: "Discipleship",
    doctrinalDirection: "Three thousand were added in a day, and the next verse tells how they were kept. Coming to Christ is the door. Continuing is the walk.",
    keyScriptures: ["Acts 2:42", "John 8:31", "Colossians 2:6-7", "2 Timothy 2:2"],
    preachingAngles: [
      "Doctrine, fellowship, breaking of bread, prayers — the four things they kept doing",
      "If ye continue in my word, then are ye my disciples indeed",
      "Rooted and built up — growth has a direction",
    ],
    suggestedTitles: ["They Continued", "After the Altar", "Rooted", "Disciples Indeed"],
  },
];
