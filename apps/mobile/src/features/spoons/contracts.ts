import type { LocalDate } from '@/features/health/contracts';

export const SPOON_TASK_KINDS = ['spend', 'recharge'] as const;
export const SPOON_PRIORITIES = ['low', 'medium', 'high'] as const;

export type SpoonTaskKind = (typeof SPOON_TASK_KINDS)[number];
export type SpoonPriority = (typeof SPOON_PRIORITIES)[number];
export type SpoonSubtask = { id: string; name: string; done: boolean };

export type SpoonTaskDraft = {
  date?: LocalDate;
  name: string;
  kind: SpoonTaskKind;
  amount: number;
  time?: string;
  priority?: SpoonPriority;
  notes?: string;
  subtasks?: readonly SpoonSubtask[];
};

export type SpoonEffect = {
  taskId: string;
  kind: 'complete' | 'undo';
  requestedAmount: number;
  appliedChange: number;
  at: string;
};

export type SpoonTask = Omit<SpoonTaskDraft, 'date'> & {
  id: string;
  date: LocalDate;
  completion: SpoonEffect | null;
};

export type SpoonDay = {
  date: LocalDate;
  startingEnergy: number | null;
  balance: number | null;
  revision: number;
  tasks: readonly SpoonTask[];
  effects: readonly SpoonEffect[];
};

export type SpoonMutation = {
  date: LocalDate;
  operationId: string;
  expectedRevision: number;
};

export type SpoonTaskMutation = SpoonMutation & { taskId: string };
export type SpoonUpdate = SpoonTaskMutation & {
  draft: SpoonTaskDraft;
  /** Required when the draft moves the task to a different day. */
  expectedDestinationRevision?: number;
};
export type SpoonMove = SpoonTaskMutation & {
  destinationDate: LocalDate;
  expectedDestinationRevision: number;
};

export type SpoonStoreErrorCode = 'validation' | 'conflict' | 'missing-task' | 'unanswered-energy' | 'unavailable';

export class SpoonStoreError extends Error {
  readonly code: SpoonStoreErrorCode;

  constructor(code: SpoonStoreErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'SpoonStoreError';
  }
}

/** One instance per account. Mutations return the affected days, source first. */
export interface SpoonStore {
  getDay(date: LocalDate): Promise<SpoonDay>;
  setStartingEnergy(input: SpoonMutation & { amount: number }): Promise<SpoonDay[]>;
  createTask(input: SpoonMutation & { draft: SpoonTaskDraft }): Promise<SpoonDay[]>;
  updateTask(input: SpoonUpdate): Promise<SpoonDay[]>;
  deleteTask(input: SpoonTaskMutation): Promise<SpoonDay[]>;
  completeTask(input: SpoonTaskMutation): Promise<SpoonDay[]>;
  undoCompletion(input: SpoonTaskMutation): Promise<SpoonDay[]>;
  listUnfinishedPreviousTasks(today: LocalDate): Promise<SpoonTask[]>;
  moveTaskToToday(input: SpoonMove): Promise<SpoonDay[]>;
}
