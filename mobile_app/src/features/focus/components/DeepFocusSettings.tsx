import { useEffect, useMemo, useState } from 'react'
import { AppState, FlatList, Image, Keyboard, Modal, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Action } from '@/components/Action'
import { KeyboardListForm } from '@/components/KeyboardForm'
import { focusTheme as theme } from '@/components/focusTheme'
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

function appKey(app: GuardApp) {
  return app.id
}

function GuardAppIcon({ packageName, requests }: {
  packageName: string
  requests: Map<string, Promise<string | null>>
}) {
  const [uri, setUri] = useState<string | null>(null)

  useEffect(() => {
    const guard = focusGuard
    if (!guard?.getAppIcon) return
    let request = requests.get(packageName)
    if (!request) {
      request = guard.getAppIcon(packageName).catch(() => null)
      requests.set(packageName, request)
    }
    let mounted = true
    void request.then((icon) => {
      if (mounted) setUri(icon)
    })
    return () => { mounted = false }
  }, [packageName, requests])

  return uri
    ? <Image source={{ uri }} style={styles.appIcon} resizeMode="contain" accessible={false} />
    : <View style={styles.appIcon} />
}

function PermissionCard({ title, detail, action, granted, onPress }: {
  title: string
  detail: string
  action: string
  granted: boolean
  onPress: () => void
}) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.label}>{title}</Text>
        {granted && <Text style={styles.granted}>Granted</Text>}
      </View>
      <Text style={styles.muted}>{detail}</Text>
      {!granted && <Action title={action} appearance="focus" secondary onPress={onPress} />}
    </View>
  )
}

