import { MAX_SPOONS } from '@/features/spoons/balance';
import type { SpoonTask } from '@/features/spoons/contracts';

// S4-06: Spoons never go past 5. So at 4/5 a +3 nap only
// gives 1 back, and we tell the user that. At 5/5 the task still completes,
// it just adds nothing. Returns null when the recharge fit in full.
//
// This reads requestedAmount/appliedChange off the saved completion instead of
// the live balance, so the message doesn't go wrong once they spend spoons later.
// The capping math itself is S4-01's (balance.ts), not redone here.
export function getRechargeNotice(task: SpoonTask): string | null {
  const effect = task.completion;
  if (task.kind !== 'recharge' || !effect || effect.requestedAmount === 0) return null;
  const { requestedAmount: requested, appliedChange: restored } = effect;
  if (restored >= requested) return null;
  if (restored <= 0) {
    return 'Your spoons were already full, so no spoons were restored.';
  }
  return `Only ${restored} ${restored === 1 ? 'spoon was' : 'spoons were'} restored because you reached your daily maximum of ${MAX_SPOONS}.`;
}
