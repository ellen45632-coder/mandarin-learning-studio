import { useEffect, useMemo, useState, type PointerEvent, type ReactNode } from "react";
import {
  ArrowDownRight, ArrowRight, AudioLines, BookMarked, BookOpen, Bookmark, Check, CheckCircle2,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Flame, Headphones, Languages,
  ListChecks, Menu, Mic, Pause, Play, RotateCcw, Search, Sparkles, Target, Volume2,
  X, XCircle, type LucideIcon,
} from "lucide-react";
import { grammarNotes, lessons, studySections, vocabulary, weekLabels } from "./content";
import type { LearningProgress, Lesson, MistakeRecord, VocabularyItem } from "./types";

type PageId = "dashboard" | "course" | "vocabulary" | "pronunciation" | "grammar" | "quiz" | "mistakes" | "speaking" | "writing" | "progress";
type NavigationItem = { id: PageId; label: string; icon: LucideIcon };
const navigation: NavigationItem[] = [
  { id: "dashboard", label: "Dashboard", icon: BookOpen },
  { id: "course", label: "30-Day Course", icon: ListChecks },
  { id: "vocabulary", label: "Vocabulary", icon: Languages },
  { id: "pronunciation", label: "Pronunciation", icon: AudioLines },
  { id: "grammar", label: "Grammar Notes", icon: BookMarked },
  { id: "quiz", label: "Quiz Center", icon: CircleHelp },
  { id: "mistakes", label: "Mistake Review", icon: RotateCcw },
  { id: "speaking", label: "Speaking", icon: Mic },
  { id: "writing", label: "Writing", icon: ArrowDownRight },
  { id: "progress", label: "Learning Progress", icon: Target },
];

const STORAGE_KEY = "chinese-learning-studio-progress-v1";
const emptyProgress: LearningProgress = {
  completedLessons: [],
  completedSections: [],
  studyDates: [],
  learnedVocabulary: [],
  bookmarks: [],
  savedGrammar: [],
  quizAttempts: [],
  toneAttempts: { correct: 0, total: 0 },
  mistakes: [],
  completedSpeaking: [],
  completedWriting: [],
  studyMinutes: 0,
  streak: 0,
  lastStudyDate: null,
};

const dateKey = (date: Date) => {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const getDateKey = () => dateKey(new Date());
const getRecentDays = () => Array.from({ length: 7 }, (_, index) => {
  const date = new Date();
  date.setDate(date.getDate() - 6 + index);
  return { key: dateKey(date), label: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date).slice(0, 1) };
});

function recordStudyDate(progress: LearningProgress): LearningProgress {
  const today = getDateKey();
  if (progress.studyDates.includes(today)) return progress;
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = dateKey(yesterdayDate);
  return {
    ...progress,
    studyDates: [...progress.studyDates, today],
    streak: progress.lastStudyDate === yesterday ? progress.streak + 1 : progress.lastStudyDate === today ? progress.streak : 1,
    lastStudyDate: today,
  };
}

function readProgress(): { progress: LearningProgress; warning: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { progress: emptyProgress, warning: "" };
    const saved = JSON.parse(raw) as Partial<LearningProgress>;
    return {
      progress: { ...emptyProgress, ...saved },
      warning: "",
    };
  } catch {
    return { progress: emptyProgress, warning: "Saved learning data could not be read. A fresh session is ready; your browser storage may be unavailable." };
  }
}

function speak(text: string, setNotice: (message: string) => void, slow = false) {
  if (!("speechSynthesis" in window)) {
    setNotice("Speech playback is not supported by this browser.");
    return;
  }
  const voices = window.speechSynthesis.getVoices();
  const voice = voices.find((item) => item.lang.toLowerCase() === "zh-tw");
  if (!voice) {
    setNotice("No zh-TW speech voice is available on this device. Add a Taiwan Mandarin voice in system settings to enable audio.");
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice.lang;
  utterance.voice = voice;
  utterance.rate = slow ? 0.72 : 1;
  utterance.onend = () => setNotice(`Synthetic speech · ${voice.lang} voice`);
  window.speechSynthesis.speak(utterance);
  setNotice(`Playing synthetic speech · ${voice.lang} voice`);
}

function App() {
  const initial = useMemo(readProgress, []);
  const [progress, setProgress] = useState<LearningProgress>(initial.progress);
  const [storageNotice, setStorageNotice] = useState(initial.warning);
  const [page, setPage] = useState<PageId>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState(1);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setStorageNotice("Progress is currently stored for this session only because browser storage is unavailable.");
    }
  }, [progress]);

  const currentDay = lessons.find((item) => !progress.completedLessons.includes(item.day))?.day ?? 30;
  const navigate = (next: PageId) => {
    setPage(next);
    setMobileMenuOpen(false);
    setNotice("");
  };
  const update = (transform: (current: LearningProgress) => LearningProgress) => setProgress(transform);
  const toggleArrayValue = (key: "bookmarks" | "learnedVocabulary" | "savedGrammar", value: string) => {
    update((current) => ({ ...current, [key]: current[key].includes(value) ? current[key].filter((item) => item !== value) : [...current[key], value] }));
  };
  const markStudySection = (section: string, minutes: number, checked: boolean, day = selectedDay) => {
    const id = `${getDateKey()}:${day}:${section}`;
    update((current) => {
      const alreadyChecked = current.completedSections.includes(id);
      const base = checked && !alreadyChecked ? recordStudyDate(current) : current;
      return {
        ...base,
        completedSections: checked
          ? alreadyChecked ? current.completedSections : [...current.completedSections, id]
          : current.completedSections.filter((item) => item !== id),
        studyMinutes: Math.max(0, base.studyMinutes + (checked && !alreadyChecked ? minutes : !checked && alreadyChecked ? -minutes : 0)),
      };
    });
  };
  const completeLesson = (day: number) => {
    update((current) => {
      if (current.completedLessons.includes(day)) return current;
      return { ...recordStudyDate(current), completedLessons: [...current.completedLessons, day] };
    });
    setNotice(`Day ${day} complete — great work!`);
  };

  return (
    <div className="app-shell">
      {mobileMenuOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><span>文</span></div>
          <div className="brand-text"><strong>Chinese Learning</strong><span>STUDIO</span></div>
          <button className="icon-button mobile-close" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu"><X size={19} /></button>
        </div>
        <div className="course-chip"><span className="flag-dot">台</span><span>Taiwanese Mandarin</span><ChevronDown size={14} /></div>
        <p className="nav-caption">YOUR LEARNING SPACE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-link ${page === id ? "active" : ""}`} onClick={() => navigate(id)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{id === "mistakes" && progress.mistakes.filter((item) => !item.mastered).length > 0 && <span className="nav-count">{progress.mistakes.filter((item) => !item.mastered).length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-progress">
            <div className="sidebar-progress-head"><span>Your journey</span><span>{Math.round((progress.completedLessons.length / 30) * 100)}%</span></div>
            <div className="mini-track"><span style={{ width: `${(progress.completedLessons.length / 30) * 100}%` }} /></div>
            <small>{progress.completedLessons.length} of 30 days complete</small>
          </div>
          <div className="profile-card"><div className="avatar">A</div><div><strong>My learning space</strong><span>Beginner · Day {currentDay}</span></div><ChevronDown size={15} /></div>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileMenuOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
          <div className="breadcrumb"><span>Learning space</span><ChevronRight size={14} /><strong>{navigation.find((item) => item.id === page)?.label}</strong></div>
          <div className="topbar-right"><span className="streak-pill"><Flame size={15} /> {progress.streak} day streak</span><div className="top-avatar">A</div></div>
        </header>
        <div className="page-wrap">
          {storageNotice && <div className="storage-warning" role="status">{storageNotice}<button className="icon-button" onClick={() => setStorageNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
          {notice && <div className="toast-note" role="status"><CheckCircle2 size={17} />{notice}<button className="icon-button" onClick={() => setNotice("")} aria-label="Dismiss"><X size={15} /></button></div>}
          {page === "dashboard" && <Dashboard progress={progress} currentDay={currentDay} onNavigate={navigate} onContinue={() => { setSelectedDay(currentDay); navigate("course"); }} onCheckSection={(section, minutes, checked) => markStudySection(section, minutes, checked, currentDay)} />}
          {page === "course" && <Course progress={progress} selectedDay={selectedDay} onSelect={setSelectedDay} onComplete={completeLesson} onCheckSection={markStudySection} onSpeak={(text, slow) => speak(text, setNotice, slow)} />}
          {page === "vocabulary" && <Vocabulary progress={progress} onToggle={toggleArrayValue} onSpeak={(text, slow) => speak(text, setNotice, slow)} />}
          {page === "pronunciation" && <Pronunciation onSave={update} onSpeak={(text, slow) => speak(text, setNotice, slow)} />}
          {page === "grammar" && <Grammar progress={progress} onToggle={(id) => toggleArrayValue("savedGrammar", id)} />}
          {page === "quiz" && <Quiz progress={progress} onSave={update} onSpeak={(text, slow) => speak(text, setNotice, slow)} />}
          {page === "mistakes" && <Mistakes progress={progress} onSave={update} />}
          {page === "speaking" && <Speaking progress={progress} onSave={update} onSpeak={(text, slow) => speak(text, setNotice, slow)} />}
          {page === "writing" && <Writing progress={progress} onSave={update} />}
          {page === "progress" && <ProgressPage progress={progress} />}
        </div>
      </main>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>{action}</div>;
}

function ProgressBar({ value, max = 100, className = "" }: { value: number; max?: number; className?: string }) {
  return <div className={`progress-track ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}><span style={{ width: `${Math.min(100, (value / max) * 100)}%` }} /></div>;
}

