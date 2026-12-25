/** Career & Learnings on web: mirrors mobile/src/modules/career (schema `career`). Same conventions as planner.ts. */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@ct/shared/lib/supabase'
import { newId, now, type Stamped0 } from './data'

const cr = () => supabase.schema('career')

export const EMPLOYMENT_TYPES = ['full_time', 'part_time', 'contract', 'internship', 'freelance'] as const
export const COMP_REASONS = ['joining', 'hike', 'promotion', 'correction', 'other'] as const
export const LEARNING_KINDS = ['course', 'book', 'certification', 'talk', 'project', 'other'] as const
export const LEARNING_STATUSES = ['planned', 'in_progress', 'done'] as const
export const LEVEL_LABEL = ['', 'Beginner', 'Basic', 'Comfortable', 'Advanced', 'Expert']
export const SKILL_CATEGORIES = ['Frontend', 'Backend', 'AI/ML', 'Cloud & DevOps', 'Tools', 'Language', 'Soft skill']
export const label = (s: string) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())

export interface CareerProfile extends Stamped0 { id: string; full_name: string | null; headline: string | null; summary: string | null; email: string | null; phone: string | null; location: string | null; links: string | null }
export interface Experience extends Stamped0 { id: string; company: string; role: string; employment_type: (typeof EMPLOYMENT_TYPES)[number]; location: string | null; start_date: string; end_date: string | null; description: string | null; highlights: string | null; skills: string | null; sort_order: number }
export interface Compensation extends Stamped0 { id: string; experience_id: string | null; effective_date: string; reason: (typeof COMP_REASONS)[number]; fixed_paise: number; variable_paise: number; stock_paise: number; one_time_paise: number; monthly_in_hand_paise: number | null; note: string | null }
export interface Education extends Stamped0 { id: string; institution: string; degree: string | null; field: string | null; start_date: string | null; end_date: string | null; grade: string | null; description: string | null; sort_order: number }
export interface Skill extends Stamped0 { id: string; name: string; category: string | null; level: number | null; sort_order: number }
export interface Certification extends Stamped0 { id: string; name: string; issuer: string | null; issue_date: string | null; expiry_date: string | null; credential_id: string | null; url: string | null }
export interface CareerProject extends Stamped0 { id: string; name: string; experience_id: string | null; role: string | null; url: string | null; start_date: string | null; end_date: string | null; description: string | null; tech: string | null; sort_order: number }
export interface Achievement extends Stamped0 { id: string; title: string; experience_id: string | null; date: string | null; description: string | null }
export interface Learning extends Stamped0 { id: string; title: string; kind: (typeof LEARNING_KINDS)[number]; provider: string | null; status: (typeof LEARNING_STATUSES)[number]; progress: number; started_at: string | null; finished_at: string | null; url: string | null; note: string | null }

export type CareerTable = 'career_profile' | 'experiences' | 'compensation' | 'education' | 'skills' | 'certifications' | 'career_projects' | 'achievements' | 'learnings'

async function all<T>(table: CareerTable): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await cr().from(table).select('*').is('deleted_at', null).order('id').range(from, from + 999)
    if (error) throw error
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < 1000) break
  }
  return out
}
const q = <T,>(table: CareerTable) => () => useQuery({ queryKey: ['cr', table], queryFn: () => all<T>(table) })
export const useProfile = q<CareerProfile>('career_profile')
export const useExperiences = q<Experience>('experiences')
export const useCompensation = q<Compensation>('compensation')
export const useEducation = q<Education>('education')
export const useSkills = q<Skill>('skills')
export const useCertifications = q<Certification>('certifications')
export const useCareerProjects = q<CareerProject>('career_projects')
export const useAchievements = q<Achievement>('achievements')
export const useLearnings = q<Learning>('learnings')

export function useCareerActions() {
  const qc = useQueryClient()
  const save = async (table: CareerTable, row: Record<string, unknown>) => {
    const t = now(); const isNew = !row.id
    const payload = { ...row, id: row.id ?? newId(), updated_at: t, ...(isNew ? { created_at: t, deleted_at: null } : {}) }
    const { error } = await cr().from(table).upsert(payload, { onConflict: 'user_id,id' }); if (error) throw error
    await qc.invalidateQueries({ queryKey: ['cr'] })
  }
  const remove = async (table: CareerTable, id: string) => {
    const t = now(); const { error } = await cr().from(table).update({ deleted_at: t, updated_at: t }).eq('id', id); if (error) throw error
    await qc.invalidateQueries({ queryKey: ['cr'] })
  }
  return { save, remove }
}
