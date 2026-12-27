import type { LessonContent } from "@/lib/studyLesson";
import { DEMO_USER_ID } from "./config";

/** Study Builder in the demo: one study with lessons written, and one still at its outline. Every verse is the stored KJV. */

const RUTH_1: LessonContent = {
  key_verse: { ref: "Ruth 1:16", text: "And Ruth said, Intreat me not to leave thee, or to return from following after thee: for whither thou goest, I will go; and where thou lodgest, I will lodge: thy people shall be my people, and thy God my God:" },
  opening: {
    minutes: 4,
    text: "Most of us have stood at a door with our coat on, wondering whether to go in or go home. Nobody was watching. It would have been easy to turn around.\n\nRuth is standing on a road like that. Behind her is everything she knows. In front of her is a poor widow, a strange town, and a God she has only started to know.",
    question: "When was a time you stayed with someone when leaving would have been easier?",
  },
  sections: [
    {
      title: "Everything was lost in Moab", minutes: 6, ref: "Ruth 1:5",
      verse: "And Mahlon and Chilion died also both of them; and the woman was left of her two sons and her husband.",
      teach: "It started with a famine. A family from Bethlehem packed up and went to Moab to find bread. They meant to stay a little while. They stayed about ten years.\n\nIn that time Naomi buried her husband. Then she buried both of her sons. She had gone out with a full house, and now there were three widows sitting at one table.",
      points: ["Naomi's family left Bethlehem because of a [[famine]] in the land.", "In Moab she lost her [[husband]] and her two [[sons]]."],
    },
    {
      title: "Two women, one road", minutes: 8, ref: "Ruth 1:14",
      verse: "And they lifted up their voice, and wept again: and Orpah kissed her mother in law; but Ruth clave unto her.",
      teach: "Naomi hears there is bread again in Bethlehem, so she starts home, and both daughters in law walk with her. Somewhere on that road she stops and tells them to go back. She has nothing left to give them.\n\nOrpah cries, and she means it. Then she kisses Naomi and goes home. Ruth cries the same tears, and she holds on. Both of them loved Naomi. Only one of them stayed.\n\nThen Ruth says it out loud. Your people will be my people. Your God will be my God. She is not only choosing Naomi. She is choosing the Lord.",
      points: ["Orpah [[kissed]] her mother in law, but Ruth [[clave]] unto her.", "Ruth chose Naomi's people, and she chose Naomi's [[God]].", "Tears can be real and still turn back. Faith keeps [[walking]]."],
    },
    {
      title: "Home at the right time", minutes: 5, ref: "Ruth 1:22",
      verse: "So Naomi returned, and Ruth the Moabitess, her daughter in law, with her, which returned out of the country of Moab: and they came to Bethlehem in the beginning of barley harvest.",
      teach: "Naomi walks into town and tells them to call her Mara, because life has been bitter. She says she came home empty. And all the while Ruth is standing right beside her.\n\nThen comes one quiet line at the end of the chapter. They got there at the beginning of barley harvest. Naomi could not see it yet, but God had brought them home right on time.",
      points: ["Naomi said she came home [[empty]], but Ruth was standing beside her.", "They arrived at the beginning of barley [[harvest]]."],
    },
  ],
  questions: [
    { q: "Why do you think Naomi told both women to go back?", a: "She believed she had nothing left to give them, and she wanted them to have homes and husbands of their own again. Look at Ruth 1:8–13." },
    { q: "What did Ruth give up when she said “thy God my God”?", a: "Her family, her country, and the gods she grew up with. In 2:11 Boaz says he has heard all about it." },
    { q: "Naomi said she was empty. What had she not noticed yet?", a: "Ruth beside her, and the harvest just beginning. Let the class say where they have missed the same kind of thing." },
  ],
  discussion_minutes: 5,
  closing: {
    minutes: 2,
    this_week: "Think of one person who is having a hard season. Do one thing that says, “I am still here.”",
    prayer: "Lord, thank You for staying with us when we had nothing to bring You. Help us to stay with You, and with each other. In Jesus' name, amen.",
  },
  extra: [{ ref: "Proverbs 17:17", note: "A brother is born for adversity. Ruth is what that looks like." }, { ref: "Romans 8:28", note: "God was working in Moab before Naomi could see it." }],
};

