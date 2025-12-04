export type ViewState = 'dashboard' | 'screening' | 'interview' | 'candidates';

export interface SkillGap {
  skill: string;
  importance: 'High' | 'Medium' | 'Low';
}

export interface ScreeningResult {
  candidateName: string;
  matchScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  missingSkills: string[];
  recommendedDecision: 'Interview' | 'Hold' | 'Reject';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

export interface InterviewConfig {
  candidateName: string;
  role: string;
  difficulty: 'Junior' | 'Mid' | 'Senior';
}

export interface DashboardMetric {
  label: string;
  value: string;
  change: string;
  trend: 'up' | 'down' | 'neutral';
}

export interface InterviewQuestion {
  question: string;
  type: 'Technical' | 'Behavioral' | 'General';
}