function Dashboard({ progress, currentDay, onNavigate, onContinue, onCheckSection }: { progress: LearningProgress; currentDay: number; onNavigate: (page: PageId) => void; onContinue: () => void; onCheckSection: (section: string, minutes: number, checked: boolean) => void }) {
  const dailyMinutes = progress.completedSections.filter((id) => id.startsWith(`${getDateKey()}:`)).reduce((total, id) => {
    const section = id.split(":").slice(2).join(":");
    return total + (studySections.find((item) => item.label === section)?.minutes ?? 0);
  }, 0);
  const lesson = lessons[currentDay - 1];
  const percent = Math.round((progress.completedLessons.length / 30) * 100);
  return <>
    <PageHeading eyebrow={`${new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(new Date()).toUpperCase()}, YOUR NEXT CHAPTER`} title="Good morning, learner ✨" description="A little practice every day brings you closer to confident conversations in Taiwan." action={<button className="button button-primary" onClick={onContinue}>Continue learning <ArrowRight size={17} /></button>} />
    <section className="welcome-banner">
      <div className="welcome-copy"><span className="banner-tag"><Sparkles size={14} /> YOUR JOURNEY TO TAIWANESE MANDARIN</span><h2>Small steps, <em>beautiful progress.</em></h2><p>You're building a new way to connect. Let's make today's practice count.</p><button className="button button-light" onClick={onContinue}>Pick up where you left off <ArrowRight size={16} /></button></div>
      <div className="banner-art" aria-hidden="true"><div className="art-sun" /><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-character">學</div><div className="art-sparkle sparkle-one">✦</div><div className="art-sparkle sparkle-two">✧</div><div className="art-leaf leaf-one">⌁</div></div>
    </section>
    <section className="stat-grid">
      <StatCard label="Course progress" value={`${percent}%`} detail={`${progress.completedLessons.length} of 30 days`} icon={Target} tone="lilac" progress={percent} />
      <StatCard label="Study streak" value={`${progress.streak} days`} detail="Keep your rhythm going" icon={Flame} tone="peach" />
      <StatCard label="Study time" value={`${progress.studyMinutes} min`} detail="45–60 min daily goal" icon={Clock3} tone="blue" progress={Math.min(100, Math.round((dailyMinutes / 50) * 100))} />
      <StatCard label="Words learned" value={`${progress.learnedVocabulary.length}`} detail={`${progress.bookmarks.length} saved for later`} icon={BookMarked} tone="mint" />
    </section>
    <div className="dashboard-columns">
      <div className="column-main">
        <div className="section-title-row"><div><p className="eyebrow">READY WHEN YOU ARE</p><h2>Today's lesson</h2></div><button className="text-button" onClick={() => onNavigate("course")}>View course <ArrowRight size={15} /></button></div>
        <div className="today-card">
          <div className="lesson-number">DAY {String(currentDay).padStart(2, "0")} <span>· WEEK {lesson.week}</span></div><h3>{lesson.title}</h3><p>Learn a few simple phrases and make your first connection in Mandarin.</p>
          <div className="lesson-card-footer"><div className="duration"><Clock3 size={15} /> 45–60 min</div><div className="vocab-peeks">{lesson.vocabulary.slice(0, 3).map((word) => <span key={word.id}>{word.traditional}</span>)}</div><button className="round-arrow" aria-label="Open lesson" onClick={onContinue}><ArrowRight size={17} /></button></div>
        </div>
        <div className="section-title-row activity-heading"><div><p className="eyebrow">YOUR RECENT STEPS</p><h2>Learning activity</h2></div><button className="text-button" onClick={() => onNavigate("progress")}>See all <ArrowRight size={15} /></button></div>
        <div className="activity-list">
          {progress.completedLessons.length === 0 && progress.quizAttempts.length === 0 ? <div className="empty-activity"><span className="empty-icon"><Sparkles size={18} /></span><div><strong>Your learning story starts here</strong><p>Complete a lesson or try a quick quiz to see your progress.</p></div></div> : <>
            {progress.completedLessons.slice(-2).reverse().map((day) => <div className="activity-item" key={`lesson-${day}`}><div className="activity-icon icon-lilac"><Check size={17} /></div><div><strong>Completed Day {day}: {lessons[day - 1].title}</strong><span>Course lesson</span></div><time>Recently</time></div>)}
            {progress.quizAttempts.slice(-2).reverse().map((attempt, index) => <div className="activity-item" key={`${attempt.date}-${index}`}><div className="activity-icon icon-blue"><CircleHelp size={17} /></div><div><strong>Finished a quick quiz</strong><span>{attempt.score} out of {attempt.total} correct</span></div><time>{attempt.date}</time></div>)}
          </>}
        </div>
      </div>
      <aside className="column-side">
        <div className="side-card daily-goal-card"><div className="side-card-title"><div><p className="eyebrow">YOUR DAILY GOAL</p><h3>Make it a habit</h3></div><div className="goal-icon"><Target size={19} /></div></div><div className="goal-number">{dailyMinutes}<span> / 50 min</span></div><ProgressBar value={dailyMinutes} max={50} /><p className="small-muted">A few focused minutes go a long way.</p><button className="subtle-link" onClick={onContinue}>Start studying <ArrowRight size={14} /></button></div>
        <div className="side-card checklist-card"><div className="side-card-title"><div><p className="eyebrow">A GENTLE REMINDER</p><h3>Today's checklist</h3></div><ListChecks size={19} className="muted-icon" /></div>{[{ label: "Review 5 new words", section: "Vocabulary", minutes: 10, page: "vocabulary" as const }, { label: "Practice saying hello", section: "Speaking", minutes: 10, page: "speaking" as const }, { label: "Try a quick quiz", section: "Quiz", minutes: 5, page: "quiz" as const }].map((item) => { const checked = progress.completedSections.includes(`${getDateKey()}:${currentDay}:${item.section}`); return <div key={item.section} className="checklist-item"><button className={`check-circle check-circle-button ${checked ? "checked" : ""}`} onClick={() => onCheckSection(item.section, item.minutes, !checked)} aria-label={`${checked ? "Uncheck" : "Complete"} ${item.label}`} aria-pressed={checked}>{checked && <Check size={13} />}</button><span>{item.label}</span><button className="checklist-open" onClick={() => onNavigate(item.page)} aria-label={`Open ${item.label}`}><ChevronRight size={14} /></button></div>; })}</div>
        <div className="quote-card"><span>「</span><p>千里之行，始於足下。</p><small>A journey of a thousand miles begins with a single step.</small></div>
      </aside>
    </div>
  </>;
}

function StatCard({ label, value, detail, icon: Icon, tone, progress: bar }: { label: string; value: string; detail: string; icon: LucideIcon; tone: string; progress?: number }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18} /></div><div className="stat-label">{label}</div><strong className="stat-value">{value}</strong><span className="stat-detail">{detail}</span>{bar !== undefined && <ProgressBar value={bar} className="stat-progress" />}</div>;
}

