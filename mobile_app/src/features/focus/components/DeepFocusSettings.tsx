import { useCallback, useEffect, useState } from 'react'
import { AppState, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { focusGuard } from '../services/deepFocus'
import type { GuardAccess, GuardApp, GuardSetting } from '../services/deepFocus'
import type { DeepFocusSettings as Settings } from '../model/sessions'

type Props = {
  visible: boolean
  settings: Settings
  busy: boolean
  onChange: (settings: Settings) => void
  onClose: () => void
}

export function DeepFocusSettings({ settings, busy, onChange, onClose, visible }: Props) {
  const [access, setAccess] = useState<GuardAccess | null>(null)
  const ready = access?.usage && access.overlay
  const [apps, setApps] = useState<GuardApp[]>([])
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const blocked = new Set(settings.blockedApps)
  const query = search.trim().toLowerCase()
  const visibleApps = apps.filter((app) => app.label.toLowerCase().includes(query))

  const refresh = useCallback(() => {
    const guard = focusGuard
    if (!guard) return

    void guard.getAccess().then(async (status) => {
      setAccess(status)
      setError('')
      if (status.usage && status.overlay) setApps(await guard.listApps())
    }).catch(() => {
      setAccess(null)
      setError('Could not check Deep Focus on this phone. Close this screen and try again.')
    })
  }, [])

  useEffect(() => {
    refresh()
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') refresh()
    })
    return () => subscription.remove()
  }, [refresh])

  async function openSettings(setting: GuardSetting) {
    try {
      await focusGuard?.openSettings(setting)
    } catch {
      setError('Could not open this permission screen. Try opening it from Android Settings.')
    }
  }

  function toggleBlocked(id: string) {
    const blockedApps = blocked.has(id)
      ? settings.blockedApps.filter((item) => item !== id)
      : [...settings.blockedApps, id]
    onChange({ ...settings, blockedApps })
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.row}>
            <Text accessibilityRole="header" style={styles.title}>Deep Focus</Text>
            <Pressable accessibilityRole="button" onPress={onClose} hitSlop={10}>
              <Text style={styles.link}>Done</Text>
            </Pressable>
          </View>
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          {access === null && !error && <Text style={styles.muted}>Checking access…</Text>}
          {access && !ready && (
            <>
              <Text style={styles.muted}>
                During a Deep Focus session, Focus App uses Android Usage Access to identify
                which app opens, then displays a return prompt over the apps you choose to block.
                App activity stays on this phone. Only your blocked app selections are saved.
              </Text>
              {!access.usage && (
                <Pressable accessibilityRole="button" onPress={() => void openSettings('usage')} style={styles.button}>
                  <Text style={styles.buttonText}>Agree and open Usage Access</Text>
                </Pressable>
              )}
              {!access.overlay && (
                <Pressable accessibilityRole="button" onPress={() => void openSettings('overlay')} style={styles.button}>
                  <Text style={styles.buttonText}>Agree and open overlay settings</Text>
                </Pressable>
              )}
            </>
          )}
          {ready && (
            <>
              <View style={styles.row}>
                <Text style={styles.label}>Use Deep Focus</Text>
                <Switch
                  accessibilityLabel="Use Deep Focus"
                  value={settings.enabled}
                  disabled={busy}
                  onValueChange={(enabled) => onChange({ ...settings, enabled })}
                  trackColor={{ true: '#42634C' }}
                  thumbColor={settings.enabled ? '#91EDA7' : '#BBC9BF'}
                />
              </View>
              {access && !access.batteryUnrestricted && (
                <Pressable accessibilityRole="button" onPress={() => void openSettings('battery')}>
                  <Text style={styles.link}>Android battery settings (optional)</Text>
                </Pressable>
              )}
              <Text style={styles.label}>Apps to block</Text>
              <Text style={styles.muted}>All apps are allowed until you block them.</Text>
              <TextInput
                accessibilityLabel="Search apps"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Search apps"
                placeholderTextColor="#BBC9BF"
                value={search}
                onChangeText={setSearch}
                style={styles.search}
              />
              <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
                {!!query && visibleApps.length === 0 && <Text style={styles.muted}>No matching apps.</Text>}
                {visibleApps.map((app) => {
                  const isBlocked = blocked.has(app.id)
                  return (
                    <Pressable
                      key={app.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isBlocked, disabled: busy }}
                      accessibilityLabel={`Block ${app.label}`}
                      disabled={busy}
                      onPress={() => toggleBlocked(app.id)}
                      style={styles.row}
                    >
                      <Text style={[styles.label, styles.appLabel]}>{app.label}</Text>
                      <Text style={styles.link}>{isBlocked ? 'Blocked' : 'Block'}</Text>
                    </Pressable>
                  )
                })}
              </ScrollView>
            </>
          )}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000A' },
  card: {
    width: '100%', maxWidth: 420, maxHeight: '85%', alignSelf: 'center', gap: 12,
    padding: 20, borderRadius: 24, backgroundColor: '#151F19', borderWidth: 1, borderColor: '#2D4233',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, gap: 12 },
  title: { color: '#F4F8F4', fontSize: 22, fontWeight: '700' },
  label: { color: '#F4F8F4', fontSize: 16, fontWeight: '600' },
  appLabel: { flex: 1 },
  muted: { color: '#BBC9BF', fontSize: 15 },
  link: { color: '#91EDA7', fontSize: 16 },
  error: { color: '#FFB3AE', fontSize: 15 },
  search: {
    minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1,
    borderColor: '#2D4233', color: '#F4F8F4',
  },
  list: { maxHeight: 240, flexGrow: 0, flexShrink: 1 },
  button: { padding: 14, borderRadius: 12, backgroundColor: '#91EDA7' },
  buttonText: { color: '#0B100D', textAlign: 'center', fontSize: 16, fontWeight: '700' },
})
