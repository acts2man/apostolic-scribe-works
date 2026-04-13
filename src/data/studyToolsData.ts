// Study Tools Deep Content Data

export interface CommentarySection {
  title: string;
  icon: string;
  content: string;
}

export interface WordStudyEntry {
  english: string;
  original: string;
  transliteration: string;
  pronunciation: string;
  language: "Greek" | "Hebrew";
  lexicalMeaning: string;
  contextualMeaning: string;
  whyItMatters: string;
  deeperInsight: string;
}

export interface CrossReference {
  ref: string;
  text: string;
  relevance: string;
  category: "doctrinal" | "thematic" | "fulfillment" | "manifestation" | "prophecy" | "parallel";
}

export interface CrossRefGroup {
  title: string;
  refs: CrossReference[];
}

export interface DoctrinalSection {
  title: string;
  icon: string;
  content: string;
}

export interface TopicalChain {
  title: string;
  verses: { ref: string; text: string }[];
  progression: string;
  whyItMatters: string;
  takeaway: string;
}

export interface StudyToolsVerse {
  reference: string;
  text: string;
  commentary: CommentarySection[];
  wordStudies: WordStudyEntry[];
  crossRefGroups: CrossRefGroup[];
  doctrinalSections: DoctrinalSection[];
  topicalChains: TopicalChain[];
}