function Course({ progress, selectedDay, onSelect, onComplete, onCheckSection, onSpeak }: { progress: LearningProgress; selectedDay: number; onSelect: (day: number) => void; onComplete: (day: number) => void; onCheckSection: (section: string, minutes: number, checked: boolean) => void; onSpeak: (text: string, slow?: boolean) => void }) {
  const selected = lessons[selectedDay - 1];
  const todayPrefix = `${getDateKey()}:${selectedDay}:`;
  const dayProgress = studySections.filter((section) => progress.completedSections.includes(`${todayPrefix}${section.label}`)).length;
  return <>
    <PageHeading eyebrow="YOUR 30-DAY JOURNEY" title="A course made for real life" description="One thoughtful lesson a day. Learn to connect, order lunch, and find your way around Taiwan." />
    <div className="course-layout">
      <div className="course-list-column">
        {[1, 2, 3, 4, 5].map((week) => {
          const weekLessons = lessons.filter((item) => item.week === week);
          return <section className="week-section" key={week}><div className="week-heading"><span className={`week-dot week-${week}`} /><div><span className="week-label">{week === 5 ? "THE GRAND FINALE" : `WEEK ${week}`}</span><h3>{weekLabels[week - 1]}</h3></div><span className="week-count">{weekLessons.filter((item) => progress.completedLessons.includes(item.day)).length}/{weekLessons.length}</span></div><div className="day-list">{weekLessons.map((item) => <button className={`day-row ${selectedDay === item.day ? "selected" : ""} ${progress.completedLessons.includes(item.day) ? "done" : ""}`} key={item.day} onClick={() => onSelect(item.day)}><span className="day-status">{progress.completedLessons.includes(item.day) ? <Check size={14} /> : String(item.day).padStart(2, "0")}</span><span className="day-title">{item.title}</span><span className="day-duration">{item.day === 7 || item.day === 14 || item.day === 21 ? "Review" : "45 min"}</span><ChevronRight size={14} /></button>)}</div></section>;
        })}
      </div>
      <div className="lesson-detail-column">
        <div className="lesson-detail-card">
          <div className="lesson-detail-top"><span className="lesson-tag">DAY {String(selected.day).padStart(2, "0")} · {selected.day >= 29 ? "FINAL CHALLENGE" : `WEEK ${selected.week}`}</span><span className="lesson-status-tag">{progress.completedLessons.includes(selected.day) ? "Completed" : selected.day === 1 ? "Ready to begin" : "Coming up"}</span></div>
          <h2>{selected.title}</h2><p className="lesson-subtitle">{selected.day === 1 ? "Your first words in Taiwanese Mandarin start with a warm hello." : `Build practical confidence with ${selected.title.toLowerCase()} in Taiwanese Mandarin.`}</p>
          <div className="objectives"><h4>WHAT YOU'LL LEARN</h4>{selected.objectives.map((objective) => <div key={objective} className="objective-row"><span><Check size={13} /></span>{objective}</div>)}</div>
          <div className="lesson-progress-row"><div><strong>Lesson progress</strong><span>{dayProgress} of 6 steps</span></div><ProgressBar value={dayProgress} max={6} /></div>
          <div className="lesson-steps">{studySections.map((section) => {
            const id = `${todayPrefix}${section.label}`;
            const checked = progress.completedSections.includes(id);
            return <label className="lesson-step" key={section.label}><input type="checkbox" checked={checked} onChange={(event) => onCheckSection(section.label, section.minutes, event.target.checked)} /><span className="custom-checkbox">{checked && <Check size={13} />}</span><span>{section.label}</span><small>{section.minutes} min</small></label>;
          })}</div>
          <button className="button button-primary full-button" onClick={() => onComplete(selected.day)} disabled={progress.completedLessons.includes(selected.day)}>{progress.completedLessons.includes(selected.day) ? <><Check size={17} /> Lesson completed</> : <>Mark lesson complete <ArrowRight size={16} /></>}</button>
        </div>
      </div>
    </div>
    {selected.day === 1 && <DayOneLesson lesson={selected} onSpeak={onSpeak} />}
    {selected.day > 1 && <div className="coming-content"><Sparkles size={18} /><div><strong>Your lesson framework is ready</strong><p>This day is in your 30-day curriculum. New vocabulary, dialogues, and activities can be added to the structured course content without changing the app.</p></div></div>}
  </>;
}

function DayOneLesson({ lesson, onSpeak }: { lesson: Lesson; onSpeak: (text: string, slow?: boolean) => void }) {
  return <div className="lesson-content-grid">
    <section className="content-card vocabulary-lesson-card"><div className="content-card-heading"><div><p className="eyebrow">SAY YOUR FIRST WORDS</p><h3>Today's vocabulary</h3></div><span className="count-badge">{lesson.vocabulary.length} words</span></div><div className="lesson-vocab-list">{lesson.vocabulary.slice(0, 6).map((item) => <div className="lesson-vocab-row" key={item.id}><div><strong className="hanzi">{item.traditional}</strong><span className="pinyin">{item.pinyin}</span><span className="zhuyin">{item.zhuyin}</span></div><div className="vocab-meaning">{item.english}</div><button className="icon-button audio-button" onClick={() => onSpeak(item.traditional)} aria-label={`Play ${item.traditional}`}><Volume2 size={17} /></button></div>)}</div></section>
    <section className="content-card"><div className="content-card-heading"><div><p className="eyebrow">A NATURAL INTRODUCTION</p><h3>Meet someone new</h3></div><Headphones size={19} className="muted-icon" /></div><div className="dialogue-lines">{lesson.dialogue.map((line, index) => <div className={`dialogue-line ${index % 2 ? "dialogue-right" : ""}`} key={`${line.speaker}-${index}`}><span className="speaker-chip">{line.speaker}</span><div className="dialogue-bubble"><strong>{line.traditional}</strong><span>{line.pinyin}</span><small>{line.english}</small><button className="text-audio" onClick={() => onSpeak(line.traditional)}><Volume2 size={14} /> Listen</button></div></div>)}</div></section>
    <section className="content-card grammar-preview"><div className="content-card-heading"><div><p className="eyebrow">A LITTLE GRAMMAR</p><h3>Useful sentence patterns</h3></div><span className="grammar-symbol">文</span></div>{lesson.grammar.slice(0, 2).map((note) => <div className="grammar-snippet" key={note.id}><div className="pattern-chip">{note.pattern}</div><p>{note.english}</p><div className="grammar-example"><strong>{note.examples[0].traditional}</strong><span>{note.examples[0].pinyin}</span><small>{note.examples[0].english}</small></div></div>)}</section>
    <section className="content-card practice-prompt"><span className="practice-illustration">你好</span><p className="eyebrow">YOUR FIRST SPEAKING MOMENT</p><h3>Say hello to someone new</h3><p>Try introducing yourself with <strong>你好，我叫…</strong> Take your time—getting comfortable is what matters.</p><button className="button button-soft" onClick={() => onSpeak("你好，我叫 Maya。很高興認識你。", true)}><Volume2 size={16} /> Hear a slow example</button></section>
  </div>;
}

