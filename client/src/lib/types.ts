/** Types partagés avec l'API. */

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: "CANDIDATE" | "ADMIN";
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface SubjectBrief {
  id: number;
  code: string;
  name: string;
  questionCount: number;
  passThreshold: number | null;
  displayOrder: number;
}

export interface Paper {
  id: number;
  code: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  questionCount: number;
  subjectCount: number;
  mode: "SIMPLE" | "GROUPEE";
  subjects: SubjectBrief[];
  attempts: number;
}

export interface SessionSummary {
  id: string;
  paper: { id: number; code: string; name: string } | null;
  status: "IN_PROGRESS" | "FINISHED" | "ABANDONED";
  finishReason: "USER" | "TIMEOUT" | "ABANDON" | null;
  startedAt: string;
  finishedAt: string | null;
  passThreshold: number;
  thresholdMode: "GLOBAL" | "PER_SUBJECT";
  score: number | null;
  percentage: number | null;
  passed: boolean | null;
  totalQuestions: number;
}

export interface SessionState {
  id: string;
  paper: { id: number; code: string; name: string } | null;
  status: string;
  endsAt: string;
  remainingSeconds: number;
  totalQuestions: number;
  durationMinutes: number;
  passThreshold: number;
  thresholdMode: "GLOBAL" | "PER_SUBJECT";
  active: boolean;
}

export interface CopyQuestion {
  position: number;
  questionId: string;
  subject: { id: number; code: string; name: string };
  topic: { id: number; name: string } | null;
  statement: string;
  options: { letter: string; text: string }[];
  state: "NOT_VISITED" | "OPENED" | "LOCKED";
  selected: string | null;
}

export interface ExamCopy {
  session: SessionState;
  questions: CopyQuestion[];
}

export interface SubjectResult {
  subjectId: number;
  code: string;
  name: string;
  questionCount: number;
  correctCount: number;
  percentage: number;
  passThreshold: number;
  passed: boolean;
}

export interface ResultQuestion {
  position: number;
  questionId: string;
  subject: { id: number; code: string };
  topic: string | null;
  statement: string;
  options: { letter: string; text: string; correct: boolean }[];
  selected: string | null;
  correct: boolean | null;
  answered: boolean;
  explanation: string | null;
}

export interface ExamResults {
  session: {
    id: string;
    paper: { id: number; code: string; name: string } | null;
    finishedAt: string;
    score: number;
    percentage: number;
    passed: boolean;
    totalQuestions: number;
    passThreshold: number;
    thresholdMode: "GLOBAL" | "PER_SUBJECT";
  };
  subjects: SubjectResult[];
  questions: ResultQuestion[];
}
