import { PASS_THRESHOLD_PCT, getLicense, totalDurationSec } from './licenses';
import type {
  ExamAnswer,
  ExamResult,
  ExamSession,
  Question,
  SubjectResult,
} from './types';

const questionCache = new Map<string, Promise<Question[]>>();

function loadQuestions(dataFile: string): Promise<Question[]> {
  let cached = questionCache.get(dataFile);
  if (!cached) {
    cached = fetch(dataFile).then((res) => {
      if (!res.ok) {
        throw new Error(`Falha ao carregar banco de questões: ${dataFile}`);
      }
      return res.json() as Promise<Question[]>;
    });
    questionCache.set(dataFile, cached);
  }
  return cached;
}

function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function loadSubjectNames(licenseCode: string): Promise<Record<string, string>> {
  const license = getLicense(licenseCode);
  if (!license) {
    throw new Error(`Licença desconhecida: ${licenseCode}`);
  }
  const allQuestions = await loadQuestions(license.dataFile);
  const names: Record<string, string> = {};
  for (const q of allQuestions) {
    if (!names[q.subject_code]) {
      names[q.subject_code] = q.subject_name;
    }
  }
  return names;
}

export async function generateExam(licenseCode: string): Promise<ExamSession> {
  const license = getLicense(licenseCode);
  if (!license) {
    throw new Error(`Licença desconhecida: ${licenseCode}`);
  }
  const allQuestions = await loadQuestions(license.dataFile);

  const questions: Question[] = [];
  for (const subject of license.subjects) {
    const pool = allQuestions.filter((q) => q.subject_code === subject.code);
    const picked = shuffle(pool).slice(0, subject.questionCount);
    if (picked.length < subject.questionCount) {
      throw new Error(
        `Banco de questões insuficiente para a matéria ${subject.code} (${picked.length}/${subject.questionCount}).`,
      );
    }
    questions.push(...picked);
  }

  const answers: Record<string, ExamAnswer> = {};
  for (const q of questions) {
    answers[q.id] = { questionId: q.id, selectedLetter: null, flagged: false };
  }

  return {
    id: crypto.randomUUID(),
    licenseCode: license.code,
    startedAt: Date.now(),
    durationSec: totalDurationSec(license),
    questions,
    answers,
  };
}

export function computeResult(session: ExamSession, timeSpentSec: number): ExamResult {
  const license = getLicense(session.licenseCode);
  if (!license) {
    throw new Error(`Licença desconhecida: ${session.licenseCode}`);
  }

  const review = session.questions.map((question) => {
    const correctAlt = question.alternatives.find((a) => a.is_correct);
    const correctLetter = correctAlt ? correctAlt.letter : '';
    const selectedLetter = session.answers[question.id]?.selectedLetter ?? null;
    return {
      question,
      selectedLetter,
      correctLetter,
      correct: selectedLetter !== null && selectedLetter === correctLetter,
    };
  });

  const subjectResults: SubjectResult[] = license.subjects.map((subjectConfig) => {
    const subjectReview = review.filter(
      (r) => r.question.subject_code === subjectConfig.code,
    );
    const total = subjectReview.length;
    const correct = subjectReview.filter((r) => r.correct).length;
    const percentage = total > 0 ? (correct / total) * 100 : 0;
    return {
      code: subjectConfig.code,
      name: subjectReview[0]?.question.subject_name ?? subjectConfig.code,
      total,
      correct,
      percentage,
      passed: percentage >= PASS_THRESHOLD_PCT,
    };
  });

  const totalQuestions = review.length;
  const totalCorrect = review.filter((r) => r.correct).length;
  const overallPercentage = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
  const passed = subjectResults.every((s) => s.passed);

  return {
    id: session.id,
    licenseCode: session.licenseCode,
    finishedAt: Date.now(),
    durationSec: session.durationSec,
    timeSpentSec,
    totalQuestions,
    totalCorrect,
    overallPercentage,
    passed,
    subjectResults,
    review,
  };
}
