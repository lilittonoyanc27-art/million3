export type TenseType = 'perfecto' | 'indefinido' | 'imperfecto' | 'situacion';

export interface Option {
  id: string; // 'a' | 'b' | 'c' | 'd'
  textEs: string;
  textHy: string;
}

export interface Question {
  id: number;
  category: 'grammar' | 'practice';
  difficulty?: 'standard' | 'advanced';
  situationEs?: string;
  situationHy?: string;
  questionEs: string;
  questionHy: string;
  options: Option[];
  correctIndex: number; // 0, 1, 2, 3
  tense: TenseType;
  marker: string; // e.g. "Hoy", "Ayer", "Cuando era pequeño"
  markerHy: string;
  explanationHy: string;
  explanationRu: string;
  ruleSummary: string;
}

export type GameMode = 'grammar30' | 'practice10' | 'all40' | 'study';

export type QuestionState = 'unanswered' | 'selected' | 'confirmed';

export interface UserAnswer {
  questionId: number;
  selectedOptionIndex: number;
  isCorrect: boolean;
  timeSpentSeconds: number;
}

export interface LifelineState {
  fiftyFifty: boolean;
  audiencePoll: boolean;
  grammarHint: boolean;
  showTranslation: boolean;
}
