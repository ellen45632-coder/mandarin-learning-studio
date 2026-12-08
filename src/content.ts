import type { GrammarNote, Lesson, VocabularyItem } from "./types";

export const vocabulary: VocabularyItem[] = [
  { id: "ni-hao", traditional: "你好", pinyin: "nǐ hǎo", zhuyin: "ㄋㄧˇ ㄏㄠˇ", english: "hello", example: "你好！", examplePinyin: "Nǐ hǎo!", exampleEnglish: "Hello!", lesson: 1, difficulty: "Beginner" },
  { id: "zao-an", traditional: "早安", pinyin: "zǎo ān", zhuyin: "ㄗㄠˇ ㄢ", english: "good morning", example: "老師，早安！", examplePinyin: "Lǎoshī, zǎo ān!", exampleEnglish: "Good morning, teacher!", lesson: 1, difficulty: "Beginner" },
  { id: "xie-xie", traditional: "謝謝", pinyin: "xiè xie", zhuyin: "ㄒㄧㄝˋ ˙ㄒㄧㄝ", english: "thank you", example: "謝謝你。", examplePinyin: "Xièxie nǐ.", exampleEnglish: "Thank you.", lesson: 1, difficulty: "Beginner" },
  { id: "zai-jian", traditional: "再見", pinyin: "zài jiàn", zhuyin: "ㄗㄞˋ ㄐㄧㄢˋ", english: "goodbye", example: "明天見，再見！", examplePinyin: "Míngtiān jiàn, zàijiàn!", exampleEnglish: "See you tomorrow. Goodbye!", lesson: 1, difficulty: "Beginner" },
  { id: "wo", traditional: "我", pinyin: "wǒ", zhuyin: "ㄨㄛˇ", english: "I; me", example: "我是學生。", examplePinyin: "Wǒ shì xuéshēng.", exampleEnglish: "I am a student.", lesson: 1, difficulty: "Beginner" },
  { id: "jiao", traditional: "叫", pinyin: "jiào", zhuyin: "ㄐㄧㄠˋ", english: "to be called; to call", example: "我叫 Alex。", examplePinyin: "Wǒ jiào Alex.", exampleEnglish: "My name is Alex.", lesson: 1, difficulty: "Beginner" },
  { id: "shi", traditional: "是", pinyin: "shì", zhuyin: "ㄕˋ", english: "to be", example: "我是 Maya。", examplePinyin: "Wǒ shì Maya.", exampleEnglish: "I am Maya.", lesson: 1, difficulty: "Beginner" },
  { id: "hen-gao-xing", traditional: "很高興", pinyin: "hěn gāo xìng", zhuyin: "ㄏㄣˇ ㄍㄠ ㄒㄧㄥˋ", english: "very happy; nice to meet you", example: "很高興認識你。", examplePinyin: "Hěn gāoxìng rènshi nǐ.", exampleEnglish: "Nice to meet you.", lesson: 1, difficulty: "Beginner" },
  { id: "ren-shi", traditional: "認識", pinyin: "rèn shi", zhuyin: "ㄖㄣˋ ˙ㄕ", english: "to meet; to know", example: "很高興認識你。", examplePinyin: "Hěn gāoxìng rènshi nǐ.", exampleEnglish: "Nice to meet you.", lesson: 1, difficulty: "Beginner" },
  { id: "ni", traditional: "你", pinyin: "nǐ", zhuyin: "ㄋㄧˇ", english: "you", example: "你叫什麼名字？", examplePinyin: "Nǐ jiào shénme míngzi?", exampleEnglish: "What is your name?", lesson: 1, difficulty: "Beginner" },
];

export const grammarNotes: GrammarNote[] = [
  {
    id: "name-pattern",
    title: "Introducing yourself with 叫",
    pattern: "Subject + 叫 + name",
    chinese: "用「叫」介紹自己的名字。中文姓名或外文名字都可以放在「叫」後面。",
    english: "Use 叫 (jiào) to say what someone is called. Put the name after 叫.",
    examples: [
      { traditional: "我叫 Alex。", pinyin: "Wǒ jiào Alex.", english: "My name is Alex." },
      { traditional: "你叫什麼名字？", pinyin: "Nǐ jiào shénme míngzi?", english: "What is your name?" },
    ],
    lesson: 1,
  },
  {
    id: "shi-pattern",
    title: "The verb 是",
    pattern: "Subject + 是 + noun",
    chinese: "「是」用來連接主詞和名詞。形容詞前通常不加「是」。",
    english: "是 (shì) links a subject to a noun. It is generally not used before an adjective.",
    examples: [
      { traditional: "我是學生。", pinyin: "Wǒ shì xuéshēng.", english: "I am a student." },
      { traditional: "我是 Maya。", pinyin: "Wǒ shì Maya.", english: "I am Maya." },
    ],
    lesson: 1,
  },
  {
    id: "hen-pattern",
    title: "Describing with 很",
    pattern: "Subject + 很 + adjective",
    chinese: "「很」常放在形容詞前，讓句子聽起來自然；不一定表示「非常」。",
    english: "很 (hěn) commonly comes before an adjective and often makes the sentence sound natural; it does not always mean “very.”",
    examples: [{ traditional: "我很高興。", pinyin: "Wǒ hěn gāoxìng.", english: "I am happy / glad." }],
    lesson: 1,
  },
];

