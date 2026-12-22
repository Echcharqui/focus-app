import { memo, useCallback, useMemo } from 'react'
import { SectionList, StyleSheet, Text, View } from 'react-native'
import type { SectionListRenderItem } from 'react-native'
import { Action } from '@/components/Action'
import { focusTheme as theme } from '@/components/focusTheme'
import type { Session } from '@/features/focus/model/sessions'
import { getTagColor } from '@/features/focus/model/tagColors'
import type { TagColorSetting } from '@/features/focus/model/tagColors'

type HistoryScreenProps = {
  history: readonly Session[]
  error: string
  tags: readonly string[]
  tagColors: readonly TagColorSetting[]
  onStartFocus: () => void
}

type SessionDay = {
  key: string
  date: Date
  data: Session[]
}

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const fullDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
const timeOfDay = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })

function localDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function groupByDay(history: readonly Session[]) {
  const days = new Map<number, SessionDay>()
  const newestFirst = [...history].sort((a, b) => b.endedAt - a.endedAt || b.startedAt - a.startedAt)
  for (const session of newestFirst) {
    const date = localDay(new Date(session.endedAt))
    const key = date.getTime()
    const existing = days.get(key)
    if (existing) existing.data.push(session)
    else days.set(key, { key: String(key), date, data: [session] })
  }
  return Array.from(days.values())
}

function sessionKey({ startedAt, endedAt }: Session) {
  return `${startedAt}-${endedAt}`
}

function focusedDuration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  if (hours > 0) return minutes % 60 > 0 ? `${hours} hr ${minutes % 60} min` : `${hours} hr`
  if (minutes > 0 || seconds === 0) return `${minutes} min`
  return `${seconds} sec`
}

function EmptyTimeline({ onStartFocus }: { onStartFocus: () => void }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon} accessible={false} importantForAccessibility="no-hide-descendants">
        <View style={styles.iconLine} />
        {[18, 15, 12].map((width) => (
          <View key={width} style={styles.iconRow}>
            <View style={styles.iconDot} />
            <View style={[styles.iconDash, { width }]} />
          </View>
        ))}
      </View>
      <Text accessibilityRole="header" style={styles.emptyTitle}>No sessions yet</Text>
      <Text style={styles.muted}>Your focus sessions and notes will appear here after your first session.</Text>
      <Action title="Start focus" onPress={onStartFocus} appearance="focus" />
    </View>
  )
}

const TimelineEntry = memo(function TimelineEntry({ session, tagColor, hasPrevious, hasNext }: {
  session: Session
  tagColor: string
  hasPrevious: boolean
  hasNext: boolean
}) {
  const completed = session.outcome === 'completed'
  const note = session.note?.trim()

  return (
    <View style={[styles.entry, hasNext && styles.entryGap]}>
      {hasPrevious && <View style={[styles.line, styles.lineBefore]} />}
      {hasNext && <View style={[styles.line, styles.lineAfter]} />}
      <View style={[styles.marker, !completed && styles.earlyMarker]} />
      <View style={styles.card}>
        <View style={styles.entryHeader}>
          <View style={styles.tag}>
            <View style={[styles.tagColor, { backgroundColor: tagColor }]} />
            <Text style={styles.entryTitle}>{session.tag?.trim() || 'No tag'}</Text>
          </View>
          <Text style={styles.duration}>{focusedDuration(session.endedAt - session.startedAt)}</Text>
        </View>
        <Text style={styles.muted}>
          {timeOfDay.format(session.endedAt)} · {completed ? 'Completed' : 'Ended early'}
        </Text>
        {!!note && <Text style={styles.note}>{note}</Text>}
      </View>
    </View>
  )
})

