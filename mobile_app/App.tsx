import { useCallback, useRef } from 'react'
import type { ReactNode } from 'react'
import { createDrawerNavigator } from '@react-navigation/drawer'
import { DarkTheme, DrawerActions, NavigationContainer, useIsFocused, useNavigationContainerRef } from '@react-navigation/native'
import { StatusBar } from 'expo-status-bar'
import { StyleSheet } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '@/components/screenStyles'
import { focusTheme } from '@/components/focusTheme'
import { AppKeyboardProvider } from '@/components/KeyboardForm'
import { SessionScreen } from '@/features/focus/components/SessionScreen'
import { useSessions } from '@/features/focus/useSessions'
import { FocusScreen } from '@/screens/FocusScreen'
import { GardenScreen } from '@/screens/GardenScreen'
import { HistoryScreen } from '@/screens/HistoryScreen'
import { StatisticsScreen } from '@/screens/StatisticsScreen'

type DrawerRoutes = {
  Focus: undefined
  Garden: undefined
  History: undefined
  Statistics: undefined
}

const Drawer = createDrawerNavigator<DrawerRoutes>()

const theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    primary: colors.accent,
  },
}

function FocusAware({ children }: { children: (isFocused: boolean) => ReactNode }) {
  return children(useIsFocused())
}

export default function App() {
  const navigation = useNavigationContainerRef<DrawerRoutes>()
  const pendingFocus = useRef(false)
  const showFocus = useCallback(() => {
    if (!navigation.isReady()) {
      pendingFocus.current = true
      return
    }

    pendingFocus.current = false
    navigation.navigate('Focus')
    navigation.dispatch(DrawerActions.closeDrawer())
  }, [navigation])

  const {
    state, active, result, error, busy, clearResult, retryLoad, retryCompletion,
    beginFocus, stopFocus, createTag, renameTag, saveActiveTag, saveSessionTag, saveSessionNote, saveDeepFocus,
  } = useSessions(showFocus)

  const tags = state?.tags ?? []
  const tagColors = state?.tagColors ?? []

  return (
    <GestureHandlerRootView style={styles.fill}>
      <AppKeyboardProvider>
        <SafeAreaProvider>
          <StatusBar style="light" />
          <NavigationContainer ref={navigation} theme={theme} onReady={() => {
            if (pendingFocus.current) showFocus()
          }}>
            <Drawer.Navigator
              initialRouteName="Focus"
              backBehavior="history"
              screenOptions={{
                drawerPosition: 'left',
                drawerType: 'front',
                drawerActiveTintColor: colors.accent,
                drawerActiveBackgroundColor: colors.selected,
                drawerInactiveTintColor: colors.text,
                headerTitle: '',
                headerTintColor: colors.text,
                headerShadowVisible: false,
              }}
              screenLayout={({ children, route }) => {
                const hasList = route.name === 'History' || route.name === 'Statistics'
                return (
                  <SafeAreaView edges={['left', 'right', 'bottom']} style={[styles.fill, styles.focus]}>
                    {hasList && state ? children : (
                      <SessionScreen loading={!state} error={error} onRetry={() => void retryLoad()} appearance="focus">
                        {children}
                      </SessionScreen>
                    )}
                  </SafeAreaView>
                )
              }}
            >
              <Drawer.Screen name="Focus" options={{
                headerTitle: 'Focus',
                headerStyle: styles.focus,
                headerTitleStyle: styles.focusTitle,
                headerTintColor: focusTheme.color.primary,
              }}>
                {({ navigation: screenNavigation }) => (
                  <FocusAware>
                    {(isFocused) => (
                      <>
                        {isFocused && <StatusBar style="dark" />}
                        <FocusScreen
                          isFocused={isFocused}
                          active={active}
                          result={result}
                          tags={tags}
                          tagColors={tagColors}
                          deepFocus={state?.deepFocus}
                          error={error}
                          busy={busy}
                          clearResult={clearResult}
                          onViewHistory={() => screenNavigation.navigate('History')}
                          onViewGarden={() => screenNavigation.navigate('Garden')}
                          retryCompletion={retryCompletion}
                          beginFocus={beginFocus}
                          stopFocus={stopFocus}
                          createTag={createTag}
                          renameTag={renameTag}
                          saveActiveTag={saveActiveTag}
                          saveSessionNote={saveSessionNote}
                          saveSessionTag={saveSessionTag}
                          saveDeepFocus={saveDeepFocus}
                        />
                      </>
                    )}
                  </FocusAware>
                )}
              </Drawer.Screen>
              <Drawer.Screen name="Garden" options={{
                headerTitle: 'Garden',
                headerStyle: styles.focus,
                headerTitleStyle: styles.focusTitle,
                headerTintColor: focusTheme.color.primary,
              }}>
                {() => state && (
                  <FocusAware>
                    {(isFocused) => (
                      <>
                        {isFocused && <StatusBar style="dark" />}
                        <GardenScreen
                          isFocused={isFocused}
                          history={state.history}
                          tags={tags}
                          tagColors={tagColors}
                          busy={busy}
                          onStartFocus={() => {
                            clearResult()
                            showFocus()
                          }}
                          onSaveTag={saveSessionTag}
                          onSaveNote={saveSessionNote}
                        />
                      </>
                    )}
                  </FocusAware>
                )}
              </Drawer.Screen>
              <Drawer.Screen name="History" options={{
                headerTitle: 'History',
                headerStyle: styles.focus,
                headerTitleStyle: styles.focusTitle,
                headerTintColor: focusTheme.color.primary,
              }}>
                {() => state && (
                  <FocusAware>
                    {(isFocused) => (
                      <>
                        {isFocused && <StatusBar style="dark" />}
                        <HistoryScreen
                          history={state.history}
                          error={error}
                          tags={tags}
                          tagColors={tagColors}
                          onStartFocus={() => {
                            clearResult()
                            showFocus()
                          }}
                        />
                      </>
                    )}
                  </FocusAware>
                )}
              </Drawer.Screen>
              <Drawer.Screen name="Statistics" options={{
                headerTitle: 'Statistics',
                headerStyle: styles.focus,
                headerTitleStyle: styles.focusTitle,
                headerTintColor: focusTheme.color.primary,
              }}>
                {() => state && (
                  <FocusAware>
                    {(isFocused) => (
                      <>
                        {isFocused && <StatusBar style="dark" />}
                        <StatisticsScreen history={state.history} error={error} tags={tags} tagColors={tagColors} />
                      </>
                    )}
                  </FocusAware>
                )}
              </Drawer.Screen>
            </Drawer.Navigator>
          </NavigationContainer>
        </SafeAreaProvider>
      </AppKeyboardProvider>
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  focus: { backgroundColor: focusTheme.color.background },
  focusTitle: { fontFamily: focusTheme.displayFont, fontSize: 32 },
})