const curriculumTitles = [
  "Greetings and Introductions", "Chinese Pronunciation and Tones", "Pinyin and Zhuyin Basics", "Nationalities and Countries", "Numbers and Age", "Basic Sentence Structures", "Weekly Review",
  "Family and Friends", "Dates and Days", "Time and Daily Schedules", "Food and Drinks", "Ordering at Restaurants", "Numbers, Quantities and Prices", "Weekly Review",
  "Places and Directions", "Transportation", "Asking for Directions", "Daily Activities", "Likes and Interests", "Invitations and Making Plans", "Weekly Review",
  "Feelings and Physical Conditions", "Weather", "Shopping and Clothing", "Housing and Living", "Work and Study", "Past and Future Expressions", "Integrated Daily Conversations",
  "Real-Life Communication Scenarios", "Comprehensive Assessment",
];

const dayOneQuiz = [
  { id: "q-greeting", prompt: "How do you say “hello” in Traditional Chinese?", options: ["你好", "謝謝", "再見", "早安"], answer: "你好", explanation: "你好 (nǐ hǎo) is the standard everyday greeting.", category: "Vocabulary" as const },
  { id: "q-name", prompt: "Complete the introduction: 我 ___ Alex。", options: ["叫", "好", "謝", "見"], answer: "叫", explanation: "叫 (jiào) means “to be called.” 我叫 Alex means “My name is Alex.”", category: "Grammar" as const },
  { id: "q-third", prompt: "Which tone contour best describes the third tone?", options: ["High and level", "Rising", "Fall then rise", "Falling"], answer: "Fall then rise", explanation: "The full third tone is a low dipping tone; in connected speech, it is often a low tone.", category: "Tones" as const },
  { id: "q-thanks", prompt: "Choose the characters for “thank you.”", options: ["謝謝", "你好", "認識", "再見"], answer: "謝謝", explanation: "謝謝 (xièxie) means “thank you.” In Taiwan, the second syllable is commonly neutral.", category: "Character recognition" as const },
];

export const lessons: Lesson[] = curriculumTitles.map((title, index) => {
  const day = index + 1;
  return {
    day,
    title,
    week: day <= 7 ? 1 : day <= 14 ? 2 : day <= 21 ? 3 : day <= 28 ? 4 : 5,
    objectives: day === 1
      ? ["Greet someone naturally in Taiwan", "Introduce yourself and ask someone's name", "Recognize the four tones and neutral tone"]
      : [`Learn practical Taiwanese Mandarin for ${title.toLowerCase()}`, "Recognize key Traditional Chinese vocabulary", "Use today's phrases in a short conversation"],
    vocabulary: day === 1 ? vocabulary : [],
    grammar: day === 1 ? grammarNotes : [],
    dialogue: day === 1 ? [
      { speaker: "A", traditional: "你好！我叫 Maya。", pinyin: "Nǐ hǎo! Wǒ jiào Maya.", english: "Hello! My name is Maya." },
      { speaker: "B", traditional: "你好，我叫 Alex。很高興認識你！", pinyin: "Nǐ hǎo, wǒ jiào Alex. Hěn gāoxìng rènshi nǐ!", english: "Hi, I'm Alex. Nice to meet you!" },
      { speaker: "A", traditional: "我也很高興認識你。", pinyin: "Wǒ yě hěn gāoxìng rènshi nǐ.", english: "Nice to meet you too." },
      { speaker: "B", traditional: "再見！", pinyin: "Zàijiàn!", english: "Goodbye!" },
    ] : [],
    quiz: day === 1 ? dayOneQuiz : [],
  };
});

export const studySections = [
  { label: "Pronunciation", minutes: 10 },
  { label: "Vocabulary", minutes: 10 },
  { label: "Grammar", minutes: 10 },
  { label: "Dialogue", minutes: 10 },
  { label: "Speaking", minutes: 10 },
  { label: "Quiz", minutes: 5 },
];

export const weekLabels = ["Pronunciation & Basics", "Everyday Life", "Going Out & Social", "Practical Communication", "Final Challenge"];
