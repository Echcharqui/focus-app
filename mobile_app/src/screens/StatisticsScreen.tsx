import { useCallback, useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ListRenderItemInfo } from 'react-native'
import { focusTheme as theme } from '@/components/focusTheme'
import { getFocusBucketIndex, getFocusStatistics, getPeriodRange } from '@/features/focus/model/focusStatistics'
import type { StatisticsPeriod } from '@/features/focus/model/focusStatistics'
import type { Session } from '@/features/focus/model/sessions'
import { getTagColor } from '@/features/focus/model/tagColors'
import type { TagColorSetting } from '@/features/focus/model/tagColors'

const periods = ['day', 'week', 'month', 'year'] as const
const chartTitles = { day: 'Focus by time of day', week: 'Focus by day', month: 'Focus by date range', year: 'Focus by month' }
const dayLabels = ['12a–6a', '6a–12p', '12p–6p', '6p–12a']
const dayDescriptions = ['Midnight to 6 AM', '6 AM to noon', 'Noon to 6 PM', '6 PM to midnight']
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' })
const month = new Intl.DateTimeFormat(undefined, { month: 'short' })
const monthDay = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const fullDay = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
const fullMonth = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })
const chartHeight = 108

type TagGroup = ReturnType<typeof getFocusStatistics>['groups'][number]