export function HistoryScreen({ history, error, tags, tagColors, onStartFocus }: HistoryScreenProps) {
  const sections = useMemo(() => groupByDay(history), [history])
  const date = localDay(new Date())
  const today = date.getTime()
  const year = date.getFullYear()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayTime = yesterday.getTime()
  const { count, total } = useMemo(() => {
    const todaySessions = sections.find(({ date }) => date.getTime() === today)?.data ?? []
    return todaySessions.reduce((summary, session) => {
      if (session.outcome === 'completed') {
        summary.count++
        summary.total += session.endedAt - session.startedAt
      }
      return summary
    }, { count: 0, total: 0 })
  }, [sections, today])

  const renderItem = useCallback<SectionListRenderItem<Session, SessionDay>>(({ item, index, section }) => (
    <TimelineEntry
      session={item}
      tagColor={getTagColor(item.tag, tags, tagColors)}
      hasPrevious={index > 0}
      hasNext={index < section.data.length - 1}
    />
  ), [tags, tagColors])
  const renderSectionHeader = useCallback(({ section: { date } }: { section: SessionDay }) => {
    const time = date.getTime()
    const relative = time === today ? 'Today' : time === yesterdayTime ? 'Yesterday' : undefined
    const dateLabel = date.getFullYear() === year ? shortDate.format(date) : fullDate.format(date)
    return (
      <View style={styles.dayHeader}>
        <Text accessibilityRole="header" style={styles.dayTitle}>{relative ?? dateLabel}</Text>
        {relative && <Text style={styles.muted}>{dateLabel}</Text>}
      </View>
    )
  }, [today, yesterdayTime, year])

  return (
    <SectionList<Session, SessionDay>
      sections={sections}
      keyExtractor={sessionKey}
      renderItem={renderItem}
      renderSectionHeader={renderSectionHeader}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.content}
      ListHeaderComponent={(
        <>
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          {sections.length > 0 && (
            <View style={styles.summary}>
              <Text accessibilityRole="header" style={styles.summaryTitle}>Today’s focus</Text>
              <Text style={styles.summaryTotal}>{focusedDuration(total)}</Text>
              <Text style={styles.summaryDetail}>{count} {count === 1 ? 'session' : 'sessions'} completed</Text>
            </View>
          )}
        </>
      )}
      ListEmptyComponent={<EmptyTimeline onStartFocus={onStartFocus} />}
    />
  )
}

const styles = StyleSheet.create({
  content: { padding: theme.space.page, paddingTop: theme.space.large },
  error: { color: theme.color.error, marginBottom: theme.space.medium },
  summary: {
    padding: theme.space.large, gap: 4, borderRadius: theme.radius.card, backgroundColor: theme.color.primary,
  },
  summaryTitle: { color: theme.color.light, fontSize: 15, fontWeight: '700' },
  summaryTotal: { color: theme.color.surface, fontFamily: theme.displayFont, fontSize: 36 },
  summaryDetail: { color: theme.color.selected, fontSize: 14 },
  dayHeader: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: theme.space.small,
    paddingTop: theme.space.page, paddingBottom: theme.space.medium,
  },
  dayTitle: { color: theme.color.text, fontFamily: theme.displayFont, fontSize: 24 },
  line: { position: 'absolute', left: 7, width: 1, backgroundColor: theme.color.border },
  lineBefore: { top: 0, height: 26 },
  lineAfter: { top: 26, bottom: 0 },
  entry: { paddingLeft: 26 },
  entryGap: { paddingBottom: theme.space.medium },
  marker: {
    position: 'absolute', top: 22, left: 3, height: 9, width: 9, borderRadius: 5, backgroundColor: theme.color.primary,
  },
  earlyMarker: { backgroundColor: theme.color.ground },
  card: {
    gap: 6, borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.control,
    padding: theme.space.large, backgroundColor: theme.color.surface,
  },
  entryHeader: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: theme.space.small,
  },
  tag: { flexDirection: 'row', flexGrow: 1, flexShrink: 1, gap: theme.space.small },
  tagColor: { width: 6, height: 16, marginTop: 3, borderRadius: 3 },
  entryTitle: { flexShrink: 1, color: theme.color.text, fontSize: 16, fontWeight: '700' },
  duration: { flexShrink: 1, color: theme.color.primary, fontSize: 16, fontWeight: '700' },
  muted: { color: theme.color.muted, fontSize: 14 },
  note: {
    color: theme.color.text, fontSize: 15, borderTopWidth: 1, borderColor: theme.color.border,
    marginTop: 4, paddingTop: theme.space.small,
  },
  empty: {
    padding: theme.space.page, gap: theme.space.large, borderWidth: 1, borderColor: theme.color.border,
    borderRadius: theme.radius.card, backgroundColor: theme.color.surface,
  },
  emptyTitle: { color: theme.color.text, fontFamily: theme.displayFont, fontSize: 30 },
  emptyIcon: {
    width: 66, height: 66, borderRadius: 33, justifyContent: 'center', alignItems: 'flex-start', alignSelf: 'center',
    gap: 5, paddingLeft: 15, backgroundColor: theme.color.selected,
  },
  iconLine: { position: 'absolute', left: 18, top: 19, bottom: 19, width: 2, backgroundColor: theme.color.primary },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  iconDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.color.primary },
  iconDash: { height: 3, borderRadius: 2, backgroundColor: theme.color.primary },
})
