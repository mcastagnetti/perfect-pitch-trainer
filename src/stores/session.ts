import type { FeedbackCue } from '@/audio/engine';
import { planEarCleaner } from '@/core/music/ear-cleaner';
import { localDay } from '@/core/gamification/days';
import { isCorrectAnswer, scoreAnswers, type AnswerRecord } from '@/core/learning/answer';
import { recoveredNotes } from '@/core/gamification/badges';
import { addedNote, introductionNotes, nextStage } from '@/core/learning/level-up';
import type { SessionRecord } from '@/core/learning/session';
import type { Stage } from '@/core/learning/stage';
import { pickTarget } from '@/core/learning/target';
import { pickTimbre, timbrePool } from '@/core/learning/timbres';
import { voiceTarget } from '@/core/learning/voicing';
import {
  midiNote,
  octaveOf,
  pitchClassOf,
  type MidiNote,
  type PitchClass,
} from '@/core/music/pitch';
import type { BadgeId } from '@/core/gamification/badges';
import type { Timbre } from '@/core/music/timbre';
import { useServices } from '@/services';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { useGamificationStore } from './gamification';
import { useProgressStore } from './progress';
import { useSettingsStore } from './settings';
import { reportStorageError } from './storage-errors';

/** Delay before moving on after a correct answer (spec 02). */
export const AUTO_ADVANCE_MS = 600;
/** Lets the wrong cue fade before the target is replayed. */
export const REPLAY_DELAY_MS = 400;
/** Silence between the plays of a new note's introduction. */
export const INTRODUCTION_GAP_MS = 600;
/** Without any answer after this long in the very first session, hint at the iOS silent switch. */
export const SOUND_HINT_MS = 10_000;

/**
 * idle -> [introduction] -> question -> feedback -> earCleaner -> question ... -> finished.
 * `introduction`: first session at a stage that added a note; unscored, the user starts the questions.
 * `question`: the target was played (or is playing), the grid is enabled.
 * `feedback`: answered; correct auto-advances, wrong waits for `continue()`.
 * `earCleaner`: interference sound before the next question; never before the first or after the last.
 */
export type SessionPhase =
  'idle' | 'introduction' | 'question' | 'feedback' | 'earCleaner' | 'finished';

export interface Question {
  /** 0-based. */
  index: number;
  target: PitchClass[];
  midiNotes: MidiNote[];
  timbre: Timbre;
  /** Clock time when the target started, for reaction time. */
  startedAt: number;
}

export interface Feedback {
  correct: boolean;
  target: PitchClass[];
  answer: PitchClass[];
  /**
   * Which part of the wrong-answer replay is sounding, for labels. Single voice: the target, then
   * the picked note. Chord: the target, then each of its notes alone (`replayingNote`).
   */
  replaying: 'target' | 'answer' | 'note' | null;
  replayingNote: PitchClass | null;
}

export interface Introduction {
  note: PitchClass;
  /** Plays started so far (1..INTRODUCTION_PLAYS). */
  played: number;
  /** All plays done: the user can start the questions. */
  ready: boolean;
}

export interface LevelUpProposal {
  stage: Stage;
  /** `null` when the next stage changes the voice count instead of adding a note. */
  note: PitchClass | null;
}

