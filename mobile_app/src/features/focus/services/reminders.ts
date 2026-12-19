import type { ActiveSession, SessionState } from '../model/sessions'

export function reminderId(session: ActiveSession): string {
  return `focus-end-${session.startedAt}-${session.deadline}`
}

// Metro loads reminders.native.ts on Android and iOS.
export async function scheduleReminder(_session: ActiveSession): Promise<void> {}

export async function cancelReminder(_session: ActiveSession): Promise<void> {}

export async function restoreReminders(_state: SessionState): Promise<void> {}

export function subscribeToReminderTaps(_onTap: (id: string) => void): () => void {
  return () => {}
}
