import Dexie, { type Table } from 'dexie'
import type {
  AiMessage, Application, Assessment, AssessmentVersion, CalendarEvent, Competency, CompetencyEvidence,
  CompetencyHistoryEntry, CompetencyPolicy, Criterion, EvaluationRun, Submission, Exercise, Goal, Internship, InternshipStep,
  Interview, LearningModule, Lesson, Milestone, Phase, Profile, Project, ProjectSkill, Settings,
  Skill, SkillDependency, SkillJournalEntry, SlotTemplate, SubTask, Task, TaskReschedule,
  WeekPlan, WeeklyObjective, WeeklyReview, WorkSession,
} from '@/domain/types'

const V1_STORES = {
  profiles: 'id, updatedAt',
  goals: 'id, updatedAt',
  phases: 'id, updatedAt',
  skills: 'id, updatedAt',
  skillDependencies: 'id, updatedAt',
  modules: 'id, skillId',
  lessons: 'id, moduleId',
  exercises: 'id, moduleId',
  criteria: 'id, moduleId, skillId',
  projects: 'id, updatedAt',
  projectSkills: 'id, updatedAt',
  milestones: 'id, updatedAt',
  tasks: 'id, status, dueDate, weekStart, skillId, moduleId, exerciseId, projectId, updatedAt',
  taskReschedules: 'id, updatedAt',
  subTasks: 'id, updatedAt',
  weeklyObjectives: 'id, updatedAt',
  weekPlans: 'id, updatedAt',
  events: 'id, updatedAt',
  slotTemplates: 'id, updatedAt',
  internships: 'id, updatedAt',
  internshipSteps: 'id, updatedAt',
  applications: 'id, updatedAt',
  interviews: 'id, updatedAt',
  workSessions: 'id, updatedAt',
  weeklyReviews: 'id, updatedAt',
  skillJournal: 'id, updatedAt',
  aiMessages: 'id, updatedAt',
  settings: 'id, updatedAt',
} as const

export class RoadmapDB extends Dexie {
  profiles!: Table<Profile, string>
  goals!: Table<Goal, string>
  phases!: Table<Phase, string>
  skills!: Table<Skill, string>
  skillDependencies!: Table<SkillDependency, string>
  modules!: Table<LearningModule, string>
  lessons!: Table<Lesson, string>
  exercises!: Table<Exercise, string>
  criteria!: Table<Criterion, string>
  projects!: Table<Project, string>
  projectSkills!: Table<ProjectSkill, string>
  milestones!: Table<Milestone, string>
  tasks!: Table<Task, string>
  taskReschedules!: Table<TaskReschedule, string>
  subTasks!: Table<SubTask, string>
  weeklyObjectives!: Table<WeeklyObjective, string>
  weekPlans!: Table<WeekPlan, string>
  events!: Table<CalendarEvent, string>
  slotTemplates!: Table<SlotTemplate, string>
  internships!: Table<Internship, string>
  internshipSteps!: Table<InternshipStep, string>
  applications!: Table<Application, string>
  interviews!: Table<Interview, string>
  workSessions!: Table<WorkSession, string>
  weeklyReviews!: Table<WeeklyReview, string>
  skillJournal!: Table<SkillJournalEntry, string>
  aiMessages!: Table<AiMessage, string>
  settings!: Table<Settings, string>
  competencies!: Table<Competency, string>
  assessments!: Table<Assessment, string>
  assessmentVersions!: Table<AssessmentVersion, string>
  submissions!: Table<Submission, string>
  evaluationRuns!: Table<EvaluationRun, string>
  competencyPolicies!: Table<CompetencyPolicy, string>
  competencyEvidence!: Table<CompetencyEvidence, string>
  competencyHistory!: Table<CompetencyHistoryEntry, string>

  constructor(name: string) {
    super(name)
    this.version(1).stores(V1_STORES)
    // Ajout seulement : les tables v1 sont reprises telles quelles, sans upgrade() qui réécrirait des lignes.
    this.version(2).stores({
      ...V1_STORES,
      competencies: 'id, skillId, moduleId',
      assessments: 'id, competencyId',
      assessmentVersions: 'id, assessmentId',
      submissions: 'id, assessmentId',
      evaluationRuns: 'id, assessmentId, submissionId, status',
      competencyPolicies: 'id, competencyId',
      competencyEvidence: 'id, competencyId, runId',
      competencyHistory: 'id, competencyId, at',
    })
  }
}

export function createDb(name = 'roadmap2027'): RoadmapDB {
  return new RoadmapDB(name)
}

export const db = createDb()
