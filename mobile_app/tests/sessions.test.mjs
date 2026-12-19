import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  emptyState, renameSessionTag, resolveSession, setActiveSessionTag, setSessionNote, setSessionTag, startSession,
} from '../src/features/focus/model/sessions.ts'

const startedAt = 1_700_000_000_000
const minute = 60_000

test('a running countdown cannot be replaced by another session', () => {
  const running = startSession(emptyState, 25, startedAt, 'Study')
  assert.deepEqual(running.active, {
    startedAt,
    deadline: startedAt + 25 * minute,
    mode: 'timer',
    tag: 'Study',
  })
  assert.strictEqual(startSession(running, 5, startedAt + minute), running)
  assert.strictEqual(resolveSession(running, running.active.deadline - 1), running)
})

test('an expired countdown is recorded at its deadline and only once', () => {
  const running = startSession(emptyState, 1, startedAt)
  const now = startedAt + 5 * minute
  const completed = resolveSession(running, now)

  assert.equal(completed.active, null)
  assert.equal(completed.history.length, 1)
  assert.equal(completed.history[0].outcome, 'completed')
  assert.equal(completed.history[0].endedAt, startedAt + minute)
  assert.strictEqual(resolveSession(completed, now), completed)
})

test('stopping a countdown early records a given-up session', () => {
  const running = startSession(emptyState, 25, startedAt)
  const stopped = resolveSession(running, startedAt + 5 * minute, true)

  assert.equal(stopped.active, null)
  assert.equal(stopped.history[0].outcome, 'given-up')
  assert.equal(stopped.history[0].endedAt, startedAt + 5 * minute)
})

test('a stopwatch completes at the ten-minute threshold and caps duration at two hours', () => {
  const running = startSession(emptyState, 0, startedAt, undefined, 'stopwatch')

  assert.equal(resolveSession(running, startedAt + 10 * minute - 1, true).history[0].outcome, 'given-up')
  assert.equal(resolveSession(running, startedAt + 10 * minute, true).history[0].outcome, 'completed')
  assert.equal(resolveSession(running, startedAt + 121 * minute).history[0].endedAt, startedAt + 120 * minute)
})

test('Deep Focus copies the active block list only when requested and drops it from history', () => {
  const state = { ...emptyState, deepFocus: { enabled: true, blockedApps: ['example.app'] } }
  const unguarded = startSession(state, 1, startedAt)
  const guarded = startSession(state, 1, startedAt, undefined, 'timer', true)

  assert.equal(unguarded.active.deepFocusBlockedApps, undefined)
  assert.deepEqual(guarded.active.deepFocusBlockedApps, ['example.app'])
  assert.notStrictEqual(guarded.active.deepFocusBlockedApps, state.deepFocus.blockedApps)
  assert.equal(Object.hasOwn(resolveSession(guarded, startedAt + minute).history[0], 'deepFocusBlockedApps'), false)
})

test('renaming a tag updates the active session and past entries and preserves its color', () => {
  const first = resolveSession(startSession(emptyState, 1, startedAt, 'Study'), startedAt + minute)
  const state = startSession({
    ...first, tags: ['Study', 'Work'], tagColors: [{ tag: 'Study', color: '#91EDA7' }],
  }, 1, startedAt + 2 * minute, 'Study')
  const renamed = renameSessionTag(state, 'Study', ' Reading ')

  assert.deepEqual(renamed.tags, ['Reading', 'Work'])
  assert.deepEqual(renamed.tagColors, [{ tag: 'Reading', color: '#91EDA7' }])
  assert.equal(renamed.active.tag, 'Reading')
  assert.equal(renamed.history[0].tag, 'Reading')
  assert.equal(state.history[0].tag, 'Study')
  assert.equal(renameSessionTag(state, 'Study', 'work'), null)
})

test('tag and note edits work on older sessions without existing tag settings', () => {
  const legacySession = { startedAt, deadline: startedAt + minute, endedAt: startedAt + minute, outcome: 'completed' }
  const state = { active: null, history: [legacySession] }
  assert.equal(setSessionTag(state, legacySession, 'Unknown'), null)

  const withNote = setSessionNote(state, legacySession, '  Read a chapter  ')
  assert.equal(withNote.history[0].note, 'Read a chapter')
  assert.equal(setSessionNote(withNote, legacySession, ' ').history[0].note, undefined)

  const tagged = setSessionTag({ ...withNote, tags: ['Study'] }, legacySession, 'Study')
  assert.equal(tagged.history[0].tag, 'Study')
  assert.equal(tagged.history[0].note, 'Read a chapter')
})

test('an active tag can be cleared and an unknown tag is rejected', () => {
  const running = startSession({ ...emptyState, tags: ['Study'] }, 1, startedAt, 'Study')
  assert.equal(setActiveSessionTag(running, 'Unknown'), null)
  assert.equal(setActiveSessionTag(running, undefined).active.tag, undefined)
})
