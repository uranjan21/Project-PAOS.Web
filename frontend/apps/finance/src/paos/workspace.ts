// Workspace pure logic, the web port of mobile/src/modules/tasks/workspace.ts (tested there): options
// (`settings.kv` key `workspace.config`), link rules between goals, milestones, projects and tasks, and derived
// progress. Keep the two files in step. Link rules take camelCase ids; planner.ts maps the snake_case rows.

export type Area = 'finance' | 'health' | 'career'
export type GoalStatus = 'active' | 'paused' | 'done' | 'canceled'

// ─── Options ──────────────────────────────────────────────────────────────────

export type WorkspaceConfig = {
  /** Show Goals (tab, pickers, project goal field). */
  goals: boolean;
  /** Show Milestones (tab, pickers, goal milestones). */
  milestones: boolean;
  /** Completing the last open task of a milestone completes the milestone (and unticking reopens it). */
  autoComplete: boolean;
  /** New tasks start with today's date. */
  dueToday: boolean;
  /** Area new tasks, projects and goals start in; null = General. */
  defaultArea: Area | null;
};

export const DEFAULT_WORKSPACE_CONFIG: WorkspaceConfig = {
  goals: true,
  milestones: true,
  autoComplete: false,
  dueToday: false,
  defaultArea: null,
};

/** Tolerant parse of the stored JSON (missing or malformed -> defaults, unknown keys ignored). */
export function parseWorkspaceConfig(raw: string | null | undefined): WorkspaceConfig {
  const out = { ...DEFAULT_WORKSPACE_CONFIG };
  if (!raw) return out;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    if (typeof v.goals === 'boolean') out.goals = v.goals;
    if (typeof v.milestones === 'boolean') out.milestones = v.milestones;
    if (typeof v.autoComplete === 'boolean') out.autoComplete = v.autoComplete;
    if (typeof v.dueToday === 'boolean') out.dueToday = v.dueToday;
    if (v.defaultArea === 'finance' || v.defaultArea === 'health' || v.defaultArea === 'career') out.defaultArea = v.defaultArea;
    else if (v.defaultArea === null || v.defaultArea === 'general') out.defaultArea = null;
  } catch {
    /* keep defaults */
  }
  return out;
}

/** Stored form: `defaultArea` is 'general' for none, so the JSON has no nulls. */
export function serializeWorkspaceConfig(c: WorkspaceConfig): string {
  return JSON.stringify({ goals: c.goals, milestones: c.milestones, autoComplete: c.autoComplete, dueToday: c.dueToday, defaultArea: c.defaultArea ?? 'general' });
}

// ─── Link rules ───────────────────────────────────────────────────────────────

export type TaskLinks = { goalId: string | null; projectId: string | null; milestoneId: string | null };
export type LinkLookup = {
  project(id: string): { goalId: string | null } | undefined;
  milestone(id: string): { goalId: string | null; projectId: string | null } | undefined;
};
export type LinkField = 'goal' | 'project' | 'milestone' | 'none';

/**
 * Makes a task's goal / project / milestone consistent after the user changed `changed` (that choice wins; the
 * others are derived or cleared). Unknown ids (deleted rows) are cleared.
 */
export function reconcileTaskLinks(next: TaskLinks, changed: LinkField, look: LinkLookup): TaskLinks {
  let { goalId, projectId, milestoneId } = next;
  const project = projectId ? look.project(projectId) : undefined;
  const milestone = milestoneId ? look.milestone(milestoneId) : undefined;
  if (projectId && !project) projectId = null;
  if (milestoneId && !milestone) milestoneId = null;

  if (changed === 'milestone' && milestone) {
    goalId = milestone.goalId;
    if (milestone.projectId) projectId = milestone.projectId;
    else if (projectId && look.project(projectId)?.goalId !== goalId) projectId = null;
  } else if (changed === 'project' && project) {
    goalId = project.goalId;
    if (milestone && (milestone.goalId !== goalId || (milestone.projectId && milestone.projectId !== projectId))) milestoneId = null;
  } else if (changed === 'goal') {
    if (projectId && look.project(projectId)?.goalId !== goalId) projectId = null;
    if (milestoneId) {
      const m = look.milestone(milestoneId);
      if (!m || m.goalId !== goalId || (m.projectId && m.projectId !== projectId)) milestoneId = null;
    }
  } else {
    // A link was cleared: re-check what is left against it.
    if (projectId) goalId = look.project(projectId)?.goalId ?? null;
    if (milestoneId) {
      const m = look.milestone(milestoneId);
      if (!m || m.goalId !== goalId || (m.projectId && m.projectId !== projectId)) milestoneId = null;
    }
  }
  return { goalId, projectId, milestoneId };
}

/** Projects a task could pick: the goal's projects when a goal is chosen, otherwise every one. */
export function projectsForGoal<P extends { goalId: string | null }>(projects: readonly P[], goalId: string | null): P[] {
  return goalId ? projects.filter((p) => p.goalId === goalId) : [...projects];
}

/** Milestones a task could pick: those of its goal (and project when the milestone has one). */
export function milestonesFor<M extends { goalId: string | null; projectId: string | null }>(
  milestones: readonly M[],
  goalId: string | null,
  projectId: string | null,
): M[] {
  // Nothing chosen yet: offer every milestone (picking one sets the goal and project). Otherwise stay in the task's goal.
  return milestones.filter((m) => (goalId || projectId ? m.goalId === goalId : true) && (!m.projectId || !projectId || m.projectId === projectId));
}

// ─── Derived progress (0..1) ──────────────────────────────────────────────────

export type Counts = { open: number; done: number };

export function ratio({ open, done }: Counts): number {
  const total = open + done;
  return total === 0 ? 0 : done / total;
}

/** A milestone: its tasks' completion; with no tasks it is 1 when ticked off, else 0. */
export function milestoneProgress(m: { doneAt: number | null }, tasks: Counts): number {
  return tasks.open + tasks.done > 0 ? ratio(tasks) : m.doneAt !== null ? 1 : 0;
}

/** A milestone ticked off by hand counts as complete whatever its tasks say. */
export function milestoneValue(m: { doneAt: number | null }, tasks: Counts): number {
  return m.doneAt !== null ? 1 : milestoneProgress(m, tasks);
}

/**
 * A goal: the mean of its milestones' progress when it has milestones (and they are on), otherwise the
 * completion of the tasks linked to it. 0 with nothing to measure.
 */
export function goalProgress(milestoneValues: readonly number[], tasks: Counts): number {
  if (milestoneValues.length > 0) return milestoneValues.reduce((a, b) => a + b, 0) / milestoneValues.length;
  return ratio(tasks);
}

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = { active: 'Active', paused: 'Paused', done: 'Achieved', canceled: 'Dropped' };
export const OPEN_GOAL_STATUSES = ['active', 'paused'] as const satisfies readonly GoalStatus[];

export function isGoalArchived(g: { archived: boolean; status: GoalStatus }): boolean {
  return g.archived || g.status === 'done' || g.status === 'canceled';
}

/** Done milestones last; otherwise by date (undated after dated), then manual order. */
export function compareMilestones(
  a: { doneAt: number | null; dueDate: string | null; sortOrder: number },
  b: { doneAt: number | null; dueDate: string | null; sortOrder: number },
): number {
  if ((a.doneAt !== null) !== (b.doneAt !== null)) return a.doneAt !== null ? 1 : -1;
  const ad = a.dueDate ?? '9999';
  const bd = b.dueDate ?? '9999';
  return ad.localeCompare(bd) || a.sortOrder - b.sortOrder;
}