function Vocabulary({ progress, onToggle, onSpeak }: { progress: LearningProgress; onToggle: (key: "bookmarks" | "learnedVocabulary" | "savedGrammar", value: string) => void; onSpeak: (text: string, slow?: boolean) => void }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "learned" | "new">("all");
  const [lessonFilter, setLessonFilter] = useState("all");
  const [hideTranslation, setHideTranslation] = useState(false);
  const [flashcard, setFlashcard] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const filtered = vocabulary.filter((item) => {
    const matchesSearch = `${item.traditional} ${item.pinyin} ${item.english}`.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filter === "all" || (filter === "learned" ? progress.learnedVocabulary.includes(item.id) : !progress.learnedVocabulary.includes(item.id));
    return matchesSearch && matchesStatus && (lessonFilter === "all" || item.lesson === Number(lessonFilter));
  });
  const activeCard = filtered[cardIndex % Math.max(filtered.length, 1)];
  return <>
    <PageHeading eyebrow="WORDS THAT OPEN DOORS" title="Your vocabulary collection" description="Keep the words you meet along the way close at hand. Search, save, and practice at your own pace." action={<button className={`button ${flashcard ? "button-primary" : "button-secondary"}`} onClick={() => { setFlashcard(!flashcard); setFlipped(false); }}><Sparkles size={16} /> {flashcard ? "List view" : "Flashcard mode"}</button>} />
    <div className="vocab-toolbar"><label className="search-field"><Search size={17} /><input placeholder="Search Chinese, pinyin, or English..." value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label><select value={lessonFilter} onChange={(event) => setLessonFilter(event.target.value)} aria-label="Filter by lesson"><option value="all">All lessons</option>{Array.from({ length: 30 }, (_, index) => <option key={index + 1} value={index + 1}>Day {index + 1}</option>)}</select><div className="segmented-control">{(["all", "new", "learned"] as const).map((item) => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item)}>{item === "all" ? "All words" : item === "new" ? "To learn" : "Learned"}</button>)}</div><button className={`filter-toggle ${hideTranslation ? "toggled" : ""}`} onClick={() => setHideTranslation(!hideTranslation)}>{hideTranslation ? "Show" : "Hide"} translations</button></div>
    {flashcard && activeCard ? <div className="flashcard-stage"><div className={`flashcard ${flipped ? "flipped" : ""}`} onClick={() => setFlipped(!flipped)} role="button" tabIndex={0} onKeyDown={(event) => event.key === "Enter" && setFlipped(!flipped)}><span className="flashcard-counter">{cardIndex + 1} / {filtered.length}</span>{flipped ? <><strong className="hanzi flashcard-hanzi">{activeCard.traditional}</strong><span className="pinyin">{activeCard.pinyin}</span><span className="zhuyin">{activeCard.zhuyin}</span><p>{activeCard.english}</p></> : <><p className="eyebrow">WHAT DOES THIS MEAN?</p><strong className="hanzi flashcard-hanzi">{activeCard.traditional}</strong><span>Tap to reveal</span></>}<span className="flashcard-example">{flipped ? activeCard.example : "Day 1 · Beginner"}</span></div><div className="flashcard-controls"><button className="button button-secondary" onClick={() => { setCardIndex((cardIndex + filtered.length - 1) % filtered.length); setFlipped(false); }}><ChevronLeft size={17} /> Previous</button><button className="button button-secondary" onClick={() => onSpeak(activeCard.traditional)}><Volume2 size={16} /> Listen</button><button className="button button-primary" onClick={() => { setCardIndex((cardIndex + 1) % filtered.length); setFlipped(false); }}>Next card <ChevronRight size={17} /></button><button className="icon-button" title="Random card" onClick={() => { setCardIndex(Math.floor(Math.random() * Math.max(filtered.length, 1))); setFlipped(false); }}><Sparkles size={17} /></button></div></div> : <div className="vocabulary-grid">{filtered.map((item) => <VocabularyCard key={item.id} item={item} progress={progress} onToggle={onToggle} onSpeak={onSpeak} hideTranslation={hideTranslation} />)}</div>}
    {filtered.length === 0 && <div className="empty-state"><Search size={21} /><h3>No matching words</h3><p>Try another search or clear the filters.</p></div>}
    <p className="results-note">Showing {filtered.length} of {vocabulary.length} words · {progress.learnedVocabulary.length} learned</p>
  </>;
}

function VocabularyCard({ item, progress, onToggle, onSpeak, hideTranslation }: { item: VocabularyItem; progress: LearningProgress; onToggle: (key: "bookmarks" | "learnedVocabulary" | "savedGrammar", value: string) => void; onSpeak: (text: string, slow?: boolean) => void; hideTranslation: boolean }) {
  const learned = progress.learnedVocabulary.includes(item.id);
  return <article className="word-card"><div className="word-card-head"><span className="word-day">DAY {item.lesson} · {item.difficulty.toUpperCase()}</span><button className={`icon-button bookmark-button ${progress.bookmarks.includes(item.id) ? "bookmarked" : ""}`} onClick={() => onToggle("bookmarks", item.id)} aria-label={progress.bookmarks.includes(item.id) ? "Remove bookmark" : "Bookmark word"}><Bookmark size={17} fill={progress.bookmarks.includes(item.id) ? "currentColor" : "none"} /></button></div><div className="word-main"><strong className="hanzi">{item.traditional}</strong><button className="icon-button word-audio" onClick={() => onSpeak(item.traditional)} aria-label={`Play ${item.traditional}`}><Volume2 size={17} /></button></div><span className="pinyin">{item.pinyin}</span><span className="zhuyin">{item.zhuyin}</span><div className={`word-meaning ${hideTranslation ? "hidden-meaning" : ""}`}>{hideTranslation ? "Tap “Show translations” to reveal" : item.english}</div><div className="word-example"><strong>{item.example}</strong><span>{item.examplePinyin}</span></div><button className={`learned-toggle ${learned ? "learned" : ""}`} onClick={() => onToggle("learnedVocabulary", item.id)}>{learned ? <><CheckCircle2 size={15} /> Learned</> : <>Mark as learned <ArrowRight size={14} /></>}</button></article>;
}

const toneItems = [
  { tone: 1, title: "First tone", contour: "high", pitch: "High & level", mark: "mā", zhuyin: "ㄇㄚ", tip: "Keep your voice steady and high, like holding a musical note.", color: "#a99bd2" },
  { tone: 2, title: "Second tone", contour: "rise", pitch: "Rising", mark: "má", zhuyin: "ㄇㄚˊ", tip: "Start in the middle and lift your voice, as if asking “huh?”", color: "#8eb8d9" },
  { tone: 3, title: "Third tone", contour: "dip", pitch: "Low / dipping", mark: "mǎ", zhuyin: "ㄇㄚˇ", tip: "Keep it low and relaxed. A full dip is clearest when the syllable is said alone.", color: "#b79dcc" },
  { tone: 4, title: "Fourth tone", contour: "fall", pitch: "Falling", mark: "mà", zhuyin: "ㄇㄚˋ", tip: "Begin high and drop firmly, like a short, decisive “No!”", color: "#e5a89e" },
  { tone: 5, title: "Neutral tone", contour: "neutral", pitch: "Light & quick", mark: "ma", zhuyin: "˙ㄇㄚ", tip: "Say it lightly and briefly. Its pitch depends on the syllable before it.", color: "#92b8a7" },
];