function formatPeriod(period: StatisticsPeriod, start: Date, end: Date): string {
  if (period === 'day') return fullDay.format(start)
  if (period === 'month') return fullMonth.format(start)
  if (period === 'year') return String(start.getFullYear())

  const lastDay = new Date(end.getTime() - 1)
  const sameYear = start.getFullYear() === lastDay.getFullYear()
  return `${(sameYear ? monthDay : fullDay).format(start)} – ${fullDay.format(lastDay)}`
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds} sec`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  return minutes % 60 ? `${hours} hr ${minutes % 60} min` : `${hours} hr`
}

function formatShare(share: number): string {
  if (share < 0.01) return '<1%'
  if (share > 0.99 && share < 1) return '>99%'
  return `${Math.round(share * 100)}%`
}

function bucketLabel(period: StatisticsPeriod, index: number, start: Date, lastDay: number): string {
  const year = start.getFullYear()
  switch (period) {
    case 'day': return dayLabels[index]
    case 'week': return weekday.format(new Date(year, start.getMonth(), start.getDate() + index))
    case 'month': return `${index * 7 + 1}–${Math.min(index * 7 + 7, lastDay)}`
    case 'year': return month.format(new Date(year, index, 1))
  }
}

function chartStep(max: number) {
  const step = max / 2
  for (const unit of [15_000, 30_000, 60_000, 5 * 60_000, 15 * 60_000, 30 * 60_000, 60 * 60_000]) {
    if (unit >= step) return unit
  }
  return Math.ceil(step / 3_600_000) * 3_600_000
}

function FocusChart({ buckets, period, start, end, current }: {
  buckets: readonly number[]
  period: StatisticsPeriod
  start: Date
  end: Date
  current: number | undefined
}) {
  const step = chartStep(Math.max(...buckets))
  const lastDay = new Date(end.getTime() - 1).getDate()

  return (
    <View style={styles.chart}>
      <View style={styles.chartScale} importantForAccessibility="no-hide-descendants">
        <Text style={styles.axis}>{formatDuration(step * 2)}</Text>
        <Text style={styles.axis}>{formatDuration(step)}</Text>
        <Text style={styles.axis}>0</Text>
      </View>
      <View style={styles.plot}>
        <View pointerEvents="none" style={styles.guides}>
          <View style={styles.guide} />
          <View style={styles.guide} />
          <View style={styles.guide} />
        </View>
        {buckets.map((duration, index) => {
          const label = bucketLabel(period, index, start, lastDay)
          const showLabel = period !== 'year' || index % 3 === 0 || index === 11
          return (
            <View
              key={index}
              accessible
              accessibilityLabel={`${period === 'day' ? dayDescriptions[index] : label}, ${formatDuration(duration)}${index === current ? ', current' : ''}`}
              style={styles.column}
            >
              <View style={styles.columnTrack}>
                <View style={[
                  styles.columnBar,
                  { height: Math.max(duration > 0 ? 2 : 0, chartHeight * duration / (step * 2)) },
                  index === current && styles.currentBar,
                ]} />
              </View>
              <Text style={[styles.axis, styles.columnLabel, index === current && styles.currentLabel]}>
                {showLabel ? label : ''}
              </Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}

function tagKey({ tag }: TagGroup) {
  return tag === undefined ? 'untagged' : `tag:${tag}`
}

export function StatisticsScreen({ history, error, tags, tagColors }: {
  history: readonly Session[]
  error: string
  tags: readonly string[]
  tagColors: readonly TagColorSetting[]
}) {
  const [period, setPeriod] = useState<StatisticsPeriod>('day')
  const [offset, setOffset] = useState(0)
  const date = new Date()
  const { start, end } = getPeriodRange(date, period, offset)
  const rangeStart = +start
  const rangeEnd = +end
  const { totalMs, groups, count, buckets } = useMemo(
    () => getFocusStatistics(history, { start: new Date(rangeStart), end: new Date(rangeEnd) }, period),
    [history, rangeStart, rangeEnd, period],
  )
  const current = offset === 0 ? getFocusBucketIndex(date, period) : undefined
  const renderTag = useCallback(({ item }: ListRenderItemInfo<TagGroup>) => (
    <View style={styles.row}>
      <View style={[styles.dot, { backgroundColor: getTagColor(item.tag, tags, tagColors) }]} />
      <View style={styles.tag}>
        <Text style={styles.tagLabel}>{item.tag ?? 'No tag'}</Text>
        <Text style={styles.muted}>{formatDuration(item.durationMs)}</Text>
      </View>
      <Text style={styles.percent}>{formatShare(item.share)}</Text>
    </View>
  ), [tags, tagColors])

  return (
    <FlatList
      contentContainerStyle={styles.page}
      data={groups}
      renderItem={renderTag}
      keyExtractor={tagKey}
      ListHeaderComponent={(
        <View style={styles.header}>
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          <View accessibilityRole="tablist" style={styles.periods}>
            {periods.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="tab"
                accessibilityState={{ selected: period === option }}
                onPress={() => {
                  if (period === option) return
                  setPeriod(option)
                  setOffset(0)
                }}
                style={[styles.period, period === option && styles.periodSelected]}
              >
                <Text style={styles.periodLabel}>{option}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.range}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Previous ${period}`}
              onPress={() => setOffset((value) => value - 1)}
              style={styles.arrow}
            >
              <Text style={styles.arrowLabel}>‹</Text>
            </Pressable>
            <Text accessibilityLiveRegion="polite" style={styles.rangeLabel}>{formatPeriod(period, start, end)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Next ${period}`}
              accessibilityState={{ disabled: offset === 0 }}
              disabled={offset === 0}
              onPress={() => setOffset((value) => Math.min(0, value + 1))}
              style={[styles.arrow, offset === 0 && styles.disabled]}
            >
              <Text style={styles.arrowLabel}>›</Text>
            </Pressable>
          </View>
          {totalMs > 0 && (
            <>
              <View style={styles.card}>
                <Text accessibilityRole="header" style={styles.title}>Completed focus</Text>
                <Text style={styles.total}>{formatDuration(totalMs)}</Text>
                <View style={styles.chartHeading}>
                  <Text accessibilityRole="header" style={styles.subtitle}>{chartTitles[period]}</Text>
                  <Text style={styles.muted}>{count} {count === 1 ? 'session' : 'sessions'}</Text>
                </View>
                <FocusChart buckets={buckets} period={period} start={start} end={end} current={current} />
              </View>
              <View style={styles.tagHeading}>
                <Text accessibilityRole="header" style={styles.title}>Focus by tag</Text>
              </View>
            </>
          )}
        </View>
      )}
      ListEmptyComponent={(
        <View style={[styles.card, styles.emptyCard]}>
          <Text accessibilityRole="header" style={styles.emptyTitle}>No completed sessions</Text>
          <Text style={styles.muted}>No completed focus time for this {period}.</Text>
        </View>
      )}
      ListFooterComponent={groups.length > 0 ? <View style={styles.tagFooter} /> : undefined}
    />
  )
}

const styles = StyleSheet.create({
  page: { padding: theme.space.page, paddingTop: theme.space.large },
  header: { gap: theme.space.medium },
  error: { color: theme.color.error },
  periods: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 4, borderRadius: theme.radius.control,
    borderWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.surface,
  },
  period: {
    flexGrow: 1, flexShrink: 1, alignItems: 'center', justifyContent: 'center',
    minHeight: theme.target, minWidth: theme.target, paddingHorizontal: 4, borderRadius: theme.radius.control - 4,
  },
  periodSelected: { backgroundColor: theme.color.selected },
  periodLabel: { color: theme.color.primary, fontSize: 15, fontWeight: '600', textTransform: 'capitalize' },
  range: { flexDirection: 'row', alignItems: 'center', gap: theme.space.small },
  rangeLabel: { flex: 1, textAlign: 'center', color: theme.color.text, fontSize: 15, fontWeight: '700' },
  arrow: {
    width: theme.target, minHeight: theme.target, alignItems: 'center', justifyContent: 'center',
    borderRadius: theme.radius.control, backgroundColor: theme.color.surface, borderColor: theme.color.border, borderWidth: 1,
  },
  arrowLabel: { color: theme.color.primary, fontSize: 27 },
  disabled: { opacity: 0.45 },
  card: {
    gap: theme.space.small, padding: theme.space.large, borderRadius: theme.radius.card,
    backgroundColor: theme.color.surface, borderWidth: 1, borderColor: theme.color.border,
  },
  title: { color: theme.color.primary, fontSize: 19, fontWeight: '700' },
  total: { color: theme.color.primary, fontFamily: theme.displayFont, fontSize: 36 },
  subtitle: { color: theme.color.text, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  chartHeading: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: theme.space.small,
    borderTopWidth: 1, borderColor: theme.color.border, paddingTop: theme.space.medium,
  },
  chart: { flexDirection: 'row', gap: theme.space.small, marginTop: theme.space.small },
  chartScale: { height: chartHeight, justifyContent: 'space-between', flexShrink: 1, maxWidth: 54 },
  axis: { color: theme.color.muted, fontSize: 11 },
  plot: { flex: 1, flexDirection: 'row' },
  guides: { position: 'absolute', left: 0, right: 0, height: chartHeight, justifyContent: 'space-between' },
  guide: { height: 1, backgroundColor: theme.color.border },
  column: { flex: 1, minWidth: 0, alignItems: 'center' },
  columnTrack: { width: '100%', height: chartHeight, alignItems: 'center', justifyContent: 'flex-end' },
  columnBar: {
    width: '62%', maxWidth: 28, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: theme.color.success,
  },
  currentBar: { backgroundColor: theme.color.primary },
  columnLabel: { textAlign: 'center', marginTop: 4 },
  currentLabel: { color: theme.color.primary, fontWeight: '700' },
  emptyCard: { marginTop: theme.space.medium },
  emptyTitle: { color: theme.color.text, fontFamily: theme.displayFont, fontSize: 27 },
  muted: { color: theme.color.muted, fontSize: 14 },
  tagHeading: {
    padding: theme.space.large, backgroundColor: theme.color.surface, borderColor: theme.color.border,
    borderWidth: 1, borderBottomWidth: 0, borderTopLeftRadius: theme.radius.card, borderTopRightRadius: theme.radius.card,
  },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: theme.space.small, paddingHorizontal: theme.space.large,
    paddingVertical: theme.space.medium, backgroundColor: theme.color.surface, borderColor: theme.color.border,
    borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  tag: { flex: 1, gap: 3 },
  tagLabel: { color: theme.color.text, fontSize: 16, fontWeight: '600' },
  percent: { color: theme.color.primary, fontSize: 15, fontVariant: ['tabular-nums'] },
  tagFooter: {
    height: theme.space.small, backgroundColor: theme.color.surface, borderColor: theme.color.border, borderWidth: 1,
    borderTopWidth: 0, borderBottomLeftRadius: theme.radius.card, borderBottomRightRadius: theme.radius.card,
  },
})
