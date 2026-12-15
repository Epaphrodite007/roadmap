import Dexie, { type Table } from 'dexie'
import type {
  AiMessage, Application, CalendarEvent, Criterion, Exercise, Goal, Internship, InternshipStep,
  Interview, LearningModule, Lesson, Milestone, Phase, Profile, Project, ProjectSkill, Settings,
  Skill, SkillDependency, SkillJournalEntry, SlotTemplate, SubTask, Task, TaskReschedule,
  WeekPlan, WeeklyObjective, WeeklyReview, WorkSession,
} from '@/domain/types'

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

  constructor(name: string) {
    super(name)
    this.version(1).stores({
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
    })
  }
}

export function createDb(name = 'roadmap2027'): RoadmapDB {
  return new RoadmapDB(name)
}

export const db = createDb()
