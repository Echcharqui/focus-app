import { useState } from 'react'
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ImageSourcePropType } from 'react-native'
import { formatTime } from './sessions'
import type { Session } from './sessions'

type GardenProps = {
  history: Session[]
  plant: ImageSourcePropType
}

export function Garden({ history, plant }: GardenProps) {
  const [selected, setSelected] = useState<Session | null>(null)
  const completed = history.filter((session) => session.outcome === 'completed')

  return (
    <View style={styles.garden}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>Garden</Text>
        <Text style={styles.count}>
          {completed.length === 1 ? '1 plant' : `${completed.length} plants`}
        </Text>
      </View>

      {completed.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.muted}>Complete a focus session to grow your first plant.</Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {completed.map((session, index) => {
            const duration = formatTime(session.endedAt - session.startedAt)
            return (
              <View key={`${session.startedAt}-${index}`} style={styles.cell}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Plant grown on ${new Date(session.endedAt).toLocaleString()}, ${duration} focused`}
                  accessibilityHint="Opens session details"
                  onPress={() => setSelected(session)}
                  style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
                >
                  <View style={styles.plantFrame}>
                    <Image source={plant} style={styles.plant} resizeMode="contain" accessible={false} />
                  </View>
                  <Text style={styles.duration}>{duration}</Text>
                </Pressable>
              </View>
            )
          })}
        </View>
      )}

      {selected && (
        <Modal
          animationType="fade"
          transparent
          visible
          onRequestClose={() => setSelected(null)}
        >
          <View style={styles.backdrop}>
            <View style={styles.detail} accessibilityViewIsModal>
              <Image source={plant} style={styles.detailPlant} resizeMode="contain" accessible={false} />
              <Text accessibilityRole="header" style={styles.detailTitle}>Session complete</Text>
              <Text style={styles.muted}>
                {formatTime(selected.endedAt - selected.startedAt)} focused
              </Text>
              <Text style={styles.muted}>{new Date(selected.endedAt).toLocaleString()}</Text>
              <Pressable
                accessibilityRole="button"
                style={({ pressed }) => [styles.close, pressed && styles.pressed]}
                onPress={() => setSelected(null)}
              >
                <Text style={styles.closeText}>Done</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  garden: { gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  title: { color: '#F4F8F4', fontSize: 26, fontWeight: '700' },
  count: { color: '#91EDA7', fontSize: 15, fontWeight: '600' },
  muted: { color: '#BBC9BF', fontSize: 15 },
  empty: { borderRadius: 18, padding: 20, backgroundColor: '#151F19' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  cell: { width: '33.33%', padding: 4 },
  tile: {
    alignItems: 'center', gap: 8, padding: 8, borderRadius: 14,
    backgroundColor: '#151F19', borderWidth: 1, borderColor: '#2D4233',
  },
  pressed: { opacity: 0.75 },
  plantFrame: { width: '100%', aspectRatio: 1, maxWidth: 132 },
  plant: { width: '100%', height: '100%' },
  duration: { color: '#E2EDE4', fontSize: 14, fontVariant: ['tabular-nums'] },
  backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000A' },
  detail: {
    width: '100%', maxWidth: 380, alignSelf: 'center', alignItems: 'center', gap: 8,
    padding: 20, borderRadius: 24, backgroundColor: '#151F19',
    borderWidth: 1, borderColor: '#2D4233',
  },
  detailPlant: { width: '70%', height: 170 },
  detailTitle: { color: '#F4F8F4', fontSize: 22, fontWeight: '700' },
  close: {
    alignSelf: 'stretch', alignItems: 'center', marginTop: 12,
    padding: 14, borderRadius: 12, backgroundColor: '#91EDA7',
  },
  closeText: { color: '#0B100D', fontSize: 16, fontWeight: '700' },
})
