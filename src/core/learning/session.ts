/** One started session (spec 06). Written when it starts, updated after each answer and at the end. */
export interface SessionRecord {
  id: string;
  /** ISO date time. */
  startedAt: string;
  endedAt: string | null;
  plannedLength: number;
  answeredCount: number;
  correctCount: number;
  /** False when quit or interrupted: does not count toward the daily goal. */
  completed: boolean;
  /** Local day, YYYY-MM-DD. */
  day: string;
}
