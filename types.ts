export interface GradeComponent {
  id: string;
  name: string;
  weight: number;
  score: number;
}

export interface Course {
  id: string;
  semester: string;
  name: string;
  credits: number;
  gradePercent: number;
  components?: GradeComponent[];
}

export interface SemesterStat {
  semester: string;
  totalCredits: number;
  gpa: number;
}

export interface GlobalSemesterInfo {
  name: string;
  currentWeek: number;
  totalWeeks: number;
  startDate?: string;
}

export enum NavigationItem {
  DASHBOARD = 'Dashboard',
  MISTAKE_NOTEBOOK = 'Mistake Notebook',
  TASK_PLANNER = 'Task Planner',
  GPA_CALCULATOR = 'GPA Calculator',
  AI_TUTOR_CHAT = 'AI Tutor Chat',
  VISUAL_AIDS = 'Visual Aids',
  SETTINGS = 'Settings',
}

export interface ConceptMapNode {
  id: string;
  label: string;
  children?: ConceptMapNode[];
}

export interface SavedConceptMap {
  id: string;
  title: string;
  courseLabel: string;
  updatedAt: string;
  root: ConceptMapNode;
}