// Example notes for the Notes & Workspace screen: a dozen from each source, newest first
// (the mock does not sort, the hook asks for updated_at desc).
// NOTES_EMPTY=1 gives an account with no notes at all.
module.exports = (UID, t) => {
  if (process.env.NOTES_EMPTY) return { tables: { study_notes_v2: [] } };
  const P = (...ps) => ps.map(p => `<p>${p}</p>`).join('');
  const Q = q => `<blockquote><p>${q}</p></blockquote>`;
  const src = {
    bible_reader: [
      ['The branch has one work', 'John 15:5', P('Fruit is not produced. It is borne. The branch does not strain to make a grape — it stays, and the life of the vine does the rest.') + Q('“I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.”') + P('Not less. <strong>Nothing.</strong> There is no kind of fruit that grows from effort alone.', 'Preach this as a law, not a suggestion: connection comes before production. Every time.')],
      ['“Purgeth” and “clean” are the same root', 'John 15:2-3', P('Verse 2: “every branch that beareth fruit, he purgeth it.” Verse 3: “Now ye are clean through the word which I have spoken unto you.”', 'Same root in the Greek. The pruning is done by the word. He does not cut the fruitful branch to hurt it — He cleans it so it bears more.')],
      ['Notes on James 3:5', 'James 3:5', Q('Even so the tongue is a little member, and boasteth great things. Behold, how great a matter a little fire kindleth!') + P('The smallest member steers the whole body. Bit, rudder, spark — three pictures of one law.')],
      ['Dry bones hear before they live', 'Ezekiel 37:4', Q('Prophesy upon these bones, and say unto them, O ye dry bones, hear the word of the LORD.') + P('The word comes first. The sinews, the flesh and the breath all follow the hearing.')],
      ['Notes on Psalm 1:3', 'Psalm 1:3', Q('And he shall be like a tree planted by the rivers of water, that bringeth forth his fruit in his season.') + P('Planted, not growing wild. Somebody put this tree where the water was.')],
      [null, 'Luke 24:49', Q('But tarry ye in the city of Jerusalem, until ye be endued with power from on high.') + P('Tarry has an “until” on it. Waiting with a promise attached is not the same as waiting.')],
      ['He must needs go', 'John 4:4', P('“And he must needs go through Samaria.” Nothing on the map required it. Something in the will of God did.', 'The detour was the assignment.')],
      ['Untitled Note', 'Romans 8:28', P('All things work together — the word is “together”. No single thing in the list is called good on its own.')],
      ['Notes on 1 Kings 18:41', '1 Kings 18:41', Q('And Elijah said unto Ahab, Get thee up, eat and drink; for there is a sound of abundance of rain.') + P('He heard it before there was a cloud. Then he prayed seven times for what he had already heard.')],
      ['The oil stayed', '2 Kings 4:6', P('The oil did not stop because the supply ran out. It stopped because there was not a vessel more.', 'The limit was the borrowing, not the pouring.')],
      ['Notes on Hebrews 11:1', 'Hebrews 11:1', Q('Now faith is the substance of things hoped for, the evidence of things not seen.') + P('Substance and evidence: both are courtroom words. Faith is not a feeling here, it is a title deed.')],
      ['Not ashamed', 'Romans 1:16', P('Paul gives a reason for not being ashamed, and the reason is power.', 'You are only ashamed of what you think is weak.')],
    ],
    study_engine: [
      ['Grace is the gift. Faith is the hand that takes it.', 'grace in Ephesians 2:8', Q('“For by grace are ye saved through faith; and that not of yourselves: it is the gift of God.”') + P('Two words carry the verse. Grace is where it comes from. Faith is how it arrives. Neither one is a wage.') + '<h3>For the message</h3><ol><li><p>What grace is not: a reward.</p></li><li><p>What faith is not: a work to boast in.</p></li><li><p>Verse 10 — created unto good works, not by them.</p></li></ol>'],
      ['Peter — from the boat to the upper room', 'Peter', P('He is called from a boat, walks on the water from a boat, and goes back to a boat after he denies the Lord. Then Jesus meets him on the shore and asks him three times.', '<strong>The thread:</strong> the Lord never changed what He called him. Peter had to become what he was already named.')],
      ['Abide — the word John keeps for staying', 'abide', P('Used again and again in John 15. It is the ordinary word for staying in a house.', 'Abiding is not a mood. It is an address.')],
      ['Covenant through Genesis', 'covenant', P('Noah, Abram, Isaac, Jacob — each time the covenant is restated, something is added and nothing is taken back.') + '<ul><li><p>Genesis 9 — a sign in the cloud.</p></li><li><p>Genesis 15 — a smoking furnace and a burning lamp.</p></li><li><p>Genesis 17 — a name changed.</p></li></ul>'],
      ['The fear of the Lord in Proverbs', 'fear of the Lord', P('Beginning of knowledge (1:7), beginning of wisdom (9:10), a fountain of life (14:27).', 'It is never the end of anything in this book. It is always where something starts.')],
      [null, 'Ruth 1', P('Naomi says call me Mara. The chapter ends at the beginning of barley harvest. The writer knows something Naomi does not yet.')],
      ['Shepherd — Psalm 23 and John 10', 'shepherd', P('David says the LORD is my shepherd. Jesus says I am the good shepherd.', 'Same flock. Same voice. Read them side by side.')],
      ['Joseph: the pit, the prison, the palace', 'Joseph', P('Three places and the same sentence follows him into each one: “the LORD was with Joseph.”')],
      ['Rest in Hebrews 4', 'rest in Hebrews 4', P('There remaineth therefore a rest. The labour in verse 11 is the labour to enter it — not the labour to earn it.')],
      ['Untitled Note', 'Elijah', P('Under the juniper tree he asks to die. The answer is bread, water and sleep — twice — before a single word of correction.')],
      ['The kingdom parables of Matthew 13', 'Matthew 13', P('Seven parables, one chapter. Seed, tares, mustard, leaven, treasure, pearl, net.', 'Every one of them starts small or hidden.')],
      ['Light in the first chapter of John', 'light in John 1', P('The light shineth in darkness; and the darkness comprehended it not. It could not understand it and it could not overtake it. Both are in the word.')],
    ],
    study_tools: [
      ['Dynamis — power at work, not power in theory', 'Romans 1:16', P('The gospel is not a description of the power of God. Paul says it <em>is</em> the power of God.') + '<ul><li><p>Same word in Acts 1:8 — “ye shall receive power.”</p></li><li><p>Same word in 1 Corinthians 1:18 — “unto us which are saved it is the power of God.”</p></li></ul>' + P('Follow the word and Romans 1:16 stops standing alone.')],
      ['To the Jew first — the order of Acts', 'Romans 1:16', P('An order, not a ranking. Jerusalem in Acts 2. Samaria in Acts 8. The Gentiles in Acts 10. One gospel, and the same Spirit poured out each time.')],
      ['Notes on John 1:14', 'John 1:14', Q('And the Word was made flesh, and dwelt among us.') + P('“Dwelt” is the tabernacle word. He pitched His tent among us.')],
      ['Hesed — mercy that keeps its word', 'Psalm 136:1', P('Twenty-six times in one psalm: “for his mercy endureth for ever.”', 'It is covenant loyalty, not a passing kindness.')],
      ['Notes on Isaiah 40:31', 'Isaiah 40:31', Q('But they that wait upon the LORD shall renew their strength.') + P('Renew is exchange. You do not top up your own strength, you trade it in.')],
      [null, 'Philippians 4:7', P('The peace of God shall keep your hearts — keep is a garrison word. Peace stands guard.')],
      ['Metanoia — a change of mind that turns the feet', 'Acts 3:19', P('Repent and be converted. Two verbs: one inside, one in the road.')],
      ['Notes on Genesis 1:2', 'Genesis 1:2', Q('And the Spirit of God moved upon the face of the waters.') + P('Moved: hovered, as a bird over the nest. Before a word is spoken the Spirit is already there.')],
      ['Cross-references from Habakkuk 2:4', 'Habakkuk 2:4', P('“The just shall live by his faith.” Quoted in Romans 1:17, Galatians 3:11 and Hebrews 10:38.', 'Three letters, one line from a minor prophet.')],
      ['Untitled Note', 'Matthew 6:33', P('Seek ye first. The promise in the second half is only as wide as the order in the first half.')],
      ['Shalom is more than quiet', 'Numbers 6:26', P('The LORD lift up his countenance upon thee, and give thee peace.', 'Whole, sound, nothing missing — that is the word.')],
      ['Notes on Revelation 3:20', 'Revelation 3:20', Q('Behold, I stand at the door, and knock.') + P('Written to a church, not to a stranger.')],
    ],
    manual: [
      ['Sunday night — the seed and the soil', null, P('The seed was the same in all four grounds. The sower did not change. The soil decided the harvest.', 'So the question for Sunday night is not “is the word good?” It is “what is it landing on?”') + '<ul><li><p>Wayside — heard, never entered.</p></li><li><p>Stony — received with joy, no root.</p></li><li><p>Thorns — crowded out.</p></li><li><p>Good ground — hear, keep, bring forth with patience (Luke 8:15).</p></li></ul>'],
      ['Altar thought — you don’t bring fruit to come', null, P('Nobody comes to the vine carrying grapes. You come as a branch. You come to be joined. Hold this for the close of the message.')],
      [null, null, P('Call Brother Dale about Wednesday. Ask whether the youth can take the second half of the service.')],
      ['Midweek outline — three kinds of waiting', null, '<h2>Three kinds of waiting</h2><ol><li><p>Waiting on a promise.</p></li><li><p>Waiting in a prison.</p></li><li><p>Waiting at a well.</p></li></ol>'],
      ['Untitled Note', null, P('What if the storm was not sent to stop the boat, but to show them who was asleep in it?')],
      ['Things I keep saying from the pulpit', null, P('Connection before production.', 'The word does the cutting.', 'You cannot harvest what you would not plant.')],
      ['Prayer list — December', null, '<ul><li><p>The Harris family.</p></li><li><p>The building fund.</p></li><li><p>Wisdom for the January series.</p></li></ul>'],
      ['A line from this morning', null, P('He did not calm the storm until they woke Him. He was never worried about the boat.')],
      ['January series — working titles', null, P('“Planted”. “Stay”. “What the branch cannot do”.', 'One governing picture for four weeks.')],
      ['Illustration — the grafted pear tree', null, P('My grandfather grafted a pear branch onto a quince root. The branch kept its own fruit and took the root’s strength.')],
      [null, null, P('Read Psalm 119 slowly this week. One section a morning.')],
      ['After service — what landed', null, P('The room went quiet at “you are only ashamed of what you think is weak.” Build from that next time.')],
    ],
  };
  // newest first; day offsets back from 13 Dec (0 = today)
  const order = ['bible_reader', 'study_tools', 'study_engine', 'manual'];
  const rows = [];
  for (let i = 0; i < 12; i++) for (let k = 0; k < 4; k++) {
    const s = order[k]; const [title, ref, content] = src[s][i]; const n = i * 4 + k;
    const back = [1, 2, 3, 5][n] ?? (n < 10 ? n + 2 : Math.round(n * 1.7) + 2);
    rows.push({ id: `note-${s}-${i}`, user_id: UID, title, content, source_type: s, source_reference: ref, source_study_id: null, created_at: t(13 - back - 1, 8), updated_at: t(13 - back, 7 + (n % 9)) });
  }
  return { tables: { study_notes_v2: rows } };
};