export const studyToolsVerses: Record<string, StudyToolsVerse> = {
  "John 3:5": {
    reference: "John 3:5",
    text: "Jesus answered, Verily, verily, I say unto thee, Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God.",
    commentary: [
      {
        title: "Big Picture Summary",
        icon: "Eye",
        content: "John 3:5 is one of the most theologically significant statements Jesus ever made. Spoken privately to Nicodemus — a ruler of the Jews — this verse lays out the absolute requirement for kingdom entrance. Jesus is not offering a suggestion or preference. He is establishing a divine mandate: the new birth consists of water and Spirit. This is not metaphorical language or poetic flourish. Jesus is describing the mechanics of spiritual regeneration in language that Nicodemus, a teacher of Israel, should have understood from the prophetic witness of the Old Testament.\n\nThe significance of this verse cannot be overstated. It connects directly to the fulfillment that unfolds in Acts 2, where water baptism in the name of Jesus Christ and the infilling of the Holy Spirit become the lived reality of what Jesus described here. This verse is the doctrinal blueprint; Acts 2:38 is its construction.",
      },
      {
        title: "Immediate Context",
        icon: "BookOpen",
        content: "Nicodemus came to Jesus by night — a detail that may suggest secrecy, spiritual darkness, or both. He acknowledged Jesus as a teacher from God based on the miracles. But Jesus immediately bypassed the compliment and went to the heart of the matter: 'Except a man be born again, he cannot see the kingdom of God' (v.3).\n\nNicodemus misunderstood, thinking in natural terms — physical re-entry into a mother's womb. Jesus corrected him with greater precision in verse 5, distinguishing between water and Spirit as two essential elements of the new birth. The conversation reveals the gap between religious knowledge and spiritual revelation. Nicodemus had position, education, and tradition — but he lacked the new birth experience that Jesus was describing.",
      },
      {
        title: "Verse Explanation",
        icon: "FileText",
        content: "The phrase 'born of water' refers to water baptism — the immersion of a repentant believer in the name of Jesus Christ for the remission of sins (Acts 2:38). This is not a reference to natural birth, amniotic fluid, or ceremonial washing. Jesus is describing a spiritual transaction rooted in obedience.\n\nThe phrase 'born of the Spirit' refers to receiving the Holy Ghost, evidenced by speaking in other tongues as the Spirit gives utterance (Acts 2:4). This is the Spirit's sovereign work of regeneration — the moment a person is sealed, indwelt, and transformed from the inside out.\n\nThe word 'cannot' is absolute. Jesus did not say it would be difficult or unlikely. He said entrance into the kingdom is impossible without this experience. The double 'verily, verily' (amen, amen) underscores the gravity and finality of this declaration.",
      },
      {
        title: "What God Is Revealing",
        icon: "Lightbulb",
        content: "God is revealing that salvation is not achieved through human effort, religious affiliation, moral improvement, or intellectual assent. It is a supernatural transformation that requires specific acts of obedience — water baptism and Spirit baptism. This revelation demolishes the notion that sincerity alone is sufficient or that multiple paths lead to the same destination.\n\nGod is also revealing that the kingdom has an entrance — and that entrance has conditions. Grace does not eliminate the requirement; grace provides the power to meet it. The new birth is God's gift, but it is received through obedience to the gospel (Acts 2:38).",
      },
      {
        title: "What This Produces In The Believer",
        icon: "Heart",
        content: "When a person is born of water and of the Spirit, a complete transformation occurs. The old nature is buried in baptism, and a new creation emerges. The indwelling of the Holy Spirit produces power for living, guidance for decision-making, comfort in trial, and boldness for witness.\n\nThis experience produces settled assurance — the believer knows they have met God's requirement. It eliminates guesswork about salvation and replaces it with the witness of the Spirit (Romans 8:16). The new birth also produces hunger for holiness, sensitivity to sin, love for truth, and connection to the body of Christ.",
      },
      {
        title: "Why This Matters",
        icon: "AlertTriangle",
        content: "This verse matters because it establishes a non-negotiable standard. In a world of religious pluralism and watered-down theology, John 3:5 draws a clear line. Kingdom entrance is not optional, symbolic, or subjective — it is defined by the words of Jesus himself.\n\nFor the minister, this verse is foundational for preaching salvation. For the believer, it is the anchor of assurance. For the seeker, it is the roadmap to God. Any theology that bypasses water baptism or Spirit baptism must contend with the absolute language of this verse: 'he cannot enter into the kingdom of God.'",
      },
    ],
    wordStudies: [
      {
        english: "born",
        original: "γεννηθῇ",
        transliteration: "gennēthē",
        pronunciation: "ghen-nay-THAY",
        language: "Greek",
        lexicalMeaning: "To beget, to bring forth, to generate. From γεννάω (gennaō) — to cause to come into being.",
        contextualMeaning: "In John 3:5, this word describes a spiritual regeneration — a complete new beginning. Jesus uses it in the passive voice, meaning the person does not birth themselves; they are birthed by God through obedience to the gospel.",
        whyItMatters: "The passive voice is critical. The new birth is not self-generated. A person cannot save themselves. God does the regenerating work when a person responds in repentance, baptism, and receiving the Holy Spirit.",
        deeperInsight: "The same word is used in 1 Peter 1:23 — 'Being born again, not of corruptible seed, but of incorruptible, by the word of God.' The new birth is a divine act with permanent results. It is not reformation but regeneration.",
      },
      {
        english: "water",
        original: "ὕδατος",
        transliteration: "hydatos",
        pronunciation: "HOO-dah-toss",
        language: "Greek",
        lexicalMeaning: "Water, in its literal sense. From ὕδωρ (hydōr) — water as a substance or element.",
        contextualMeaning: "Jesus uses 'water' to refer to baptism — the physical act of immersion that carries spiritual significance. This is not symbolic water or metaphorical cleansing. It is actual water baptism as commanded and practiced throughout the New Testament.",
        whyItMatters: "Some traditions attempt to spiritualize 'water' as the Word of God or natural birth. But the New Testament consistently connects water with baptism (Acts 8:36-38, Acts 10:47). Jesus meant what He said: water baptism is essential.",
        deeperInsight: "Titus 3:5 echoes this: 'the washing of regeneration.' The water of baptism is not merely ritual — it is the burial of the old man (Romans 6:4) and the application of the name of Jesus for the remission of sins (Acts 2:38).",
      },
      {
        english: "Spirit",
        original: "Πνεύματος",
        transliteration: "Pneumatos",
        pronunciation: "PNYOO-mah-toss",
        language: "Greek",
        lexicalMeaning: "Spirit, breath, wind. From πνεῦμα (pneuma) — the vital force, the Spirit of God.",
        contextualMeaning: "Here it refers specifically to the Holy Spirit of God — the third dimension of the new birth experience. Being born of the Spirit means receiving the Holy Ghost, which is evidenced by speaking in other tongues (Acts 2:4, Acts 10:44-46, Acts 19:6).",
        whyItMatters: "Jesus makes the Spirit co-equal with water in the new birth requirement. You cannot have one without the other. Spirit baptism is not an optional add-on or a second blessing for mature believers — it is a fundamental requirement for kingdom entrance.",
        deeperInsight: "In verse 8, Jesus compares the Spirit to the wind — you hear its sound but cannot control its origin or destination. The evidence of the Spirit (tongues) is the 'sound' that confirms the Spirit's presence and work.",
      },
      {
        english: "enter",
        original: "εἰσελθεῖν",
        transliteration: "eiselthein",
        pronunciation: "ice-EL-thane",
        language: "Greek",
        lexicalMeaning: "To go into, to come into, to enter. From εἰσέρχομαι (eiserchomai) — to enter a space or domain.",
        contextualMeaning: "Jesus uses 'enter' to describe gaining access to the kingdom of God. This is not metaphorical. It describes actual spiritual citizenship — being transferred from the kingdom of darkness into the kingdom of God's Son (Colossians 1:13).",
        whyItMatters: "The word implies a threshold, a door, a point of entry. There is an inside and an outside. The new birth is the door. Without it, a person remains outside the kingdom regardless of morality, religiosity, or sincerity.",
        deeperInsight: "Compare with Matthew 7:21 — 'Not every one that saith unto me, Lord, Lord, shall enter into the kingdom of heaven; but he that doeth the will of my Father.' Entry requires obedience, not mere acknowledgment.",
      },
      {
        english: "kingdom",
        original: "βασιλείαν",
        transliteration: "basileian",
        pronunciation: "bah-see-LAY-ahn",
        language: "Greek",
        lexicalMeaning: "Royal power, dominion, reign; a kingdom as a territory or domain. From βασιλεία (basileia).",
        contextualMeaning: "The kingdom of God is not a geographic location — it is the sovereign rule and realm of God. It is both present (in the lives of the reborn) and future (the eternal inheritance). Jesus is saying that without the new birth, a person has no access to God's rule, God's realm, or God's reign.",
        whyItMatters: "This word frames salvation not as fire insurance but as citizenship. The new birth grants a person access to live under God's authority, enjoy God's provision, and participate in God's eternal purpose.",
        deeperInsight: "Luke 17:21 — 'the kingdom of God is within you.' When the Spirit enters a believer, the kingdom is established internally. The new birth is the inauguration of God's kingdom in an individual life.",
      },
    ],
    crossRefGroups: [
      {
        title: "Direct Doctrinal Support",
        refs: [
          {
            ref: "Acts 2:38",
            text: "Then Peter said unto them, Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins, and ye shall receive the gift of the Holy Ghost.",
            relevance: "This is the fulfillment of John 3:5 — Peter preaches the exact process Jesus described: water (baptism in Jesus' name) and Spirit (Holy Ghost). This verse is the operational blueprint of the new birth.",
            category: "fulfillment",
          },
          {
            ref: "Titus 3:5",
            text: "Not by works of righteousness which we have done, but according to his mercy he saved us, by the washing of regeneration, and renewing of the Holy Ghost.",
            relevance: "Paul confirms the two-part nature of the new birth: washing (water baptism) and renewal (Holy Spirit). This reinforces that salvation involves both elements, not works of human merit.",
            category: "doctrinal",
          },
          {
            ref: "1 Peter 3:21",
            text: "The like figure whereunto even baptism doth also now save us (not the putting away of the filth of the flesh, but the answer of a good conscience toward God,) by the resurrection of Jesus Christ.",
            relevance: "Peter explicitly states that baptism saves — not as a physical cleaning but as a spiritual transaction connected to the resurrection of Christ. This supports the necessity of water in John 3:5.",
            category: "doctrinal",
          },
        ],
      },
      {
        title: "Thematic Development",
        refs: [
          {
            ref: "Ezekiel 36:25-27",
            text: "Then will I sprinkle clean water upon you, and ye shall be clean... A new heart also will I give you, and a new spirit will I put within you.",
            relevance: "This Old Testament prophecy foreshadows the new birth — clean water (baptism) and a new spirit (Holy Ghost). Nicodemus, as a teacher of Israel, should have recognized this connection.",
            category: "prophecy",
          },
          {
            ref: "Romans 6:3-4",
            text: "Know ye not, that so many of us as were baptized into Jesus Christ were baptized into his death? Therefore we are buried with him by baptism into death.",
            relevance: "Paul unpacks the theology of water baptism — it is a burial and resurrection with Christ. The 'born of water' in John 3:5 involves dying to the old life and rising in newness.",
            category: "thematic",
          },
          {
            ref: "Acts 19:1-6",
            text: "Have ye received the Holy Ghost since ye believed? ... they were baptized in the name of the Lord Jesus. And when Paul had laid his hands upon them, the Holy Ghost came on them; and they spake with tongues.",
            relevance: "A clear example of both elements of John 3:5 being administered: re-baptism in Jesus' name (water) and receiving the Holy Ghost with tongues (Spirit). Paul treated both as essential.",
            category: "manifestation",
          },
        ],
      },
      {
        title: "Parallel Passages",
        refs: [
          {
            ref: "Mark 16:16",
            text: "He that believeth and is baptized shall be saved; but he that believeth not shall be damned.",
            relevance: "Jesus himself connects baptism with salvation — reinforcing the water element of John 3:5 as a requirement, not an option.",
            category: "parallel",
          },
          {
            ref: "Acts 10:44-48",
            text: "While Peter yet spake these words, the Holy Ghost fell on all them which heard the word... And he commanded them to be baptized in the name of the Lord.",
            relevance: "At the house of Cornelius, the Spirit fell first (confirming John 3:5's Spirit requirement), and then Peter immediately commanded water baptism — both elements fulfilled.",
            category: "manifestation",
          },
          {
            ref: "Acts 8:12-17",
            text: "But when they believed Philip... they were baptized, both men and women... they received the Holy Ghost.",
            relevance: "In Samaria, the pattern repeats: baptism in water followed by receiving the Spirit. This consistent pattern across Acts confirms the universal application of John 3:5.",
            category: "parallel",
          },
        ],
      },
      {
        title: "Broader Scriptural Witness",
        refs: [
          {
            ref: "Galatians 3:27",
            text: "For as many of you as have been baptized into Christ have put on Christ.",
            relevance: "Baptism is not merely symbolic — it is how a person is clothed with Christ. This connects to the transformative nature of being 'born of water.'",
            category: "thematic",
          },
          {
            ref: "Colossians 2:12",
            text: "Buried with him in baptism, wherein also ye are risen with him through the faith of the operation of God.",
            relevance: "Reinforces baptism as both a burial (death to old life) and resurrection (new birth). The operation is God's — the believer's role is obedience.",
            category: "thematic",
          },
          {
            ref: "John 7:38-39",
            text: "He that believeth on me, as the scripture hath said, out of his belly shall flow rivers of living water. (But this spake he of the Spirit.)",
            relevance: "Jesus connects living water with the Spirit — the same Spirit referenced in John 3:5. The Spirit is not a concept but an experiential, flowing reality.",
            category: "thematic",
          },
        ],
      },
    ],
    doctrinalSections: [
      {
        title: "Doctrinal Focus",
        icon: "Target",
        content: "John 3:5 establishes the doctrine of the new birth as a two-part experience: water baptism and Spirit baptism. This is not a denominational interpretation but the plain reading of Jesus' own words, confirmed by apostolic practice throughout the book of Acts. The Apostolic understanding holds that these two elements — water and Spirit — constitute the complete new birth experience and are non-negotiable for entrance into the kingdom of God.",
      },
      {
        title: "What This Verse Establishes",
        icon: "CheckCircle",
        content: "This verse establishes several critical doctrinal truths. First, that salvation requires specific obedient action — not merely mental belief. Second, that water baptism is an essential component of the new birth, not an optional symbol. Third, that the Holy Spirit is not an upgrade to basic salvation but an integral part of being born again. Fourth, that Jesus himself defined the terms of kingdom entrance, and those terms are water and Spirit. Fifth, that no one is exempt from this requirement — 'except a man' applies universally.\n\nThe verse also establishes that the new birth is a unified experience with two distinct components. You cannot separate water from Spirit and claim completeness. Both are required. Both are described. Both are modeled throughout the New Testament.",
      },
      {
        title: "What This Verse Does Not Mean",
        icon: "XCircle",
        content: "This verse does not mean that natural birth (amniotic fluid) is one of the requirements. The context is spiritual birth, not biological. It does not mean that water is merely symbolic or that Spirit baptism happens automatically at belief without evidence. It does not support the idea that baptism is a 'work' that contradicts grace — baptism is an act of faith and obedience, not merit.\n\nIt does not mean that a person can receive the Spirit and skip water baptism, or be baptized in water and consider themselves complete without the Spirit. It does not reduce salvation to a prayer, a confession, or a decision — it describes a transformative process with specific, identifiable steps.\n\nIt also does not mean that sincerity alone is sufficient. Nicodemus was sincere — he came to Jesus. But Jesus did not validate his existing understanding; He redirected him to something entirely new.",
      },
      {
        title: "Broader Scriptural Witness",
        icon: "BookOpen",
        content: "The broader scriptural witness overwhelmingly supports the Apostolic reading of John 3:5. In Acts 2:38, Peter preaches repentance, baptism in Jesus' name, and receiving the Holy Ghost — the exact fulfillment of what Jesus described. In Acts 8, 10, and 19, the same pattern repeats across different cultural contexts — Jews, Samaritans, Gentiles, and disciples of John.\n\nPaul confirms this in Titus 3:5 (washing of regeneration and renewal of the Holy Ghost), Romans 6:3-4 (baptism as burial and resurrection), and Galatians 3:27 (baptism as putting on Christ). Peter reaffirms it in 1 Peter 3:21 (baptism that saves). The prophets anticipated it in Ezekiel 36:25-27 (clean water and a new spirit).\n\nNo scripture contradicts the plain reading of John 3:5. Every passage about salvation, baptism, and the Spirit reinforces it.",
      },
      {
        title: "Doctrinal Implication",
        icon: "Scale",
        content: "The doctrinal implication is profound: any theology that separates water baptism from salvation or treats the Holy Spirit as optional has departed from what Jesus explicitly taught. The Apostolic position is not an extreme view — it is the most literal and consistent reading of both Jesus' words and apostolic practice.\n\nThis verse also implies that the church bears a responsibility to preach the full gospel — not a truncated version that removes baptism or minimizes the Spirit. Every minister who stands behind a pulpit carries the weight of this verse: people need to hear what Jesus said, not what tradition has substituted.",
      },
      {
        title: "Teaching / Preaching Insight",
        icon: "Mic",
        content: "When teaching or preaching from John 3:5, begin with the context: a religious leader who had everything except the one thing that matters. Nicodemus had title, education, political power, and theological training — but he had not been born again. This disarms the idea that religion equals relationship.\n\nBuild toward the specific language: 'water and Spirit.' Let the congregation feel the weight of the word 'cannot.' This is not a preference — it is a divine impossibility without obedience. Connect John 3:5 to Acts 2:38 as prophecy and fulfillment. Show the pattern in Acts 8, 10, and 19.\n\nClose with invitation: the same experience is available today. The water is still ready. The Spirit is still falling. The kingdom is still open to those who will obey the words of Jesus.",
      },
    ],
    topicalChains: [
      {
        title: "The New Birth",
        verses: [
          { ref: "John 3:3", text: "Jesus answered and said unto him, Verily, verily, I say unto thee, Except a man be born again, he cannot see the kingdom of God." },
          { ref: "John 3:5", text: "Jesus answered, Verily, verily, I say unto thee, Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God." },
          { ref: "Acts 2:38", text: "Then Peter said unto them, Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins, and ye shall receive the gift of the Holy Ghost." },
          { ref: "Titus 3:5", text: "Not by works of righteousness which we have done, but according to his mercy he saved us, by the washing of regeneration, and renewing of the Holy Ghost." },
          { ref: "1 Peter 1:23", text: "Being born again, not of corruptible seed, but of incorruptible, by the word of God, which liveth and abideth for ever." },
        ],
        progression: "The chain begins with Jesus declaring the requirement (John 3:3), defining its components (John 3:5), moves to Peter proclaiming the fulfillment on the Day of Pentecost (Acts 2:38), is confirmed theologically by Paul (Titus 3:5), and is described in its nature by Peter (1 Peter 1:23). The progression shows the new birth moving from prophetic declaration to apostolic reality.",
        whyItMatters: "This chain proves that the new birth is not a vague concept but a specific, repeatable experience with clear biblical definition. Every verse adds a layer of clarity and confirmation.",
        takeaway: "The new birth is the most important experience in a person's life. It is clearly defined by Jesus, clearly preached by the apostles, and clearly available today.",
      },
      {
        title: "Water Baptism in Jesus' Name",
        verses: [
          { ref: "Matthew 28:19", text: "Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost." },
          { ref: "Acts 2:38", text: "Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins." },
          { ref: "Acts 8:16", text: "For as yet he was fallen upon none of them: only they were baptized in the name of the Lord Jesus." },
          { ref: "Acts 10:48", text: "And he commanded them to be baptized in the name of the Lord." },
          { ref: "Acts 19:5", text: "When they heard this, they were baptized in the name of the Lord Jesus." },
          { ref: "Acts 22:16", text: "And now why tarriest thou? arise, and be baptized, and wash away thy sins, calling on the name of the Lord." },
        ],
        progression: "Jesus commanded baptism 'in the name' (singular — one name that encompasses Father, Son, and Holy Ghost). Every apostolic baptism in the book of Acts was performed in the name of Jesus — because Jesus is the name of the Father, Son, and Holy Ghost. The chain shows the command, the fulfillment, and the consistency across multiple accounts.",
        whyItMatters: "This chain addresses one of the most debated topics in Christianity: how should we baptize? The biblical record is clear — every recorded baptism in the New Testament was in the name of Jesus. The apostles understood the command and obeyed it.",
        takeaway: "Baptism in the name of Jesus Christ is not an alternative formula — it is the apostolic standard, confirmed by consistent practice across the entire book of Acts.",
      },
      {
        title: "The Holy Spirit Baptism",
        verses: [
          { ref: "Joel 2:28", text: "And it shall come to pass afterward, that I will pour out my spirit upon all flesh." },
          { ref: "John 14:26", text: "But the Comforter, which is the Holy Ghost, whom the Father will send in my name, he shall teach you all things." },
          { ref: "Acts 1:8", text: "But ye shall receive power, after that the Holy Ghost is come upon you." },
          { ref: "Acts 2:4", text: "And they were all filled with the Holy Ghost, and began to speak with other tongues, as the Spirit gave them utterance." },
          { ref: "Acts 10:44-46", text: "The Holy Ghost fell on all them which heard the word... for they heard them speak with tongues." },
          { ref: "Acts 19:6", text: "And when Paul had laid his hands upon them, the Holy Ghost came on them; and they spake with tongues and prophesied." },
        ],
        progression: "The chain begins with Old Testament prophecy (Joel 2:28), moves to Jesus' promise (John 14:26), transitions to the pre-Pentecost commission (Acts 1:8), reaches its climactic fulfillment at Pentecost (Acts 2:4), and then repeats among Gentiles (Acts 10) and other groups (Acts 19). In every case, the evidence of the Spirit's infilling is the same: speaking in tongues.",
        whyItMatters: "This chain establishes that the Holy Spirit experience is not a theological abstraction — it is a tangible, evidenced experience with a consistent biblical pattern. It is not reserved for a select few; it is promised to 'all flesh.'",
        takeaway: "The baptism of the Holy Spirit with the evidence of speaking in tongues is the fulfillment of prophecy, the promise of Jesus, and the experience of every believer in the book of Acts.",
      },
      {
        title: "Kingdom Entrance",
        verses: [
          { ref: "Matthew 7:21", text: "Not every one that saith unto me, Lord, Lord, shall enter into the kingdom of heaven; but he that doeth the will of my Father." },
          { ref: "John 3:5", text: "Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God." },
          { ref: "Colossians 1:13", text: "Who hath delivered us from the power of darkness, and hath translated us into the kingdom of his dear Son." },
          { ref: "2 Peter 1:10-11", text: "Give diligence to make your calling and election sure... an entrance shall be ministered unto you abundantly into the everlasting kingdom." },
        ],
        progression: "Jesus warns that verbal confession alone is insufficient (Matthew 7:21), then defines the entry requirements (John 3:5). Paul describes the transfer that occurs at salvation (Colossians 1:13), and Peter encourages believers to secure their entrance by living faithfully (2 Peter 1:10-11). The chain moves from warning to definition to experience to perseverance.",
        whyItMatters: "This chain answers the most important question any person can ask: How do I get into the kingdom of God? The answer is not a single prayer, not church attendance, not moral living — it is the new birth as defined by Jesus himself.",
        takeaway: "Kingdom entrance has specific requirements, specific evidence, and requires ongoing faithfulness. The gate is narrow, but it is open to all who will obey.",
      },
      {
        title: "Acts 2:38 Fulfillment",
        verses: [
          { ref: "Isaiah 28:11-12", text: "For with stammering lips and another tongue will he speak to this people... This is the rest wherewith ye may cause the weary to rest." },
          { ref: "John 3:5", text: "Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God." },
          { ref: "Luke 24:47", text: "And that repentance and remission of sins should be preached in his name among all nations, beginning at Jerusalem." },
          { ref: "Acts 2:38", text: "Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins, and ye shall receive the gift of the Holy Ghost." },
          { ref: "Acts 2:41", text: "Then they that gladly received his word were baptized: and the same day there were added unto them about three thousand souls." },
        ],
        progression: "Isaiah prophesied the tongues experience centuries before Pentecost. Jesus defined the new birth requirement (John 3:5). Before ascending, He commanded that repentance and remission of sins be preached in His name beginning at Jerusalem (Luke 24:47). Peter obeyed this command exactly in Acts 2:38. Three thousand responded and were baptized that same day (Acts 2:41). This is prophecy fulfilled, command obeyed, and results delivered.",
        whyItMatters: "This chain demonstrates that Acts 2:38 is not an isolated proof-text but the convergence of prophecy, instruction, and fulfillment. It is where everything Jesus taught about the new birth became reality.",
        takeaway: "Acts 2:38 is not a denominational distinctive — it is the apostolic response to the gospel of Jesus Christ. It fulfills prophecy, obeys the command, and delivers the promise.",
      },
    ],
  },
};

export const availableTranslations = ["KJV", "NKJV", "ESV", "NIV", "NASB"];
