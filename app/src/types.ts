export interface Alternative {
  letter: string;
  text: string;
  is_correct: boolean;
}

export interface Question {
  id: string;
  statement: string;
  difficulty: number;
  source: string;
  subject_code: string;
  subject_name: string;
  license_code: string;
  alternatives: Alternative[];
}

export interface SubjectConfig {
  /** subject_code as it appears in the question JSON */
  code: string;
  questionCount: number;
  durationMin: number;
}

export interface LicenseConfig {
  code: string;
  shortName: string;
  fullName: string;
  dataFile: string;
  subjects: SubjectConfig[];
}

/** A question as answered (or not) within an exam session. */
export interface ExamAnswer {
  questionId: string;
  selectedLetter: string | null;
  flagged: boolean;
}

export interface ExamSession {
  id: string;
  licenseCode: string;
  startedAt: number;
  durationSec: number;
  questions: Question[];
  answers: Record<string, ExamAnswer>;
}

export interface SubjectResult {
  code: string;
  name: string;
  total: number;
  correct: number;
  percentage: number;
  passed: boolean;
}

export interface QuestionReview {
  question: Question;
  selectedLetter: string | null;
  correctLetter: string;
  correct: boolean;
}

export interface ExamResult {
  id: string;
  licenseCode: string;
  finishedAt: number;
  durationSec: number;
  timeSpentSec: number;
  totalQuestions: number;
  totalCorrect: number;
  overallPercentage: number;
  passed: boolean;
  subjectResults: SubjectResult[];
  review: QuestionReview[];
}
