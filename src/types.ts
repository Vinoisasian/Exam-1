export type OptionKey = "A" | "B" | "C" | "D" | "E";

export type ExamOption = {
  key: OptionKey;
  text: string;
};

export type ExamQuestion = {
  id: string;
  section: string;
  questionText: string;
  options: ExamOption[];
};

export type StartedExam = {
  success: true;
  studentId: string;
  studentName: string;
  sessionId: string;
  questions: ExamQuestion[];
};

export type ScoreAttempt = {
  attemptNumber: number;
  score: number;
};

export type StudentProfile = {
  success: true;
  studentId: string;
  studentName: string;
  attempts: ScoreAttempt[];
  highestScore: number | null;
  leaderboard: LeaderboardEntry[];
};

export type LeaderboardEntry = {
  rank: number;
  studentId: string;
  studentName: string;
  highestScore: number;
};

export type ReviewItem = {
  questionId: string;
  section: string;
  questionText: string;
  options: ExamOption[];
  selectedKey: OptionKey;
  correctKey: OptionKey;
  isCorrect: boolean;
};

export type ExamResult = {
  success: true;
  score: number;
  correctCount: number;
  totalQuestions: number;
  studentName: string;
  leaderboard: LeaderboardEntry[];
  review: ReviewItem[];
};

export type ApiFailure = {
  success: false;
  error: string;
};

export type AnswerPayload = {
  questionId: string;
  selectedKey: OptionKey;
};

export type AnswersByQuestionId = Record<string, OptionKey>;