function Pronunciation({ onSave, onSpeak }: { onSave: (transform: (current: LearningProgress) => LearningProgress) => void; onSpeak: (text: string, slow?: boolean) => void }) {
  const [selectedTone, setSelectedTone] = useState(0);
  const [toneQuestion, setToneQuestion] = useState(0);
  const [toneAnswer, setToneAnswer] = useState<number | null>(null);
  const [practiceTab, setPracticeTab] = useState<"tones" | "sounds" | "matching">("tones");
  const current = toneItems[selectedTone];
  const questions = [{ word: "媽", pinyin: "mā", answer: 1 }, { word: "麻", pinyin: "má", answer: 2 }, { word: "馬", pinyin: "mǎ", answer: 3 }, { word: "罵", pinyin: "mà", answer: 4 }];
  const question = questions[toneQuestion % questions.length];
  const recordToneAnswer = (answer: number) => {
    if (toneAnswer !== null) return;
    setToneAnswer(answer);
    onSave((currentProgress) => ({
      ...currentProgress,
      toneAttempts: {
        correct: currentProgress.toneAttempts.correct + (answer === question.answer ? 1 : 0),
        total: currentProgress.toneAttempts.total + 1,
      },
    }));
  };
  return <>
    <PageHeading eyebrow="TUNE YOUR EAR" title="Pronunciation studio" description="Listen closely, notice the shape of each tone, and find your own rhythm in Taiwanese Mandarin." action={<span className="locale-badge"><span /> Taiwan Mandarin · zh-TW</span>} />
    <div className="pronunciation-layout"><div className="tone-panel">
      <div className="studio-tabs">{(["tones", "sounds", "matching"] as const).map((tab) => <button key={tab} className={practiceTab === tab ? "active" : ""} onClick={() => setPracticeTab(tab)}>{tab === "tones" ? "The five tones" : tab === "sounds" ? "Sound practice" : "Pinyin ↔ Zhuyin"}</button>)}</div>
      {practiceTab === "tones" ? <>
        <div className="tone-selector">{toneItems.map((item, index) => <button key={item.tone} className={`tone-pill ${selectedTone === index ? "active" : ""}`} onClick={() => setSelectedTone(index)}><span className="tone-number">{item.tone === 5 ? "·" : item.tone}</span><span>{item.title.replace(" tone", "")}</span></button>)}</div>
        <div className="tone-hero"><div className="tone-hero-copy"><span className="tone-number-label">TONE {current.tone === 5 ? "NEUTRAL" : current.tone}</span><h2>{current.title}</h2><p>{current.pitch}</p></div><ToneDiagram contour={current.contour} color={current.color} /></div>
        <div className="tone-syllable"><div><span className="hanzi tone-character">{["媽", "麻", "馬", "罵", "嗎"][selectedTone]}</span><div className="pinyin">{current.mark} <span>·</span> {current.zhuyin}</div></div><div className="tone-play-actions"><button className="button button-primary" onClick={() => onSpeak(["媽", "麻", "馬", "罵", "嗎"][selectedTone])}><Play size={15} fill="currentColor" /> Normal</button><button className="button button-secondary" onClick={() => onSpeak(["媽", "麻", "馬", "罵", "嗎"][selectedTone], true)}><Clock3 size={15} /> Slow</button></div></div>
        <div className="tip-box"><Sparkles size={17} /><div><strong>A little tip</strong><p>{current.tip}</p></div></div>
        <div className="tone-order-note"><strong>Coming up: tone changes</strong><p>After the individual tones feel familiar, we'll explore third-tone sandhi, 不, and 一 in everyday speech.</p></div>
      </> : practiceTab === "sounds" ? <SoundPractice onSpeak={onSpeak} /> : <MatchingPractice />}
    </div>
    <aside className="tone-exercise"><div className="exercise-head"><span className="exercise-icon"><Headphones size={18} /></span><span className="exercise-label">QUICK LISTENING PRACTICE</span></div><h3>Which tone did you hear?</h3><p>Listen to the example, then choose the tone number.</p><div className="listen-word"><span className="hanzi">{question.word}</span><span>Listen to the word</span><button className="icon-button" onClick={() => onSpeak(question.word)} aria-label="Play listening question"><Volume2 size={19} /></button></div><div className="tone-answer-grid">{[1, 2, 3, 4].map((number) => <button key={number} className={`tone-answer ${toneAnswer === number ? (number === question.answer ? "correct" : "incorrect") : ""}`} onClick={() => recordToneAnswer(number)} aria-label={`Tone ${number}`}>{number}</button>)}</div>{toneAnswer !== null && <div className={`answer-feedback ${toneAnswer === question.answer ? "good" : "try-again"}`}>{toneAnswer === question.answer ? <><CheckCircle2 size={16} /> That's right! It was tone {question.answer}.</> : <><XCircle size={16} /> Not quite. Listen again and try once more.</>}</div>}<button className="button button-primary full-button" onClick={() => { setToneQuestion(toneQuestion + 1); setToneAnswer(null); }}>Next sound <ArrowRight size={16} /></button><div className="exercise-foot"><span>LISTENING DISCRIMINATION</span><span>{toneQuestion + 1} / 4</span></div><p className="synthetic-note">Playback uses a system-provided synthetic zh-TW voice when available; voice quality varies by device.</p></aside></div>
    <div className="pronunciation-word-strip"><div><p className="eyebrow">FROM TODAY'S LESSON</p><h3>Hear the words in context</h3></div>{vocabulary.slice(0, 5).map((word) => <button key={word.id} className="sound-word-chip" onClick={() => onSpeak(word.traditional)}><strong>{word.traditional}</strong><span>{word.pinyin}</span><Volume2 size={14} /></button>)}</div>
  </>;
}

function ToneDiagram({ contour, color }: { contour: string; color: string }) {
  const points: Record<string, string> = { high: "8,18 31,18 54,18 77,18 100,18", rise: "8,43 31,36 54,28 77,20 100,12", dip: "8,24 31,38 54,43 77,36 100,24", fall: "8,12 31,21 54,31 77,39 100,46", neutral: "8,23 31,27 54,25 77,29 100,27" };
  return <svg className="tone-diagram" viewBox="0 0 108 55" role="img" aria-label={`${contour} tone pitch contour`}><path d="M7 8v40M7 48h96" stroke="#e9e5ef" strokeWidth="1" /><polyline points={points[contour]} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{points[contour].split(" ").map((point) => { const [x, y] = point.split(","); return <circle key={point} cx={x} cy={y} r="2.2" fill={color} />; })}</svg>;
}

function SoundPractice({ onSpeak }: { onSpeak: (text: string, slow?: boolean) => void }) {
  const initials = [{ pinyin: "b", zhuyin: "ㄅ", example: "八 bā" }, { pinyin: "p", zhuyin: "ㄆ", example: "怕 pà" }, { pinyin: "m", zhuyin: "ㄇ", example: "媽 mā" }, { pinyin: "f", zhuyin: "ㄈ", example: "發 fā" }, { pinyin: "zh", zhuyin: "ㄓ", example: "中 zhōng" }, { pinyin: "ch", zhuyin: "ㄔ", example: "吃 chī" }, { pinyin: "sh", zhuyin: "ㄕ", example: "是 shì" }, { pinyin: "x", zhuyin: "ㄒ", example: "謝 xiè" }];
  return <div className="sound-practice"><span className="lesson-tag">INITIALS · CONSONANTS</span><h2>Find the sound</h2><p className="page-description">Tap a sound to hear an example in Taiwanese Mandarin.</p><div className="initial-grid">{initials.map((sound) => <button key={sound.pinyin} className="initial-card" onClick={() => onSpeak(sound.example.split(" ")[0])}><strong>{sound.pinyin}</strong><span>{sound.zhuyin}</span><small>{sound.example}</small><Volume2 size={15} /></button>)}</div><div className="tip-box"><Sparkles size={17} /><div><strong>Listening note</strong><p>Some Mandarin sounds may feel new at first. Listen, notice the difference, and give yourself time to practice.</p></div></div></div>;
}

function MatchingPractice() {
  const pairs = [{ pinyin: "nǐ", zhuyin: "ㄋㄧˇ", character: "你" }, { pinyin: "hǎo", zhuyin: "ㄏㄠˇ", character: "好" }, { pinyin: "xiè", zhuyin: "ㄒㄧㄝˋ", character: "謝" }];
  const [matches, setMatches] = useState<string[]>([]);
  return <div className="sound-practice"><span className="lesson-tag">QUICK MATCH · PINYIN TO ZHUYIN</span><h2>Match the sound</h2><p className="page-description">Choose the Zhuyin that belongs with each Pinyin syllable.</p><div className="match-list">{pairs.map((pair) => <div className="match-row" key={pair.pinyin}><span className="match-character">{pair.character}</span><strong>{pair.pinyin}</strong><select aria-label={`Zhuyin for ${pair.pinyin}`} value={matches[pairs.indexOf(pair)] ?? ""} onChange={(event) => setMatches((previous) => { const updated = [...previous]; updated[pairs.indexOf(pair)] = event.target.value; return updated; })}><option value="">Choose Zhuyin…</option>{pairs.map((option) => <option key={option.zhuyin} value={option.zhuyin}>{option.zhuyin}</option>)}</select>{matches[pairs.indexOf(pair)] && <span className={matches[pairs.indexOf(pair)] === pair.zhuyin ? "match-correct" : "match-wrong"}>{matches[pairs.indexOf(pair)] === pair.zhuyin ? <CheckCircle2 size={17} /> : <XCircle size={17} />}</span>}</div>)}</div></div>;
}

function Grammar({ progress, onToggle }: { progress: LearningProgress; onToggle: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [lessonFilter, setLessonFilter] = useState("all");
  const filtered = grammarNotes.filter((note) => `${note.title} ${note.pattern} ${note.english} ${note.chinese}`.toLowerCase().includes(search.toLowerCase()) && (!savedOnly || progress.savedGrammar.includes(note.id)) && (lessonFilter === "all" || note.lesson === Number(lessonFilter)));
  return <>
    <PageHeading eyebrow="MAKE SENSE OF THE PATTERNS" title="Grammar notebook" description="A friendly reference for the sentence patterns you'll use again and again." />
    <div className="grammar-toolbar"><label className="search-field"><Search size={17} /><input placeholder="Search a pattern or explanation..." value={search} onChange={(event) => setSearch(event.target.value)} /></label><select value={lessonFilter} onChange={(event) => setLessonFilter(event.target.value)} aria-label="Filter grammar notes by lesson"><option value="all">All lessons</option>{Array.from({ length: 30 }, (_, index) => <option key={index + 1} value={index + 1}>Day {index + 1}</option>)}</select><button className={`filter-toggle ${savedOnly ? "toggled" : ""}`} onClick={() => setSavedOnly(!savedOnly)}><Bookmark size={15} /> {savedOnly ? "Showing saved" : "Saved notes"}</button></div>
    <div className="grammar-list">{filtered.map((note, index) => <article className="grammar-card" key={note.id}><div className="grammar-card-top"><span className="lesson-tag">DAY {note.lesson} · NOTE {String(index + 1).padStart(2, "0")}</span><button className={`icon-button bookmark-button ${progress.savedGrammar.includes(note.id) ? "bookmarked" : ""}`} onClick={() => onToggle(note.id)} aria-label={progress.savedGrammar.includes(note.id) ? "Remove saved note" : "Save note"}><Bookmark size={17} fill={progress.savedGrammar.includes(note.id) ? "currentColor" : "none"} /></button></div><h2>{note.title}</h2><div className="pattern-chip large-pattern">{note.pattern}</div><div className="grammar-explanations"><div><span className="explanation-label">IN ENGLISH</span><p>{note.english}</p></div><div><span className="explanation-label">繁體中文</span><p lang="zh-Hant">{note.chinese}</p></div></div><div className="grammar-card-examples"><span className="explanation-label">IN USE</span>{note.examples.map((example) => <div className="grammar-example-row" key={example.traditional}><strong className="hanzi">{example.traditional}</strong><span>{example.pinyin}</span><small>{example.english}</small></div>)}</div></article>)}</div>
    {filtered.length === 0 && <div className="empty-state"><BookMarked size={21} /><h3>No notes found</h3><p>Try a different search or show all notes.</p></div>}
  </>;
}

function Quiz({ progress, onSave, onSpeak }: { progress: LearningProgress; onSave: (transform: (current: LearningProgress) => LearningProgress) => void; onSpeak: (text: string, slow?: boolean) => void }) {
  const questions = lessons[0].quiz;
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const [savedAttempt, setSavedAttempt] = useState(false);
  const question = questions[index];
  const score = questions.filter((item) => answers[item.id] === item.answer).length;
  const submitAnswer = (option: string) => {
    if (selected) return;
    setSelected(option);
    setAnswers((current) => ({ ...current, [question.id]: option }));
    if (option !== question.answer) {
      const mistake: MistakeRecord = {
        id: `${question.id}-${Date.now()}`,
        question: question.prompt,
        answer: question.answer,
        selected: option,
        category: question.category,
        mastered: false,
        createdAt: getDateKey(),
      };
      onSave((current) => ({ ...current, mistakes: [...current.mistakes, mistake] }));
    }
  };
  const nextQuestion = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      if (!savedAttempt) {
        const finalScore = questions.filter((item) => answers[item.id] === item.answer).length;
        onSave((current) => ({ ...current, quizAttempts: [...current.quizAttempts, { score: finalScore, total: questions.length, date: getDateKey() }] }));
        setSavedAttempt(true);
      }
    } else {
      setIndex(index + 1);
      setSelected(null);
    }
  };
  const retry = () => { setIndex(0); setAnswers({}); setSelected(null); setFinished(false); setSavedAttempt(false); };
  if (finished) return <div className="quiz-finished"><div className="result-sparkle"><Sparkles size={24} /></div><p className="eyebrow">QUIZ COMPLETE</p><h1>{score} <span>/ {questions.length}</span></h1><p className="page-description">{score === questions.length ? "A perfect round. You're remembering beautifully." : "Every answer is a step forward. Review what felt tricky, then give it another try."}</p><div className="quiz-result-actions"><button className="button button-primary" onClick={retry}><RotateCcw size={16} /> Try again</button><button className="button button-secondary" onClick={() => { setIndex(0); setAnswers({}); setFinished(false); setSavedAttempt(false); }}>Review questions <ArrowRight size={16} /></button></div><div className="result-stat"><span>Correct answers</span><strong>{score} / {questions.length}</strong></div></div>;
  return <>
    <PageHeading eyebrow="A LITTLE CHECK-IN" title="Quiz center" description="A low-pressure way to see what’s sticking. Every question is a chance to learn." action={<span className="question-count">QUESTION {index + 1} <span>/ {questions.length}</span></span>} />
    <div className="quiz-layout"><div className="quiz-main-card"><div className="quiz-progress-track"><ProgressBar value={index + (selected ? 1 : 0)} max={questions.length} /></div><div className="quiz-question-top"><span className="lesson-tag">DAY 1 · {question.category.toUpperCase()}</span><span className="quiz-score"><CheckCircle2 size={14} /> {score} correct</span></div>{question.category === "Tones" && <ToneDiagram contour="dip" color="#b79dcc" />}<h2>{question.prompt}</h2><div className="quiz-options">{question.options.map((option, optionIndex) => <button key={option} className={`quiz-option ${selected && option === question.answer ? "correct" : ""} ${selected === option && selected !== question.answer ? "incorrect" : ""}`} onClick={() => submitAnswer(option)} disabled={Boolean(selected)}><span className="option-letter">{String.fromCharCode(65 + optionIndex)}</span><span className={/[一-龥]/.test(option) ? "hanzi" : ""}>{option}</span>{selected && option === question.answer && <CheckCircle2 size={18} />}{selected === option && selected !== question.answer && <XCircle size={18} />}</button>)}</div>{selected && <div className={`quiz-explanation ${selected === question.answer ? "correct-explanation" : "incorrect-explanation"}`}><strong>{selected === question.answer ? "Lovely, that's right!" : "Not quite — here's why."}</strong><p>{question.explanation}</p></div>}<div className="quiz-footer"><span>{index + 1} of {questions.length} questions</span>{selected && <button className="button button-primary" onClick={nextQuestion}>{index + 1 === questions.length ? "See my score" : "Next question"} <ArrowRight size={16} /></button>}</div></div><aside className="quiz-side"><div className="quiz-side-icon"><Sparkles size={21} /></div><h3>Learning is a practice, not a test.</h3><p>Take your time. When an answer feels tricky, we'll save it so you can come back to it later.</p><div className="quiz-side-stat"><span>Previous attempts</span><strong>{progress.quizAttempts.length}</strong></div><div className="quiz-side-stat"><span>Words to revisit</span><strong>{progress.mistakes.filter((item) => !item.mastered).length}</strong></div><button className="subtle-link" onClick={() => onSpeak("你好，我叫 Maya。")}>Hear a phrase <Volume2 size={14} /></button></aside></div>
  </>;
}

function Mistakes({ progress, onSave }: { progress: LearningProgress; onSave: (transform: (current: LearningProgress) => LearningProgress) => void }) {
  const [filter, setFilter] = useState("All");
  const categories = ["All", "Vocabulary", "Pronunciation", "Tones", "Grammar", "Listening", "Character recognition"];
  const mistakes = progress.mistakes.filter((item) => filter === "All" || item.category === filter);
  const toggleMastered = (id: string) => onSave((current) => ({ ...current, mistakes: current.mistakes.map((item) => item.id === id ? { ...item, mastered: !item.mastered } : item) }));
  return <>
    <PageHeading eyebrow="GENTLE, PERSONALIZED REVIEW" title="Mistakes make good teachers" description="Your tricky moments are saved here, ready for another look whenever you are." action={<span className="mistake-total"><RotateCcw size={15} /> {progress.mistakes.filter((item) => !item.mastered).length} to review</span>} />
    <div className="mistake-filters">{categories.map((category) => <button key={category} className={filter === category ? "active" : ""} onClick={() => setFilter(category)}>{category}</button>)}</div>
    {mistakes.length === 0 ? <div className="empty-state mistake-empty"><span className="empty-icon"><Sparkles size={19} /></span><h3>{progress.mistakes.length === 0 ? "A clear page, for now" : "No mistakes in this group"}</h3><p>{progress.mistakes.length === 0 ? "When something feels tricky in a quiz, we'll keep it here for you." : "Try another category to find something to review."}</p></div> : <div className="mistake-list">{mistakes.map((item) => <article className={`mistake-card ${item.mastered ? "mastered" : ""}`} key={item.id}><div className="mistake-card-left"><span className="mistake-category">{item.category}</span><h3>{item.question}</h3><div className="answer-pair"><span className="wrong-answer"><X size={14} /> Your answer: {item.selected}</span><span className="right-answer"><Check size={14} /> Correct: {item.answer}</span></div><span className="mistake-date">Added {item.createdAt}</span></div><button className={`button ${item.mastered ? "button-soft" : "button-secondary"}`} onClick={() => toggleMastered(item.id)}>{item.mastered ? <><Check size={15} /> Mastered</> : "Mark as mastered"}</button></article>)}</div>}
  </>;
}

const speakingScenarios = [
  { id: "introducing", title: "Introducing yourself", icon: "你好", situation: "Meeting someone for the first time", lines: [{ chinese: "你好！我叫 Maya。", pinyin: "Nǐ hǎo! Wǒ jiào Maya.", english: "Hello! My name is Maya." }, { chinese: "你叫什麼名字？", pinyin: "Nǐ jiào shénme míngzi?", english: "What is your name?" }, { chinese: "很高興認識你！", pinyin: "Hěn gāoxìng rènshi nǐ!", english: "Nice to meet you!" }] },
  { id: "friends", title: "Meeting new friends", icon: "朋友", situation: "Starting a friendly conversation", lines: [{ chinese: "你是台灣人嗎？", pinyin: "Nǐ shì Táiwān rén ma?", english: "Are you Taiwanese?" }, { chinese: "你住在哪裡？", pinyin: "Nǐ zhù zài nǎlǐ?", english: "Where do you live?" }] },
  { id: "food", title: "Ordering a meal", icon: "好吃", situation: "Ordering at a local restaurant", lines: [{ chinese: "你好，我要這個。", pinyin: "Nǐ hǎo, wǒ yào zhège.", english: "Hello, I'd like this one." }, { chinese: "請問，有推薦的嗎？", pinyin: "Qǐngwèn, yǒu tuījiàn de ma?", english: "Excuse me, do you have a recommendation?" }, { chinese: "謝謝！", pinyin: "Xièxie!", english: "Thank you!" }] },
  { id: "shopping", title: "A little shopping", icon: "多少", situation: "Finding out how much something costs", lines: [{ chinese: "請問，這個多少錢？", pinyin: "Qǐngwèn, zhège duōshǎo qián?", english: "Excuse me, how much is this?" }, { chinese: "可以用信用卡嗎？", pinyin: "Kěyǐ yòng xìnyòngkǎ ma?", english: "Can I use a credit card?" }] },
  { id: "directions", title: "Asking directions", icon: "在哪", situation: "Finding your way around town", lines: [{ chinese: "請問，捷運站在哪裡？", pinyin: "Qǐngwèn, jiéyùn zhàn zài nǎlǐ?", english: "Excuse me, where is the MRT station?" }, { chinese: "謝謝你！", pinyin: "Xièxie nǐ!", english: "Thank you!" }] },
  { id: "transport", title: "On the MRT", icon: "捷運", situation: "Getting around by public transit", lines: [{ chinese: "我要去台北車站。", pinyin: "Wǒ yào qù Táiběi chēzhàn.", english: "I want to go to Taipei Main Station." }, { chinese: "這班車到中山嗎？", pinyin: "Zhè bān chē dào Zhōngshān ma?", english: "Does this train go to Zhongshan?" }] },
  { id: "plans", title: "Making plans", icon: "一起", situation: "Inviting someone to spend time together", lines: [{ chinese: "你有空嗎？", pinyin: "Nǐ yǒu kòng ma?", english: "Are you free?" }, { chinese: "我們一起去喝咖啡，好嗎？", pinyin: "Wǒmen yìqǐ qù hē kāfēi, hǎo ma?", english: "Shall we go for coffee together?" }] },
];

function Speaking({ progress, onSave, onSpeak }: { progress: LearningProgress; onSave: (transform: (current: LearningProgress) => LearningProgress) => void; onSpeak: (text: string, slow?: boolean) => void }) {
  const [scenarioId, setScenarioId] = useState("introducing");
  const [recording, setRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [recordingError, setRecordingError] = useState("");
  const scenario = speakingScenarios.find((item) => item.id === scenarioId) ?? speakingScenarios[0];
  const startRecording = async () => {
    setRecordingError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setRecordingError("Audio recording is not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        setRecordingUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
      };
      recorder.start();
      setRecording(true);
      window.setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, 15000);
      setRecordingError("Recording started. Speak naturally; it will stop after 15 seconds or when you tap Stop.");
      setActiveRecorder(recorder);
    } catch (error) {
      setRecordingError(error instanceof Error && error.name === "NotAllowedError" ? "Microphone permission was denied. Allow access in your browser settings to record." : "The microphone could not be opened. Check your device and try again.");
    }
  };
  const [activeRecorder, setActiveRecorder] = useState<MediaRecorder | null>(null);
  const stopRecording = () => { if (activeRecorder?.state === "recording") activeRecorder.stop(); };
  const markCompleted = () => onSave((current) => ({ ...current, completedSpeaking: current.completedSpeaking.includes(scenario.id) ? current.completedSpeaking : [...current.completedSpeaking, scenario.id] }));
  return <>
    <PageHeading eyebrow="PRACTICE FOR THE MOMENTS THAT MATTER" title="Speaking practice" description="Rehearse the little conversations that help you feel at home in Taiwan." action={<span className="locale-badge"><Mic size={14} /> Speak at your own pace</span>} />
    <div className="speaking-layout"><aside className="scenario-list"><p className="eyebrow">ROLE-PLAY SCENARIOS</p>{speakingScenarios.map((item) => <button key={item.id} className={`scenario-option ${scenarioId === item.id ? "active" : ""}`} onClick={() => { setScenarioId(item.id); setRecordingUrl(""); setRecordingError(""); }}><span className="scenario-icon hanzi">{item.icon}</span><span><strong>{item.title}</strong><small>{item.situation}</small></span>{progress.completedSpeaking.includes(item.id) && <CheckCircle2 size={15} className="scenario-done" />}</button>)}</aside>
      <div className="roleplay-panel"><div className="roleplay-heading"><div><span className="lesson-tag">ROLE-PLAY · BEGINNER</span><h2>{scenario.title}</h2><p>{scenario.situation}</p></div><span className="roleplay-decoration hanzi">{scenario.icon}</span></div><div className="roleplay-script">{scenario.lines.map((line, index) => <div className="script-line" key={line.chinese}><span className="script-number">{String(index + 1).padStart(2, "0")}</span><div className="script-copy"><strong className="hanzi">{line.chinese}</strong><span className="pinyin">{line.pinyin}</span><small>{line.english}</small></div><button className="icon-button" onClick={() => onSpeak(line.chinese)} aria-label={`Listen: ${line.english}`}><Volume2 size={17} /></button></div>)}</div><div className="useful-pattern"><span className="explanation-label">USEFUL PATTERN</span><p className="hanzi">你好，我叫…</p><small>Hello, my name is…</small></div><div className="roleplay-actions"><button className={`button ${recording ? "button-recording" : "button-secondary"}`} onClick={recording ? stopRecording : startRecording}>{recording ? <><Pause size={15} /> Stop recording</> : <><Mic size={15} /> Record yourself</>}</button><span className="recording-privacy">Microphone access is optional and only starts when you tap record.</span></div>{recordingError && <p className="recording-message" role="status">{recordingError}</p>}{recordingUrl && <audio className="recording-player" controls src={recordingUrl}>Your browser cannot play this recording.</audio>}<div className="roleplay-footer"><span><CheckCircle2 size={15} /> No automated pronunciation scoring</span><button className="button button-primary" onClick={markCompleted}>{progress.completedSpeaking.includes(scenario.id) ? <><Check size={15} /> Practiced</> : <>Mark practiced <ArrowRight size={15} /></>}</button></div></div></div>
  </>;
}

