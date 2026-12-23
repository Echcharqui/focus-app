import { requireOptionalNativeModule } from 'expo'
import { Platform } from 'react-native'
import type { ActiveSession } from '../model/sessions'

export type GuardApp = { id: string; label: string }

export type GuardAccess = { usage: boolean; overlay: boolean; batteryUnrestricted: boolean }
export type GuardSetting = 'usage' | 'overlay' | 'battery'

type FocusGuardModule = {
  isEnabled(): Promise<boolean>
  getAccess(): Promise<GuardAccess>
  openSettings(access: GuardSetting): Promise<void>
  listApps(): Promise<GuardApp[]>
  getAppIcon?(packageName: string): Promise<string | null>
  setBlockedSession(startedAt: number | null, deadline: number | null, blockedPackages: string[]): Promise<void>
}

const nativeGuard = Platform.OS === 'android'
  ? requireOptionalNativeModule<FocusGuardModule>('FocusGuard')
  : null

// An older development APK interprets the list with the opposite meaning.
export const focusGuard = typeof nativeGuard?.setBlockedSession === 'function' ? nativeGuard : null

export async function syncDeepFocus(active: ActiveSession | null): Promise<void> {
  if (!focusGuard) return
  const blockedApps = active?.deepFocusBlockedApps
  if (active && blockedApps?.length) {
    await focusGuard.setBlockedSession(active.startedAt, active.deadline, blockedApps)
  } else {
    await focusGuard.setBlockedSession(null, null, [])
  }
}

export function reportGuardError(error: unknown) {
  console.warn('Could not update Deep Focus.', error)
}
