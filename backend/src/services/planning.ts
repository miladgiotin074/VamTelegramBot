import { evaluatePlanning, type PlanningInput, type PlanningResult } from '@vam/shared';

export function createPlanningService() {
  return {
    evaluate(input: PlanningInput): PlanningResult {
      return evaluatePlanning(input);
    },
  };
}
