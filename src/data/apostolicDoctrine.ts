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

// Topic enhancement data
export interface EnhancedTopic {
  topic: string;
  doctrinalDirection: string;
  keyScriptures: string[];
  preachingAngles: string[];
  suggestedTitles: string[];
  tags: DoctrineTag[];
}

export const enhancedTopics: EnhancedTopic[] = [
  {
    topic: "When God Is Silent",
    doctrinalDirection: "God's silence is not absence — it is often preparation. Apostolic teaching emphasizes trust in God's timing and sovereignty, even when we cannot feel His presence.",
    keyScriptures: ["Psalm 13:1-6", "Habakkuk 2:3", "1 Kings 19:12", "Isaiah 55:8-9"],
    preachingAngles: [
      "Silence as a test of faith — will you praise when you can't feel?",
      "The still small voice — God often speaks in the quiet",
      "Waiting seasons produce the deepest breakthroughs",
    ],
    suggestedTitles: [
      "When Heaven Is Quiet",
      "The Sound of Silence",
      "Between the Promise and the Fulfillment",
      "Learning to Trust What You Can't See",
    ],
    tags: ["Faith"],
  },
  {
    topic: "The Cost of Discipleship",
    doctrinalDirection: "Apostolic discipleship demands total surrender. Jesus didn't call followers — He called disciples. There is a cost to carrying the cross, but the reward far exceeds the sacrifice.",
    keyScriptures: ["Luke 14:27-33", "Matthew 16:24", "Philippians 3:8", "Mark 10:29-30"],
    preachingAngles: [
      "What are you willing to lay down for the calling?",
      "Discipleship vs. casual Christianity",
      "The church needs committed, not comfortable believers",
    ],
    suggestedTitles: [
      "The Price of the Anointing",
      "No Cross, No Crown",
      "Beyond Sunday Morning",
      "All In or All Out",
    ],
    tags: ["Holiness", "Separation", "Faith"],
  },
  {
    topic: "Fire on the Altar",
    doctrinalDirection: "The fire on the altar in Leviticus represents ongoing devotion and prayer. Apostolic churches are built on prayer — when the altar fire goes out, revival dies. Keep the fire burning.",
    keyScriptures: ["Leviticus 6:13", "Romans 12:11", "Acts 2:3", "1 Thessalonians 5:19"],
    preachingAngles: [
      "What happens when the fire goes out — churches without prayer",
      "Rekindling your personal altar",
      "The connection between prayer and Pentecostal power",
    ],
    suggestedTitles: [
      "Don't Let the Fire Go Out",
      "The Unquenchable Flame",
      "Back to the Altar",
      "When the Fire Falls",
    ],
    tags: ["Revival", "Faith"],
  },
  {
    topic: "Breaking Generational Patterns",
    doctrinalDirection: "The new birth in Jesus breaks every curse and cycle. Through repentance, baptism in Jesus' name, and the infilling of the Holy Ghost, old things pass away and all things become new.",
    keyScriptures: ["Ezekiel 18:20", "2 Corinthians 5:17", "John 8:36", "Galatians 3:13"],
    preachingAngles: [
      "The new birth is the ultimate chain-breaker",
      "You are not defined by your family's past",
      "Freedom is in the Name of Jesus",
    ],
    suggestedTitles: [
      "The Chain Breaker",
      "New Blood, New Name",
      "Free Indeed",
      "The Cycle Stops Here",
    ],
    tags: ["Salvation (Acts 2:38)", "Faith", "Apostolic Identity"],
  },
];