function Writing({ progress, onSave }: { progress: LearningProgress; onSave: (transform: (current: LearningProgress) => LearningProgress) => void }) {
  const [path, setPath] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [sentence, setSentence] = useState("");
  const taskId = "day1-greeting";
  const completed = progress.completedWriting.includes(taskId);
  const getPoint = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return `${Math.round(((event.clientX - rect.left) / rect.width) * 320)},${Math.round(((event.clientY - rect.top) / rect.height) * 180)}`;
  };
  const markDone = () => onSave((current) => ({ ...current, completedWriting: current.completedWriting.includes(taskId) ? current.completedWriting : [...current.completedWriting, taskId] }));
  return <>
    <PageHeading eyebrow="SLOW DOWN AND MAKE A MARK" title="Writing practice" description="Get to know Traditional Chinese characters by looking closely, tracing gently, and building a phrase." />
    <div className="writing-layout">
      <section className="writing-card character-writing">
        <div className="content-card-heading"><div><p className="eyebrow">TODAY'S CHARACTER</p><h3>Write 你 (you)</h3></div><span className="difficulty-tag">Beginner</span></div>
        <div className="character-practice-area">
          <div className="stroke-demo"><span className="stroke-guide hanzi">你</span><div className="stroke-sequence">{[["1", "撇"], ["2", "豎"], ["3", "撇"], ["4", "橫撇"], ["5", "豎鉤"], ["6", "撇"], ["7", "點"]].map(([number, stroke]) => <span key={number}>{number} {stroke}</span>)}</div></div>
          <div className="practice-divider" />
          <div className="writing-pad-wrap">
            <svg className="writing-pad" viewBox="0 0 320 180" aria-label="Handwriting practice area" onPointerDown={(event) => { setDrawing(true); event.currentTarget.setPointerCapture(event.pointerId); setPath(getPoint(event)); }} onPointerMove={(event) => { if (drawing) setPath((previous) => `${previous} ${getPoint(event)}`); }} onPointerUp={() => setDrawing(false)} onPointerCancel={() => setDrawing(false)}>
              <path d="M160 0v180M0 90h320" className="writing-grid" /><text x="160" y="126" textAnchor="middle" className="writing-hint">你</text>{path && <polyline points={path} className="writing-stroke" />}
            </svg>
            <button className="text-button clear-writing" onClick={() => setPath("")}><RotateCcw size={14} /> Clear</button>
            <small>Use your mouse, trackpad, or finger to practice</small>
          </div>
        </div>
        <button className="button button-primary" onClick={markDone}>{completed ? <><Check size={15} /> Practice complete</> : <>Mark today's writing complete <ArrowRight size={15} /></>}</button>
      </section>
      <section className="writing-card">
        <div className="content-card-heading"><div><p className="eyebrow">BUILD A SENTENCE</p><h3>Make it your own</h3></div><span className="grammar-symbol">字</span></div>
        <p className="writing-instruction">Put the words in order to introduce yourself.</p>
        <div className="word-tiles"><span className="word-tile hanzi">我</span><span className="word-tile hanzi">叫</span><span className="word-tile name-tile">Maya</span><span className="word-tile punctuation">。</span></div>
        <div className="sentence-answer"><label htmlFor="sentence-entry">Write the sentence here</label><input id="sentence-entry" value={sentence} onChange={(event) => setSentence(event.target.value)} placeholder="我叫 Maya。" /><span className={`answer-hint ${sentence.trim() === "我叫 Maya。" ? "correct-hint" : ""}`}>{sentence.trim() === "我叫 Maya。" ? "Beautifully written!" : "Hint: Subject + 叫 + name"}</span></div>
        <div className="match-reference"><span className="explanation-label">PINYIN</span><span>Wǒ jiào Maya.</span><span className="explanation-label">ZHUYIN</span><span>ㄨㄛˇ ㄐㄧㄠˋ Maya</span></div>
        <button className="button button-soft" onClick={markDone}><CheckCircle2 size={15} /> Save writing practice</button>
      </section>
    </div>
    <div className="writing-tip"><Sparkles size={17} /><p><strong>A note on writing:</strong> Follow the numbered stroke cues from 1–7. Practice the sequence slowly before writing from memory.</p></div>
  </>;
}