const RUTH_2: LessonContent = {
  key_verse: { ref: "Ruth 2:12", text: "The LORD recompense thy work, and a full reward be given thee of the LORD God of Israel, under whose wings thou art come to trust." },
  opening: {
    minutes: 4,
    text: "Ruth wakes up in a new town with no money, no job, and a mother in law who is grieving. So she does the next thing. She asks if she can go and pick up what the harvesters leave behind.\n\nShe had no idea whose field she was about to walk into.",
    question: "Have you ever looked back and seen God in something that felt like an ordinary day?",
  },
  sections: [
    {
      title: "It just so happened", minutes: 6, ref: "Ruth 2:3",
      verse: "And she went, and came, and gleaned in the field after the reapers: and her hap was to light on a part of the field belonging unto Boaz, who was of the kindred of Elimelech.",
      teach: "The Bible says “her hap was.” It just so happened. There were fields all around Bethlehem, and Ruth walked into the one that belonged to family.\n\nRuth thought she was looking for barley. God was leading her to Boaz.",
      points: ["Ruth went to [[glean]] what the reapers left behind.", "The field she came to belonged to [[Boaz]], who was family."],
    },
    {
      title: "Boaz saw her", minutes: 7, ref: "Ruth 2:10",
      verse: "Then she fell on her face, and bowed herself to the ground, and said unto him, Why have I found grace in thine eyes, that thou shouldest take knowledge of me, seeing I am a stranger?",
      teach: "Boaz walks into the field and notices her. He tells her to stay close, to drink the water, and that nobody will bother her. Ruth can hardly believe it. Why me? I am a stranger.\n\nBoaz had already heard. He knew how she treated Naomi when nobody was handing out rewards for it.",
      points: ["Ruth asked why she had found [[grace]], since she was a [[stranger]].", "Boaz had heard how she cared for her [[mother in law]]."],
    },
    {
      title: "Handfuls of purpose", minutes: 6, ref: "Ruth 2:16",
      verse: "And let fall also some of the handfuls of purpose for her, and leave them, that she may glean them, and rebuke her not.",
      teach: "Then Boaz tells his men to drop some on purpose. Ruth is bending down, picking up barley, thinking it is a good day. She does not know somebody gave the order.\n\nShe goes home with her arms full. And Naomi, who said she was empty, starts to bless the Lord again.",
      points: ["Boaz told his men to let some fall on [[purpose]] for her.", "God can be providing before we [[know]] about it."],
    },
  ],
  questions: [
    { q: "What do you think “her hap was to light on” that field is telling us?", a: "It looked like chance to Ruth. The rest of the story shows the Lord was guiding her steps." },
    { q: "What did Boaz do for Ruth that went past what he had to do?", a: "Protection, water, a seat at the meal, and grain dropped on purpose. See 2:8–16." },
    { q: "Who in your life could use a “handful of purpose” this week?", a: "Let people answer for themselves. Have one of your own ready to share first." },
  ],
  discussion_minutes: 5,
  closing: { minutes: 2, this_week: "Leave a handful on purpose. Do something kind for someone, and do not tell them it was you.", prayer: "Lord, thank You for every good thing You let fall in our path. Open our eyes to see Your hand, and open our hands to somebody else. In Jesus' name, amen." },
  extra: [{ ref: "Psalm 91:4", note: "Under His wings, the same picture Boaz uses in 2:12." }, { ref: "Galatians 6:9", note: "Ruth kept doing well before she saw any reward." }],
};

const at = (days: number) => new Date(Date.now() - days * 864e5).toISOString();
const study = (id: string, days: number, s: Record<string, unknown>) => ({
  id: `de000000-0000-4000-8000-0000000000${id}`, user_id: DEMO_USER_ID, direction: "", show_blanks: true,
  church_name: "Grace Chapel", teacher_name: "", created_at: at(days), updated_at: at(days), ...s,
});
const lesson = (id: string, studyId: string, position: number, title: string, scripture: string, main_point: string, content: LessonContent | null = null) => ({
  id: `de000000-0000-4000-8000-0000000000${id}`, study_id: `de000000-0000-4000-8000-0000000000${studyId}`, user_id: DEMO_USER_ID, position,
  title, scripture, main_point, status: content ? "ready" : "planned", job_id: null, content, previous: null, created_at: at(3), updated_at: at(3),
});

export const sampleStudies = () => ({
  bible_studies: [
    study("e1", 1, { title: "Ruth: The God Who Brings You Home", subtitle: "Four weeks with a widow, a stranger and a field in Bethlehem", start_kind: "character", subject: "Ruth", weeks: 4, audience: "adults", minutes: 30, flow: "story" }),
    study("e2", 6, { title: "Learning to Forgive", subtitle: "What Jesus taught about letting go of a debt", start_kind: "topic", subject: "Forgiveness", weeks: 4, audience: "new_converts", minutes: 30, flow: "topic" }),
  ],
  bible_study_lessons: [
    lesson("f1", "e1", 1, "The Road Back to Bethlehem", "Ruth 1:1-22", "Ruth stayed when it would have been easier to leave, and God was already leading them home.", RUTH_1),
    lesson("f2", "e1", 2, "A Field That Belonged to Family", "Ruth 2:1-23", "God was providing for Ruth before she knew whose field she was in.", RUTH_2),
    lesson("f3", "e1", 3, "Asking the Redeemer", "Ruth 3:1-18", "Ruth went to the one who had the right to redeem her, and he did not turn her away."),
    lesson("f4", "e1", 4, "From Empty to Full", "Ruth 4:1-22", "The woman who came home empty ends the story holding a child, in the family line of David."),
    lesson("f5", "e2", 1, "How Many Times?", "Matthew 18:21-35", "We forgive because we have been forgiven a debt we could never pay."),
    lesson("f6", "e2", 2, "The Father Who Ran", "Luke 15:11-24", "God is ready to receive us before we finish our speech."),
    lesson("f7", "e2", 3, "Joseph and His Brothers", "Genesis 50:15-21", "Joseph could forgive because he saw God's hand in what others meant for evil."),
    lesson("f8", "e2", 4, "Father, Forgive Them", "Luke 23:33-43", "At the cross Jesus showed us how far forgiveness goes."),
  ],
});
