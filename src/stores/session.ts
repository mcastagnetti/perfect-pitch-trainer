import type { FeedbackCue } from '@/audio/engine';
import { planEarCleaner } from '@/core/music/ear-cleaner';
import { localDay } from '@/core/gamification/days';
import { isCorrectAnswer, scoreAnswers, type AnswerRecord } from '@/core/learning/answer';
import type { SessionRecord } from '@/core/learning/session';
import { pickTarget } from '@/core/learning/target';
import { voiceTarget } from '@/core/learning/voicing';
import { midiNote, octaveOf, type MidiNote, type PitchClass } from '@/core/music/pitch';
import type { Timbre } from '@/core/music/timbre';
import { useServices } from '@/services';
import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { useProgressStore } from './progress';
import { useSettingsStore } from './settings';
import { reportStorageError } from './storage-errors';

/** Delay before moving on after a correct answer (spec 02). */
export const AUTO_ADVANCE_MS = 600;
/** Lets the wrong cue fade before the target is replayed. */
export const REPLAY_DELAY_MS = 400;

/**
 * idle -> question -> feedback -> earCleaner -> question ... -> finished.
 * `question`: the target was played (or is playing), the grid is enabled.
 * `feedback`: answered; correct auto-advances, wrong waits for `continue()`.
 * `earCleaner`: interference sound before the next question; never before the first or after the last.
 */
export type SessionPhase = 'idle' | 'question' | 'feedback' | 'earCleaner' | 'finished';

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
  /** Which part of the wrong-answer replay is sounding, for labels. */
  replaying: 'target' | 'answer' | null;
}

export const useSessionStore = defineStore('session', () => {
  const { audio, haptics, rng, clock, newId, repositories, storagePersistence } = useServices();
  const settings = useSettingsStore();
  const progress = useProgressStore();

  const phase = ref<SessionPhase>('idle');
  const sessionId = ref<string | null>(null);
  const plannedLength = ref(0);
  const question = shallowRef<Question | null>(null);
  const feedback = ref<Feedback | null>(null);
  /** This session's answers, oldest first. */
  const answers = shallowRef<readonly AnswerRecord[]>([]);
  /** True while a target or replay sounds (listening animation). */
  const isPlaying = ref(false);

  // Bumped on every question change so stale async continuations do nothing.
  let generation = 0;
  let advanceTimer: ReturnType<typeof setTimeout> | null = null;
  /** The current session's saved record; plain data, saved after every change. */
  let record: SessionRecord | null = null;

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
    askQuestion(0);
  }

  function askQuestion(index: number): void {
    generation += 1;
    const target = pickTarget(progress.stage, progress.noteOrder, progress.history, rng);
    const midiNotes = voiceTarget(target, rng);
    question.value = { index, target, midiNotes, timbre: 'piano', startedAt: clock() };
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
    answers.value = [...answers.value, answerRecord];
    progress.recordAnswer(answerRecord);
    updateRecord({ answeredCount: score.value.answered, correctCount: score.value.correct });

    audio.stopAll();
    feedback.value = {
      correct,
      target: current.target,
      answer: answerRecord.answer,
      replaying: null,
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
      phase.value = 'finished';
      void completeRecord();
      return;
    }
    void playEarCleaner(next);
  }

  /** #8: pass the unlocked timbres here so the cleaner notes use them too. */
  function earCleanerTimbres(): Timbre[] {
    return ['piano'];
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

  /**
   * Leaves the session (the view asks for confirmation first). Answers already given stay in the
   * history; an unfinished session is saved as incomplete.
   */
  function quit(): void {
    if (phase.value === 'question' || phase.value === 'feedback') {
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
    record = null;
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
    const replays: { part: 'target' | 'answer'; notes: MidiNote[] }[] = [
      { part: 'target', notes: current.midiNotes },
      { part: 'answer', notes: picked.map((pc, i) => sameOctave(pc, current.midiNotes[i])) },
    ];
    for (const { part, notes } of replays) {
      if (gen !== generation || !feedback.value) return;
      feedback.value.replaying = part;
      await playTracked(notes, current.timbre, gen);
    }
    if (gen === generation && feedback.value) feedback.value.replaying = null;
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
    progress: progressLabel,
    score,
    start,
    answer,
    continue: continueSession,
    quit,
  };
});

function sameOctave(pitchClass: PitchClass, reference: MidiNote | undefined): MidiNote {
  return midiNote(pitchClass, reference === undefined ? 4 : octaveOf(reference));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