export const useSessionStore = defineStore('session', () => {
  const { audio, haptics, rng, clock, newId, repositories, storagePersistence } = useServices();
  const settings = useSettingsStore();
  const progress = useProgressStore();
  const gamification = useGamificationStore();

  const phase = ref<SessionPhase>('idle');
  const sessionId = ref<string | null>(null);
  const plannedLength = ref(0);
  const question = shallowRef<Question | null>(null);
  const feedback = ref<Feedback | null>(null);
  /** This session's answers, oldest first. */
  const answers = shallowRef<readonly AnswerRecord[]>([]);
  /** True while a target or replay sounds (listening animation). */
  const isPlaying = ref(false);
  const introduction = ref<Introduction | null>(null);
  /** Set when a finished session leaves the user qualified (spec 01). */
  const levelUp = ref<LevelUpProposal | null>(null);
  /** Timbres unlocked by accepting this session's level-up, for the summary. */
  const timbreUnlocks = ref<Timbre[]>([]);
  /** Badges earned by this session or by accepting its level-up, in order, for the summary. */
  const badgesEarned = ref<BadgeId[]>([]);
  /** "No sound? Check silent mode and volume": first session, no answer yet after SOUND_HINT_MS. */
  const soundHint = ref(false);

  // Bumped on every question change so stale async continuations do nothing.
  let generation = 0;
  let advanceTimer: ReturnType<typeof setTimeout> | null = null;
  /** The current session's saved record; plain data, saved after every change. */
  let record: SessionRecord | null = null;
  let hintTimer: ReturnType<typeof setTimeout> | null = null;
  /** True while the first session has had no answer: the hint may still show up. */
  let hintPending = false;
  let backgrounded = false;
  /** What to do when the app comes back, depending on what the interruption cut. */
  let resumeAction: (() => void) | null = null;

  const progressLabel = computed(() => ({
    current: question.value ? question.value.index + 1 : answers.value.length,
    total: plannedLength.value,
  }));
  const score = computed(() => scoreAnswers(answers.value));

  function start(): void {
    reset();
    sessionId.value = newId();
    plannedLength.value = settings.sessionLength;
    const now = new Date(clock());
    record = {
      id: sessionId.value,
      startedAt: now.toISOString(),
      endedAt: null,
      plannedLength: plannedLength.value,
      answeredCount: 0,
      correctCount: 0,
      completed: false,
      day: localDay(now),
    };
    void saveRecord();
    hintPending = progress.history.length === 0;
    if (hintPending) armSoundHint();
    const note = progress.introducedNote;
    if (note === null) askQuestion(0);
    else introduce(note);
  }

  function introduce(note: PitchClass): void {
    generation += 1;
    phase.value = 'introduction';
    introduction.value = { note, played: 0, ready: false };
    void playIntroduction(introductionNotes(note, rng), generation);
  }

  async function playIntroduction(notes: MidiNote[], gen: number): Promise<void> {
    for (const [i, note] of notes.entries()) {
      if (i > 0) await delay(INTRODUCTION_GAP_MS);
      if (gen !== generation || !introduction.value) return;
      introduction.value.played = i + 1;
      await playTracked([note], 'piano', gen);
    }
    if (gen === generation && introduction.value) introduction.value.ready = true;
  }

  /** Ends the introduction once its plays are done. */
  function beginQuestions(): void {
    if (phase.value !== 'introduction' || !introduction.value?.ready) return;
    introduction.value = null;
    askQuestion(0);
  }

  function askQuestion(index: number): void {
    generation += 1;
    const target = pickTarget(progress.stage, progress.noteOrder, progress.history, rng);
    const midiNotes = voiceTarget(target, rng);
    const timbre = pickTimbre(settings.timbreMode, gamification.unlockedTimbres, rng);
    question.value = { index, target, midiNotes, timbre, startedAt: clock() };
    feedback.value = null;
    phase.value = 'question';
    void playTracked(midiNotes, question.value.timbre, generation);
  }

  function answer(pitchClasses: PitchClass[]): void {
    const current = question.value;
    if (phase.value !== 'question' || !current || !sessionId.value) return;
    const now = clock();
    const correct = isCorrectAnswer(current.target, pitchClasses);
    const answerRecord: AnswerRecord = {
      id: newId(),
      sessionId: sessionId.value,
      answeredAt: new Date(now).toISOString(),
      stage: { ...progress.stage },
      target: current.target,
      midiNotes: current.midiNotes,
      timbre: current.timbre,
      answer: [...pitchClasses],
      correct,
      reactionMs: now - current.startedAt,
    };
    clearSoundHint();
    answers.value = [...answers.value, answerRecord];
    progress.recordAnswer(answerRecord);
    updateRecord({ answeredCount: score.value.answered, correctCount: score.value.correct });

    audio.stopAll();
    feedback.value = {
      correct,
      target: current.target,
      answer: answerRecord.answer,
      replaying: null,
      replayingNote: null,
    };
    phase.value = 'feedback';
    giveCue(correct ? 'correct' : 'wrong');

    if (correct) advanceTimer = setTimeout(advance, AUTO_ADVANCE_MS);
    else void replayDifference(current, answerRecord.answer, generation);
  }

  /** Continue button or Enter. Also skips the correct-answer delay. */
  function continueSession(): void {
    if (phase.value !== 'feedback') return;
    audio.stopAll();
    advance();
  }

  function advance(): void {
    clearAdvanceTimer();
    const next = (question.value?.index ?? -1) + 1;
    if (next >= plannedLength.value) {
      generation += 1;
      question.value = null;
      isPlaying.value = false;
      if (record) {
        gamification.recordCompletedSession(record.day);
        badgesEarned.value = gamification.evaluateBadges({
          session: { ...score.value, day: record.day },
          recovered: recoveredFragile(),
        });
      }
      phase.value = 'finished';
      proposeLevelUp();
      void completeRecord();
      return;
    }
    void playEarCleaner(next);
  }

  /** Whether this session's answers lifted a note out of the fragile list (badge `comeback`). */
  function recoveredFragile(): boolean {
    const ids = new Set(answers.value.map((a) => a.id));
    const before = progress.history.filter((a) => !ids.has(a.id));
    return recoveredNotes(progress.stage, before, progress.history).length > 0;
  }

  /** The question timbre pool: cleaner notes must not sound like a different instrument set. */
  function earCleanerTimbres(): Timbre[] {
    return timbrePool(settings.timbreMode, gamification.unlockedTimbres);
  }

  async function playEarCleaner(next: number): Promise<void> {
    generation += 1;
    const gen = generation;
    feedback.value = null;
    phase.value = 'earCleaner';
    isPlaying.value = true;
    try {
      await audio.playEarCleaner(planEarCleaner(settings.earCleaner, earCleanerTimbres(), rng));
    } catch (error) {
      // A broken cleaner must not block the exercise.
      console.error(error);
    }
    if (gen !== generation) return;
    askQuestion(next);
  }

  function proposeLevelUp(): void {
    const next = nextStage(progress.stage);
    if (!next || !progress.qualified) {
      // pendingLevelUp means "qualified but declined": it lapses when the user no longer qualifies.
      progress.pendingLevelUp = false;
      return;
    }
    levelUp.value = { stage: next, note: addedNote(next, progress.noteOrder) };
  }

  function acceptLevelUp(): void {
    if (!levelUp.value) return;
    levelUp.value = null;
    progress.acceptLevelUp();
    timbreUnlocks.value = gamification.unlockTimbres(progress.stage, progress.noteOrder);
    badgesEarned.value = [...badgesEarned.value, ...gamification.evaluateBadges()];
  }

  function declineLevelUp(): void {
    if (!levelUp.value) return;
    levelUp.value = null;
    progress.declineLevelUp();
  }

  /**
   * The page was hidden: the engine already stops its sounds, here the session stops what it had
   * scheduled, so nothing plays or advances while the user is away.
   */
  function background(): void {
    if (backgrounded) return;
    backgrounded = true;
    clearHintTimer();
    const current = question.value;
    const intro = introduction.value;
    switch (phase.value) {
      case 'question':
        if (!current) break;
        cancelPlayback();
        resumeAction = () => replayQuestion(current);
        break;
      case 'feedback': {
        cancelPlayback();
        clearAdvanceTimer();
        if (feedback.value) feedback.value.replaying = null;
        // A wrong answer already waits for Continue; a correct one resumes its short delay.
        if (feedback.value?.correct) {
          resumeAction = () => {
            advanceTimer = setTimeout(advance, AUTO_ADVANCE_MS);
          };
        }
        break;
      }
      case 'earCleaner': {
        cancelPlayback();
        const next = (current?.index ?? -1) + 1;
        resumeAction = () => askQuestion(next);
        break;
      }
      case 'introduction':
        if (intro && !intro.ready) {
          cancelPlayback();
          resumeAction = () => introduce(intro.note);
        }
        break;
      default:
        break;
    }
    audio.stopAll();
  }

  /** The page is visible again: replays the question that was left unanswered. */
  function foreground(): void {
    if (!backgrounded) return;
    backgrounded = false;
    const action = resumeAction;
    resumeAction = null;
    action?.();
    if (hintPending && !soundHint.value) armSoundHint();
  }

  /** Invalidates pending async continuations of the current question. */
  function cancelPlayback(): void {
    generation += 1;
    isPlaying.value = false;
  }

  /** Same question, same sound; reaction time restarts since the user could not hear it before. */
  function replayQuestion(current: Question): void {
    generation += 1;
    question.value = { ...current, startedAt: clock() };
    void playTracked(current.midiNotes, current.timbre, generation);
  }

  function armSoundHint(): void {
    clearHintTimer();
    hintTimer = setTimeout(() => (soundHint.value = true), SOUND_HINT_MS);
  }

  function clearHintTimer(): void {
    if (hintTimer !== null) clearTimeout(hintTimer);
    hintTimer = null;
  }

  function clearSoundHint(): void {
    hintPending = false;
    clearHintTimer();
    soundHint.value = false;
  }

  /**
   * Leaves the session (the view asks for confirmation first). Answers already given stay in the
   * history; an unfinished session is saved as incomplete.
   */
  function quit(): void {
    if (
      phase.value === 'introduction' ||
      phase.value === 'question' ||
      phase.value === 'feedback' ||
      phase.value === 'earCleaner'
    ) {
      updateRecord({ endedAt: new Date(clock()).toISOString() });
    }
    reset();
    audio.stopAll();
  }

  function reset(): void {
    generation += 1;
    clearAdvanceTimer();
    phase.value = 'idle';
    sessionId.value = null;
    question.value = null;
    feedback.value = null;
    answers.value = [];
    isPlaying.value = false;
    introduction.value = null;
    levelUp.value = null;
    timbreUnlocks.value = [];
    badgesEarned.value = [];
    record = null;
    resumeAction = null;
    backgrounded = false;
    clearSoundHint();
  }

  function updateRecord(changes: Partial<SessionRecord>): void {
    if (!record) return;
    record = { ...record, ...changes };
    void saveRecord();
  }

  function saveRecord(): Promise<boolean> {
    if (!record) return Promise.resolve(false);
    return repositories.sessions.save(record).then(
      () => true,
      (error) => {
        reportStorageError(error);
        return false;
      },
    );
  }

  async function completeRecord(): Promise<void> {
    if (!record) return;
    record = { ...record, endedAt: new Date(clock()).toISOString(), completed: true };
    if (!(await saveRecord())) return;
    try {
      const sessions = await repositories.sessions.all();
      if (sessions.filter((s) => s.completed).length === 1) await storagePersistence.persist();
    } catch (error) {
      reportStorageError(error);
    }
  }

  function clearAdvanceTimer(): void {
    if (advanceTimer !== null) clearTimeout(advanceTimer);
    advanceTimer = null;
  }

  async function replayDifference(
    current: Question,
    picked: PitchClass[],
    gen: number,
  ): Promise<void> {
    await delay(REPLAY_DELAY_MS);
    if (gen !== generation) return;
    for (const step of replaySteps(current, picked)) {
      if (gen !== generation || !feedback.value) return;
      feedback.value.replaying = step.part;
      feedback.value.replayingNote = step.note;
      await playTracked(step.notes, current.timbre, gen);
    }
    if (gen === generation && feedback.value) {
      feedback.value.replaying = null;
      feedback.value.replayingNote = null;
    }
  }

  async function playTracked(notes: MidiNote[], timbre: Timbre, gen: number): Promise<void> {
    isPlaying.value = true;
    try {
      await audio.play(notes, timbre);
    } finally {
      if (gen === generation) isPlaying.value = false;
    }
  }

  function giveCue(cue: FeedbackCue): void {
    if (settings.feedbackSounds) audio.playCue(cue);
    if (settings.haptics) haptics.pulse(cue);
  }

  return {
    phase,
    sessionId,
    plannedLength,
    question,
    feedback,
    answers,
    isPlaying,
    introduction,
    levelUp,
    timbreUnlocks,
    badgesEarned,
    soundHint,
    progress: progressLabel,
    score,
    start,
    answer,
    continue: continueSession,
    beginQuestions,
    background,
    foreground,
    acceptLevelUp,
    declineLevelUp,
    quit,
  };
});

interface ReplayStep {
  part: 'target' | 'answer' | 'note';
  note: PitchClass | null;
  notes: MidiNote[];
}

/** Spec 02, wrong feedback: what is replayed after a wrong answer, in order. */
function replaySteps(current: Question, picked: PitchClass[]): ReplayStep[] {
  const target: ReplayStep = { part: 'target', note: null, notes: current.midiNotes };
  if (current.target.length === 1) {
    const reference = current.midiNotes[0];
    const answer = picked.map((pc) => sameOctave(pc, reference));
    return [target, { part: 'answer', note: picked[0] ?? null, notes: answer }];
  }
  return [
    target,
    ...current.midiNotes.map((midi) => ({
      part: 'note' as const,
      note: pitchClassOf(midi),
      notes: [midi],
    })),
  ];
}

function sameOctave(pitchClass: PitchClass, reference: MidiNote | undefined): MidiNote {
  return midiNote(pitchClass, reference === undefined ? 4 : octaveOf(reference));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
