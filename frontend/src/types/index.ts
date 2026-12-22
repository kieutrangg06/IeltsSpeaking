export interface User {
  id: string;
  email: string;
  full_name: string;
  target_band: number;
  is_admin?: boolean;
  created_at: string;
}

export interface Topic {
  id: number;
  title: string;
  part: 1 | 2 | 3;
}

export interface Question {
  id: number;
  topic_id: number;
  question_text: string;
  cue_card_points?: string[] | null;
  sample_ideas?: string | null;
  topic?: Topic;
}

export interface CriteriaScores {
  fluency_and_coherence: number;
  lexical_resource: number;
  grammatical_accuracy: number;
}

export interface GrammarCorrection {
  original: string;
  corrected: string;
  explanation: string;
}

export interface VocabularyEnhancement {
  original_word: string;
  recommended_upgrade: string;
  usage_example: string;
}

export interface AIEvaluationResult {
  overall_band: number;
  criteria_scores: CriteriaScores;
  grammar_corrections: GrammarCorrection[];
  vocabulary_enhancements: VocabularyEnhancement[];
  model_answer: string;
}

export interface Submission {
  id: string;
  user_id: string;
  question_id: number;
  audio_path: string;
  transcript: string;
  overall_band: number;
  fluency_score: number;
  lexical_score: number;
  grammar_score: number;
  feedback_json: AIEvaluationResult;
  model_answer: string;
  created_at: string;
  question?: Question;
}

export interface ProgressPoint {
  date: string;
  submission_id: string;
  question_text: string;
  part: number;
  overall_band: number;
  fluency_score: number;
  lexical_score: number;
  grammar_score: number;
}

export interface StatsResponse {
  total_practices: number;
  average_band: number;
  best_band: number;
  current_band: number;
  target_band: number;
  progress_chart: ProgressPoint[];
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