export function DeepFocusSettings({ settings, busy, onChange, onClose, visible }: Props) {
  const [access, setAccess] = useState<GuardAccess | null>(null)
  const [apps, setApps] = useState<GuardApp[] | null>(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [iconRequests] = useState(() => new Map<string, Promise<string | null>>())
  const ready = access?.usage && access.overlay
  const blocked = useMemo(() => new Set(settings.blockedApps), [settings.blockedApps])
  const query = search.trim().toLowerCase()
  const visibleApps = useMemo(() => apps?.filter((app) => app.label.toLowerCase().includes(query)) ?? [], [apps, query])

  useEffect(() => {
    const guard = focusGuard
    if (!guard || !visible) return
    let revision = 0

    async function refresh() {
      if (!guard) return
      const request = ++revision
      try {
        const status = await guard.getAccess()
        if (request !== revision) return
        setAccess(status)
        setError('')
        if (!status.usage || !status.overlay) {
          setApps(null)
          return
        }
        const installed = await guard.listApps()
        if (request === revision) setApps(installed)
      } catch {
        if (request !== revision) return
        setAccess(null)
        setApps(null)
        setError('Could not check Deep Focus on this phone. Close this screen and try again.')
      }
    }

    void refresh()
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void refresh()
    })
    return () => {
      revision++
      subscription.remove()
    }
  }, [visible])

  async function openSettings(setting: GuardSetting) {
    try {
      Keyboard.dismiss()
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
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.screen}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>Deep Focus</Text>
          <Action title="Done" appearance="focus" secondary onPress={onClose} />
        </View>
        <KeyboardListForm>
          <FlatList
            data={ready ? visibleApps : []}
            keyExtractor={appKey}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            ListHeaderComponent={(
              <View style={styles.sections}>
                {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
                {access === null && !error && <Text style={styles.muted}>Checking access…</Text>}
                {access && !ready && (
                  <>
                    <View style={[styles.card, styles.intro]}>
                      <Text accessibilityRole="header" style={styles.sectionTitle}>
                        {access.usage || access.overlay ? 'One permission left' : 'Make space to focus'}
                      </Text>
                      <Text style={styles.muted}>During a Deep Focus session, Sprout Focus can show a return prompt over apps you choose to block.</Text>
                    </View>
                    <Text accessibilityRole="header" style={styles.sectionTitle}>Android permissions</Text>
                    <PermissionCard
                      title="Usage Access"
                      detail="Lets Sprout Focus identify which app you open during a Deep Focus session."
                      action="Agree and open Usage Access"
                      granted={access.usage}
                      onPress={() => void openSettings('usage')}
                    />
                    <PermissionCard
                      title="Display over other apps"
                      detail="Lets Sprout Focus show the return prompt over an app you blocked."
                      action="Agree and open overlay settings"
                      granted={access.overlay}
                      onPress={() => void openSettings('overlay')}
                    />
                    <View style={[styles.card, styles.privacy]}>
                      <Text style={styles.label}>On this device</Text>
                      <Text style={styles.muted}>App activity stays on this phone. Only your blocked app selections are saved.</Text>
                    </View>
                  </>
                )}
                {ready && (
                  <>
                    <View style={[styles.card, styles.intro]}>
                      <View style={styles.row}>
                        <Text style={styles.label}>Use Deep Focus</Text>
                        <View style={styles.switchTarget}>
                          <Switch
                            accessibilityLabel="Use Deep Focus"
                            value={settings.enabled}
                            disabled={busy}
                            onValueChange={(enabled) => onChange({ ...settings, enabled })}
                            trackColor={{ true: theme.color.ground }}
                            thumbColor={settings.enabled ? theme.color.primary : theme.color.muted}
                            style={styles.switchTarget}
                          />
                        </View>
                      </View>
                      <Text style={styles.muted}>Your block list applies during Deep Focus sessions.</Text>
                      {!access.batteryUnrestricted && (
                        <Action title="Android battery settings (optional)" appearance="focus" secondary onPress={() => void openSettings('battery')} />
                      )}
                    </View>
                    <View style={styles.row}>
                      <Text accessibilityRole="header" style={styles.sectionTitle}>Apps to block</Text>
                      <Text style={styles.granted}>{settings.blockedApps.length} blocked</Text>
                    </View>
                    <Text style={styles.muted}>All apps are allowed until you block them.</Text>
                    <View style={styles.search}>
                      <TextInput
                        accessibilityLabel="Search apps"
                        autoCapitalize="none"
                        autoCorrect={false}
                        placeholder="Search apps"
                        placeholderTextColor={theme.color.muted}
                        value={search}
                        onChangeText={setSearch}
                        style={styles.searchInput}
                      />
                      {!!search && (
                        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')} style={styles.clear}>
                          <Text style={styles.clearText}>×</Text>
                        </Pressable>
                      )}
                    </View>
                  </>
                )}
              </View>
            )}
            ListEmptyComponent={ready && !error ? (
              <Text style={styles.empty}>{apps === null ? 'Loading apps…' : query ? 'No matching apps.' : 'No apps to show.'}</Text>
            ) : undefined}
            renderItem={({ item: app }) => {
              const isBlocked = blocked.has(app.id)
              return (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isBlocked, disabled: busy }}
                  accessibilityLabel={`Block ${app.label}`}
                  disabled={busy}
                  onPress={() => toggleBlocked(app.id)}
                  style={styles.app}
                >
                  <GuardAppIcon packageName={app.id} requests={iconRequests} />
                  <Text style={styles.appLabel}>{app.label}</Text>
                  <Text style={[styles.blockLabel, isBlocked && styles.blocked]}>{isBlocked ? 'Blocked' : 'Block'}</Text>
                </Pressable>
              )
            }}
          />
        </KeyboardListForm>
      </SafeAreaView>
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.background },
  header: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: theme.space.page, paddingVertical: theme.space.small, gap: theme.space.small,
  },
  title: { flexShrink: 1, color: theme.color.primary, fontFamily: theme.displayFont, fontSize: 30 },
  content: { padding: theme.space.page, paddingTop: theme.space.small },
  sections: { gap: theme.space.medium, paddingBottom: theme.space.medium },
  card: {
    gap: theme.space.small, padding: theme.space.large, borderRadius: theme.radius.card,
    backgroundColor: theme.color.surface, borderWidth: 1, borderColor: theme.color.border,
  },
  intro: { backgroundColor: theme.color.apricot },
  privacy: { backgroundColor: theme.color.successSurface },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: theme.space.small },
  sectionTitle: { color: theme.color.text, fontSize: 20, fontWeight: '700', flexShrink: 1 },
  label: { color: theme.color.text, fontSize: 17, fontWeight: '700', flexShrink: 1 },
  muted: { color: theme.color.muted, fontSize: 15 },
  error: { color: theme.color.error, fontSize: 15 },
  granted: { color: theme.color.primary, fontSize: 14, fontWeight: '700' },
  switchTarget: { minHeight: theme.target, minWidth: theme.target, justifyContent: 'center' },
  search: {
    flexDirection: 'row', alignItems: 'center', minHeight: theme.target, borderWidth: 1,
    borderRadius: theme.radius.control, borderColor: theme.color.border, backgroundColor: theme.color.surface,
  },
  searchInput: { flex: 1, minHeight: theme.target, paddingHorizontal: theme.space.medium, color: theme.color.text, fontSize: 16 },
  clear: { width: theme.target, height: theme.target, alignItems: 'center', justifyContent: 'center' },
  clearText: { color: theme.color.primary, fontSize: 23 },
  app: {
    flexDirection: 'row', alignItems: 'center', minHeight: theme.target, gap: theme.space.small,
    padding: theme.space.medium, marginBottom: theme.space.small, borderRadius: theme.radius.control,
    borderWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.surface,
  },
  appIcon: { width: 32, height: 32 },
  appLabel: { flex: 1, color: theme.color.text, fontSize: 16, fontWeight: '700' },
  blockLabel: {
    color: theme.color.primary, fontWeight: '700', fontSize: 14, padding: theme.space.small, borderRadius: theme.radius.control,
  },
  blocked: { backgroundColor: theme.color.selected },
  empty: { color: theme.color.muted, fontSize: 15, paddingBottom: theme.space.medium },
})
