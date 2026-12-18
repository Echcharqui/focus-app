import AsyncStorage from '@react-native-async-storage/async-storage'
import { emptyState } from '../model/sessions'
import type { ActiveSession, SessionState } from '../model/sessions'

const storageKey = 'focus-app.sessions.v1'

export async function readSessions(): Promise<SessionState> {
  const value = await AsyncStorage.getItem(storageKey)
  if (value === null) return emptyState

  const state = JSON.parse(value) as SessionState & {
    active: (ActiveSession & { deepFocusAllowlist?: string[] }) | null
  }
  const { deepFocus, active } = state

  // An older allow list cannot express which apps the user wants to block.
  if (deepFocus && !Array.isArray(deepFocus.blockedApps)) {
    state.deepFocus = { enabled: deepFocus.enabled, blockedApps: [] }
  }
  if (active && 'deepFocusAllowlist' in active) {
    const { deepFocusAllowlist: _oldAllowlist, ...current } = active
    state.active = current
  }

  return state
}

export function saveSessions(state: SessionState): Promise<void> {
  return AsyncStorage.setItem(storageKey, JSON.stringify(state))
}
