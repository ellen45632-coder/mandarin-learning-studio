export type VocabularyItem = {
  id: string;
  traditional: string;
  pinyin: string;
  zhuyin: string;
  english: string;
  example: string;
  examplePinyin: string;
  exampleEnglish: string;
  lesson: number;
  difficulty: "Beginner" | "Elementary";
};

export type GrammarNote = {
  id: string;
  title: string;
  pattern: string;
  chinese: string;
  english: string;
  examples: { traditional: string; pinyin: string; english: string }[];
  lesson: number;
};

export type Lesson = {
  day: number;
  title: string;
  week: number;
  objectives: string[];
  vocabulary: VocabularyItem[];
  grammar: GrammarNote[];
  dialogue: { speaker: string; traditional: string; pinyin: string; english: string }[];
  quiz: QuizQuestion[];
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  category: "Vocabulary" | "Pronunciation" | "Tones" | "Grammar" | "Listening" | "Character recognition";
};

export type MistakeRecord = {
  id: string;
  question: string;
  answer: string;
  selected: string;
  category: QuizQuestion["category"];
  mastered: boolean;
  createdAt: string;
};

export type LearningProgress = {
  completedLessons: number[];
  completedSections: string[];
  studyDates: string[];
  learnedVocabulary: string[];
  bookmarks: string[];
  savedGrammar: string[];
  quizAttempts: { score: number; total: number; date: string }[];
  toneAttempts: { correct: number; total: number };
  mistakes: MistakeRecord[];
  completedSpeaking: string[];
  completedWriting: string[];
  studyMinutes: number;
  streak: number;
  lastStudyDate: string | null;
};
