export interface ActionState {
  status: "idle" | "error" | "success";
  message?: string;
  errors?: Record<string, string[] | undefined>;
  resetUrl?: string;
}

export const initialActionState: ActionState = { status: "idle" };

export function fieldError(state: ActionState, field: string): string | undefined {
  return state.errors?.[field]?.[0];
}
