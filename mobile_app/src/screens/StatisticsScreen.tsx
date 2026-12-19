import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { getPeriodRange, getTagDistribution } from '@/features/focus/model/focusStatistics'
import type { StatisticsPeriod } from '@/features/focus/model/focusStatistics'
import type { Session } from '@/features/focus/model/sessions'
import { getTagColor } from '@/features/focus/model/tagColors'
import type { TagColorSetting } from '@/features/focus/model/tagColors'

const periods = ['day', 'week', 'month', 'year'] as const

function formatPeriod(period: StatisticsPeriod, start: Date, end: Date): string {
  const day = { month: 'short', day: 'numeric', year: 'numeric' } as const
  if (period === 'day') return start.toLocaleDateString(undefined, day)
  if (period === 'week') {
    const lastDay = new Date(end.getTime() - 1)
    return `${start.toLocaleDateString(undefined, day)} – ${lastDay.toLocaleDateString(undefined, day)}`
  }
  if (period === 'month') {
    return start.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  }
  return String(start.getFullYear())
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

export function StatisticsScreen({ history, tags, tagColors }: {
  history: readonly Session[]
  tags: readonly string[]
  tagColors: readonly TagColorSetting[]
}) {
  const [period, setPeriod] = useState<StatisticsPeriod>('day')
  const [offset, setOffset] = useState(0)
  const range = getPeriodRange(new Date(), period, offset)
  const { totalMs, groups } = getTagDistribution(history, range)
  const items = groups.map((group) => ({
    ...group,
    color: getTagColor(group.tag, tags, tagColors),
    key: group.tag === undefined ? 'untagged' : `tag:${group.tag}`,
  }))

  return (
    <View style={styles.page}>
      <Text accessibilityRole="header" style={styles.heading}>Statistics</Text>
      <View style={styles.periods}>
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
        <Text accessibilityLiveRegion="polite" style={styles.rangeLabel}>{formatPeriod(period, range.start, range.end)}</Text>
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
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.title}>Tag distribution</Text>
        {items.length === 0 ? (
          <Text style={styles.muted}>No completed focus sessions in this period.</Text>
        ) : (
          <>
            <Text style={styles.muted}>{formatDuration(totalMs)} of completed focus</Text>
            <View style={styles.bar} accessible={false}>
              {items.map(({ key, color, share }) => (
                <View key={key} style={{ flex: share, backgroundColor: color }} />
              ))}
            </View>
            {items.map(({ key, tag, durationMs, share, color }) => (
              <View key={key} style={styles.row}>
                <View style={[styles.dot, { backgroundColor: color }]} />
                <View style={styles.tag}>
                  <Text style={styles.label}>{tag ?? 'No tag'}</Text>
                  <Text style={styles.muted}>{formatDuration(durationMs)}</Text>
                </View>
                <Text style={styles.percent}>{formatShare(share)}</Text>
              </View>
            ))}
          </>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { gap: 16 },
  heading: { color: '#F4F8F4', fontSize: 26, fontWeight: '700' },
  periods: { flexDirection: 'row', gap: 6 },
  period: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: 4, borderRadius: 10 },
  periodSelected: { backgroundColor: '#203528' },
  periodLabel: { color: '#F4F8F4', fontSize: 15, fontWeight: '600', textTransform: 'capitalize' },
  range: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rangeLabel: { flex: 1, textAlign: 'center', color: '#F4F8F4', fontSize: 15 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: '#151F19' },
  arrowLabel: { color: '#91EDA7', fontSize: 24 },
  disabled: { opacity: 0.35 },
  card: {
    gap: 12, padding: 18, borderRadius: 18, backgroundColor: '#151F19',
    borderWidth: 1, borderColor: '#2D4233',
  },
  title: { color: '#F4F8F4', fontSize: 20, fontWeight: '700' },
  muted: { color: '#BBC9BF', fontSize: 15 },
  bar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', marginVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  tag: { flex: 1, gap: 3 },
  label: { color: '#F4F8F4', fontSize: 16, fontWeight: '600' },
  percent: { color: '#F4F8F4', fontSize: 16, fontVariant: ['tabular-nums'] },
})
