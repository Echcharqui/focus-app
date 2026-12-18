import * as Notifications from 'expo-notifications'
import { AndroidImportance } from 'expo-notifications'
import { Platform } from 'react-native'
import type { ActiveSession, SessionState } from '../model/sessions'

const reminderType = 'focus-session-end'
const channelId = 'focus-session-reminders'

export function reminderId(session: ActiveSession): string {
  return `focus-end-${session.startedAt}-${session.deadline}`
}

Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const isReminder = notification.request.content.data?.type === reminderType
    return {
      shouldShowBanner: isReminder,
      shouldShowList: isReminder,
      shouldPlaySound: isReminder,
      shouldSetBadge: false,
    }
  },
})

async function schedule(session: ActiveSession, ask: boolean): Promise<void> {
  if (session.deadline <= Date.now()) return

  const reminderChannel = await prepareAndroidChannel()
  let permission = await Notifications.getPermissionsAsync()
  if (!permission.granted && ask && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync()
  }
  if (!permission.granted || session.deadline <= Date.now()) return

  await Notifications.scheduleNotificationAsync({
    identifier: reminderId(session),
    content: {
      title: 'Focus session complete',
      body: 'Your plant has bloomed.',
      sound: 'default',
      data: { type: reminderType },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: session.deadline,
      ...(reminderChannel ? { channelId: reminderChannel } : {}),
    },
  })
}

async function prepareAndroidChannel(): Promise<string | undefined> {
  if (Platform.OS !== 'android') return undefined

  try {
    const channel = await Notifications.setNotificationChannelAsync(channelId, {
      name: 'Focus session reminders',
      importance: AndroidImportance.HIGH,
    })
    return channel?.id
  } catch {
    // Expo Go SDK 58 can reject custom channel setup. Expo provides a default channel.
    return undefined
  }
}

export function scheduleReminder(session: ActiveSession): Promise<void> {
  return schedule(session, true)
}

export function cancelReminder(session: ActiveSession): Promise<void> {
  return Notifications.cancelScheduledNotificationAsync(reminderId(session))
}

export async function restoreReminders(state: SessionState): Promise<void> {
  const pending = (await Notifications.getAllScheduledNotificationsAsync())
    .filter((request) => request.content.data?.type === reminderType)
  const cancelled = new Set(
    state.history.filter((session) => session.endedAt < session.deadline).map(reminderId),
  )
  await Promise.all(pending.filter((request) => cancelled.has(request.identifier)).map(
    (request) => Notifications.cancelScheduledNotificationAsync(request.identifier),
  ))
  const active = state.active
  if (active && !pending.some((request) => request.identifier === reminderId(active))) {
    await schedule(active, false)
  }
}

export function subscribeToReminderTaps(onTap: (id: string) => void): () => void {
  function handleTap(response: Notifications.NotificationResponse) {
    const request = response.notification.request
    if (request.content.data?.type !== reminderType) return
    onTap(request.identifier)
    Notifications.clearLastNotificationResponse()
  }

  const subscription = Notifications.addNotificationResponseReceivedListener(handleTap)
  const lastResponse = Notifications.getLastNotificationResponse()
  if (lastResponse) handleTap(lastResponse)
  return () => subscription.remove()
}