function ProgressPage({ progress }: { progress: LearningProgress }) {
  const completed = progress.completedLessons.length;
  const accuracy = progress.quizAttempts.length ? Math.round((progress.quizAttempts.reduce((sum, item) => sum + item.score / item.total, 0) / progress.quizAttempts.length) * 100) : 0;
  const recentDays = getRecentDays();
  const weekData = [1, 2, 3, 4, 5].map((week) => {
    const items = lessons.filter((lesson) => lesson.week === week);
    return { week, completed: items.filter((lesson) => progress.completedLessons.includes(lesson.day)).length, total: items.length };
  });
  return <>
    <PageHeading eyebrow="LOOK HOW FAR YOU'VE COME" title="Your learning progress" description="Every word, lesson, and brave attempt is part of your story. Here's where you are today." />
    <section className="progress-overview"><div className="progress-overview-main"><div className="progress-ring" style={{ background: `conic-gradient(#a99bd2 ${completed / 30 * 360}deg, #eeeaf5 0deg)` }}><div><strong>{Math.round(completed / 30 * 100)}<small>%</small></strong><span>complete</span></div></div><div><p className="eyebrow">30-DAY COURSE</p><h2>You're finding your flow.</h2><p>{completed} of 30 lessons completed. Keep showing up, one small practice at a time.</p><div className="progress-metrics"><span><strong>{completed}</strong> Lessons</span><span><strong>{progress.learnedVocabulary.length}</strong> Words learned</span><span><strong>{progress.streak}</strong> Day streak</span></div></div></div><div className="progress-summary-cards"><div className="mini-stat"><span>Study time</span><strong>{progress.studyMinutes}<small> min</small></strong><Clock3 size={17} /></div><div className="mini-stat"><span>Quiz accuracy</span><strong>{accuracy}<small>%</small></strong><Target size={17} /></div><div className="mini-stat"><span>Tone accuracy</span><strong>{progress.toneAttempts.total ? Math.round((progress.toneAttempts.correct / progress.toneAttempts.total) * 100) : 0}<small>%</small></strong><AudioLines size={17} /></div><div className="mini-stat"><span>Speaking practice</span><strong>{progress.completedSpeaking.length}<small> scenarios</small></strong><Mic size={17} /></div><div className="mini-stat"><span>Writing practice</span><strong>{progress.completedWriting.length}<small> tasks</small></strong><ArrowDownRight size={17} /></div></div></section>
    <div className="progress-detail-grid"><section className="progress-card"><div className="content-card-heading"><div><p className="eyebrow">YOUR COURSE AT A GLANCE</p><h3>Weekly milestones</h3></div><span className="muted-icon">30 days</span></div><div className="week-chart">{weekData.map((item) => <div className="week-chart-row" key={item.week}><span>{item.week === 5 ? "Final" : `Week ${item.week}`}</span><ProgressBar value={item.completed} max={item.total} /><span>{item.completed}/{item.total}</span></div>)}</div></section><section className="progress-card"><div className="content-card-heading"><div><p className="eyebrow">KEEP A SOFT RHYTHM</p><h3>Your weekly practice</h3></div><Flame size={18} className="muted-icon" /></div><div className="week-days">{recentDays.map((day) => { const practiced = progress.studyDates.includes(day.key); return <div className="week-day" key={day.key}><span>{day.label}</span><i className={practiced ? "practiced" : ""}>{practiced ? <Check size={13} /> : ""}</i></div>; })}</div><div className="streak-note"><Flame size={16} /><span>{progress.streak > 0 ? `You're on a ${progress.streak}-day streak. Keep going!` : "Start a daily rhythm with your first lesson."}</span></div><div className="progress-card-bottom"><span>Open review items</span><strong>{progress.mistakes.filter((item) => !item.mastered).length}</strong></div></section></div>
    <section className="recent-scores"><div className="section-title-row"><div><p className="eyebrow">LITTLE CHECK-INS</p><h2>Recent quiz scores</h2></div></div>{progress.quizAttempts.length ? progress.quizAttempts.slice(-5).reverse().map((attempt, index) => <div className="score-row" key={`${attempt.date}-${index}`}><div className="score-dot"><Check size={14} /></div><span>Quick review</span><span>{attempt.date}</span><ProgressBar value={attempt.score} max={attempt.total} /><strong>{Math.round(attempt.score / attempt.total * 100)}%</strong></div>) : <div className="empty-activity"><span className="empty-icon"><CircleHelp size={18} /></span><div><strong>Your first quiz is waiting</strong><p>Take a short check-in to start tracking your confidence.</p></div></div>}</section>
  </>;
}

export default App;
