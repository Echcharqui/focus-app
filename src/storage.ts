import AsyncStorage from '@react-native-async-storage/async-storage'
import { emptyState } from './sessions'
import type { SessionState } from './sessions'

const storageKey = 'focus-app.sessions.v1'

export async function readSessions(): Promise<SessionState> {
  const value = await AsyncStorage.getItem(storageKey)
  return value === null ? emptyState : JSON.parse(value) as SessionState
}

export function saveSessions(state: SessionState): Promise<void> {
  return AsyncStorage.setItem(storageKey, JSON.stringify(state))
}
