export type NavSection =
  | "overview"
  | "discover"
  | "roadmap"
  | "learn"
  | "projects"
  | "opportunities"
  | "identity";

export type EducationStage =
  | "Class 10 (Secondary)"
  | "Class 11–12 (Intermediate)"
  | "College Undergraduate"
  | "Final Year / Fresh Graduate";

export interface CareerMatch {
  id: string;
  title: string;
  matchReason: string;
  streamRequirement: string;
  dayInLife: string;
  outlook: string;
  emergingAngle: string;
  fitPercent: number;
  selected?: boolean;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  category: string;
  detail: string;
  estimatedHours: number;
  completed: boolean;
}

export interface RoadmapPhase {
  id: string;
  phaseTitle: string;
  timeframe: string;
  objective: string;
  milestones: RoadmapMilestone[];
}

export interface AlternativePathway {
  title: string;
  whenToSwitch: string;
  bridgeSteps: string;
}

export interface SkillItem {
  id: string;
  name: string;
  category: string;
  priority: "Core" | "Recommended" | "Stretch" | string;
  whyItMatters: string;
  resourceTitle: string;
  resourceProvider: string;
  targetHours: number;
  hoursLogged: number;
  status: "Not Started" | "In Progress" | "Mastered";
}

export interface ProjectItem {
  id: string;
  title: string;
  difficulty: string;
  problemSolved: string;
  techStack: string[];
  deliverable: string;
  estimatedDays: number;
  status: "Idea" | "Building" | "Shipped";
  githubUrl?: string;
  readmeMarkdown?: string;
  architectureSteps?: string[];
  openSourceAngle?: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  type: "Hackathon" | "Internship" | "Scholarship" | "Workshop" | "Open Source";
  stageEligibility: string[];
  deadline: string;
  mode: "Online" | "Hybrid" | "In-Person";
  stipendOrPrize: string;
  summary: string;
  requiredSkills: string[];
  saved: boolean;
  reminderSet: boolean;
  applicationStatus: "Not Applied" | "Preparing" | "Applied" | "Shortlisted";
}

export interface JobRoleItem {
  id: string;
  roleTitle: string;
  company: string;
  location: string;
  roleType: "Internship" | "Apprenticeship" | "Entry-Level Role" | "Research Fellowship";
  compensation: string;
  stageEligibility: string[];
  requiredSkills: string[];
  industryInsight: string;
  deadline: string;
  applicationStatus: "Exploring" | "Preparing" | "Applied" | "Interviewing";
}

export interface WeeklyTask {
  id: string;
  dayBlock: string;
  task: string;
  module: string;
  durationMinutes: number;
  done: boolean;
}

export interface AgentActionProposal {
  actionType: "add_milestone" | "add_skill" | "add_project" | "add_weekly_task" | string;
  label: string;
  title: string;
  detail: string;
  category: string;
  applied?: boolean;
}

export interface AgentMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  proactiveNudge?: string;
  suggestedActions?: AgentActionProposal[];
  timestamp: string;
}

export interface StudentProfile {
  id: string;
  name: string;
  avatarUrl: string;
  educationStage: EducationStage | string;
  streamOrMajor: string;
  city: string;
  interests: string[];
  strengths: string[];
  workStyle: string;
  goalHorizon: string;
  confusionStory: string;
  claritySummary: string;
  recommendedStreamOrTrack: string;
  chosenCareerTitle: string;
  careerMatches: CareerMatch[];
  roadmapPhases: RoadmapPhase[];
  alternativePathways: AlternativePathway[];
  skills: SkillItem[];
  projects: ProjectItem[];
  weeklyPlan: WeeklyTask[];
  agentHistory: AgentMessage[];
}
