import { useMemo, useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Action } from '@/components/Action'
import { KeyboardForm } from '@/components/KeyboardForm'
import { focusTheme as theme } from '@/components/focusTheme'
import { findTag } from '../model/sessions'
import { defaultTagColor, getTagColor, tagPalette } from '../model/tagColors'
import type { TagColor, TagColorSetting } from '../model/tagColors'

type Props = {
  tags: readonly string[]
  tagColors: readonly TagColorSetting[]
  selected: string | undefined
  busy: boolean
  onSelect: (tag: string | undefined) => void | Promise<boolean>
  onCreate?: (name: string, color: TagColor) => Promise<boolean>
  onRename?: (from: string, name: string, color: TagColor) => Promise<boolean>
  onClose: () => void
  embedded?: boolean
  visible?: boolean
}

function tagKey(tag: string | undefined) {
  return tag === undefined ? 'untagged' : `tag:${tag}`
}

export function TagPicker({ tags, tagColors, selected, busy, onSelect, onCreate, onRename, onClose, embedded = false, visible = true }: Props) {
  const choices = useMemo(() => [undefined, ...tags], [tags])
  const [draft, setDraft] = useState('')
  const [editor, setEditor] = useState<{ original?: string } | null>(null)
  const [draftColor, setDraftColor] = useState<TagColor | undefined>()
  const [message, setMessage] = useState('')
  const name = draft.trim()
  const disabled = busy || !name
  const color = draftColor ?? defaultTagColor(tags.length)

  function openEditor(original?: string) {
    setEditor({ original })
    setDraft(original ?? '')
    const savedColor = original === undefined ? undefined : getTagColor(original, tags, tagColors)
    setDraftColor(tagPalette.find((item) => item.hex === savedColor)?.hex)
    setMessage('')
  }

  function close() {
    if (busy) return
    if (!editor) {
      onClose()
      return
    }
    setEditor(null)
    setMessage('')
  }

  async function saveTag() {
    if (disabled || !editor) return
    setMessage('')
    if (editor.original === undefined) {
      if (onCreate && !await onCreate(name, color)) setMessage('Could not save the tag. Try again.')
      return
    }
    const matching = findTag(tags, name)
    if (matching !== undefined && matching !== editor.original) {
      setMessage('A tag with that name already exists.')
      return
    }
    if (onRename && await onRename(editor.original, name, color)) setEditor(null)
    else setMessage('Could not save the tag. Try again.')
  }

  async function chooseTag(tag: string | undefined) {
    setMessage('')
    if (await onSelect(tag) === false) setMessage('Could not save the tag. Try again.')
  }

  const content = (
    <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={styles.backdrop} accessibilityViewIsModal>
      {editor ? (
        <KeyboardForm
          contentStyle={styles.editorContent}
          footerStyle={styles.footer}
          footer={(
            <Action
              title={busy ? 'Saving tag…' : editor.original === undefined ? 'Create tag' : 'Save changes'}
              appearance="focus"
              onPress={() => void saveTag()}
              disabled={disabled}
            />
          )}
        >
          <View style={styles.card}>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.heading}>{editor.original === undefined ? 'Create a tag' : 'Edit tag'}</Text>
              <Action title="Cancel" appearance="focus" secondary disabled={busy} onPress={close} />
            </View>
            <TextInput
              accessibilityLabel={editor.original === undefined ? 'New tag name' : 'Rename tag'}
              value={draft}
              editable={!busy}
              onChangeText={(text) => {
                setDraft(text)
                setMessage('')
              }}
              onSubmitEditing={() => void saveTag()}
              returnKeyType="done"
              placeholder="Tag name"
              placeholderTextColor={theme.color.muted}
              style={styles.input}
            />
            <Text style={styles.label}>Tag color</Text>
            <View style={styles.palette}>
              {tagPalette.map(({ name: colorName, hex }) => (
                <Pressable
                  key={hex}
                  accessibilityRole="radio"
                  accessibilityLabel={colorName}
                  accessibilityState={{ checked: color === hex, disabled: busy }}
                  disabled={busy}
                  onPress={() => setDraftColor(hex)}
                  style={styles.swatch}
                >
                  <View style={[styles.swatchDot, { backgroundColor: hex }]}>
                    {color === hex && <Text style={styles.check}>✓</Text>}
                  </View>
                </Pressable>
              ))}
            </View>
            {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
          </View>
        </KeyboardForm>
      ) : (
        <View style={styles.picker}>
          <View style={[styles.card, styles.pickerCard]}>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={styles.heading}>Session tag</Text>
              <Action title="Close" appearance="focus" secondary disabled={busy} onPress={close} />
            </View>
            <Text style={styles.label}>Choose a tag</Text>
            {!!message && <Text accessibilityRole="alert" style={styles.error}>{message}</Text>}
            <FlatList
              data={choices}
              keyExtractor={tagKey}
              style={styles.list}
              renderItem={({ item: tag }) => (
                <View style={styles.row}>
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected === tag, disabled: busy }}
                    disabled={busy}
                    onPress={() => void chooseTag(tag)}
                    style={[styles.option, selected === tag && styles.selected]}
                  >
                    <View style={[styles.dot, { backgroundColor: getTagColor(tag, tags, tagColors) }]} />
                    <Text style={styles.optionLabel}>{tag ?? 'No tag'}</Text>
                    {selected === tag && <Text style={styles.check}>✓</Text>}
                  </Pressable>
                  {onRename && tag !== undefined && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Edit ${tag}`}
                      disabled={busy}
                      onPress={() => openEditor(tag)}
                      style={styles.rename}
                    >
                      <Text style={styles.link}>Edit</Text>
                    </Pressable>
                  )}
                </View>
              )}
            />
            {onCreate && <Action title="Create a tag" appearance="focus" onPress={() => openEditor()} disabled={busy} />}
          </View>
        </View>
      )}
    </SafeAreaView>
  )

  if (embedded) return content
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>{content}</Modal>
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#30252266' },
  picker: { flex: 1, justifyContent: 'center', padding: theme.space.large },
  pickerCard: { flexShrink: 1 },
  editorContent: { flexGrow: 1, justifyContent: 'center', padding: theme.space.large },
  footer: { padding: theme.space.medium, backgroundColor: theme.color.surface },
  card: {
    width: '100%', maxWidth: 420, alignSelf: 'center', gap: theme.space.medium, padding: theme.space.large,
    borderRadius: theme.radius.dialog, backgroundColor: theme.color.background, borderWidth: 1, borderColor: theme.color.border,
  },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: theme.space.small },
  heading: { color: theme.color.primary, fontFamily: theme.displayFont, fontSize: 27, flexShrink: 1 },
  link: { color: theme.color.primary, fontSize: 15, fontWeight: '700' },
  list: { flexGrow: 0, flexShrink: 1, backgroundColor: theme.color.surface, borderRadius: theme.radius.control },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rename: { minWidth: theme.target, minHeight: theme.target, justifyContent: 'center', paddingHorizontal: theme.space.small },
  option: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.space.small, padding: theme.space.medium,
    borderRadius: theme.radius.control, minHeight: theme.target,
  },
  optionLabel: { flex: 1, color: theme.color.text, fontSize: 16 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  swatch: { width: theme.target, height: theme.target, alignItems: 'center', justifyContent: 'center' },
  swatchDot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  check: { color: theme.color.primary, fontSize: 17, fontWeight: '700' },
  selected: { backgroundColor: theme.color.selected },
  label: { color: theme.color.text, fontSize: 16, fontWeight: '700' },
  input: {
    minHeight: theme.target, borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.control,
    padding: theme.space.medium, backgroundColor: theme.color.surface, color: theme.color.text, fontSize: 16,
  },
  error: { color: theme.color.error, fontSize: 15 },
})
