import { useCallback, useRef } from 'react'
import type { ReactNode } from 'react'
import { createDrawerNavigator, DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer'
import type { DrawerContentComponentProps } from '@react-navigation/drawer'
import { DefaultTheme, DrawerActions, NavigationContainer, useIsFocused, useNavigationContainerRef } from '@react-navigation/native'
import { StatusBar } from 'expo-status-bar'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { focusTheme } from '@/components/focusTheme'
import { AppKeyboardProvider } from '@/components/KeyboardForm'
import { SessionScreen } from '@/features/focus/components/SessionScreen'
import { useSessions } from '@/features/focus/useSessions'
import { FocusScreen } from '@/screens/FocusScreen'
import { GardenScreen } from '@/screens/GardenScreen'
import { HistoryScreen } from '@/screens/HistoryScreen'
import { PrivacyScreen } from '@/screens/PrivacyScreen'
import { StatisticsScreen } from '@/screens/StatisticsScreen'

type DrawerRoutes = {
  Focus: undefined
  Garden: undefined
  History: undefined
  Statistics: undefined
  Privacy: undefined
}

const Drawer = createDrawerNavigator<DrawerRoutes>()
const routeDescriptions: Partial<Record<keyof DrawerRoutes, string>> = {
  Focus: 'Start a session',
  Garden: 'See what you’ve grown',
  History: 'Review past sessions',
  Statistics: 'Explore your focus time',
}
const brandIcon = require('./assets/icon.png')

function SproutTitle() {
  return (
    <View style={styles.brandTitle}>
      <Image source={brandIcon} style={styles.brandIcon} accessible={false} />
      <Text accessibilityRole="header" numberOfLines={1} style={[styles.focusTitle, styles.brandName]}>Sprout Focus</Text>
    </View>
  )
}

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: focusTheme.color.background,
    card: focusTheme.color.surface,
    text: focusTheme.color.text,
    primary: focusTheme.color.primary,
    border: focusTheme.color.border,
  },
}

function FocusDrawerContent(props: DrawerContentComponentProps) {
  return (
    <DrawerContentScrollView {...props}>
      <View style={styles.drawerHeader}>
        <Text accessibilityRole="header" style={styles.drawerTitle}>Sprout Focus</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close navigation menu"
          onPress={() => props.navigation.closeDrawer()}
          style={styles.drawerClose}
        >
          <Text style={styles.drawerCloseLabel}>×</Text>
        </Pressable>
      </View>
      <DrawerItemList {...props} />
    </DrawerContentScrollView>
  )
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
    <GestureHandlerRootView style={[styles.fill, styles.focus]}>
      <AppKeyboardProvider>
        <SafeAreaProvider>
          <StatusBar style="dark" />
          <NavigationContainer ref={navigation} theme={theme} onReady={() => {
            if (pendingFocus.current) showFocus()
          }}>
            <Drawer.Navigator
              initialRouteName="Focus"
              backBehavior="history"
              drawerContent={FocusDrawerContent}
              screenOptions={({ route }) => ({
                drawerPosition: 'left',
                drawerType: 'front',
                drawerStyle: styles.drawer,
                drawerItemStyle: styles.drawerItem,
                drawerActiveBackgroundColor: focusTheme.color.selected,
                drawerInactiveBackgroundColor: focusTheme.color.surface,
                overlayColor: '#30252266',
                drawerLabel: ({ focused }) => (
                  <View style={styles.drawerLabel}>
                    <View style={styles.drawerLabelHeader}>
                      <Text style={styles.drawerLabelTitle}>{route.name === 'Privacy' ? 'Privacy policy' : route.name}</Text>
                      {focused && <Text style={styles.drawerCurrent}>Current</Text>}
                    </View>
                    {routeDescriptions[route.name] && <Text style={styles.drawerDescription}>{routeDescriptions[route.name]}</Text>}
                  </View>
                ),
                headerTitle: '',
                headerTintColor: focusTheme.color.primary,
                headerShadowVisible: false,
              })}
              screenLayout={({ children, route }) => {
                const hasList = route.name === 'History' || route.name === 'Statistics'
                return (
                  <SafeAreaView edges={['left', 'right', 'bottom']} style={[styles.fill, styles.focus]}>
                    {route.name === 'Privacy' || (hasList && state) ? children : (
                      <SessionScreen loading={!state} error={error} onRetry={() => void retryLoad()} appearance="focus">
                        {children}
                      </SessionScreen>
                    )}
                  </SafeAreaView>
                )
              }}
            >
              <Drawer.Screen name="Focus" options={{
                headerTitle: SproutTitle,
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
              <Drawer.Screen name="Privacy" component={PrivacyScreen} options={{
                headerTitle: 'Privacy policy',
                headerStyle: styles.focus,
                headerTitleStyle: styles.focusTitle,
              }} />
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
  brandTitle: { flexDirection: 'row', alignItems: 'center', gap: focusTheme.space.small },
  brandIcon: { width: 30, height: 30, borderRadius: 8 },
  brandName: { flexShrink: 1, fontSize: 26, color: focusTheme.color.primary },
  drawer: { backgroundColor: focusTheme.color.background },
  drawerHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: focusTheme.space.small,
    marginHorizontal: focusTheme.space.large, marginBottom: focusTheme.space.medium, paddingBottom: focusTheme.space.medium,
    borderBottomWidth: 1, borderColor: focusTheme.color.border,
  },
  drawerTitle: { flexShrink: 1, color: focusTheme.color.primary, fontFamily: focusTheme.displayFont, fontSize: 29 },
  drawerClose: {
    minWidth: focusTheme.target, minHeight: focusTheme.target, alignItems: 'center', justifyContent: 'center',
    borderRadius: focusTheme.radius.control, backgroundColor: focusTheme.color.surface,
  },
  drawerCloseLabel: { color: focusTheme.color.primary, fontSize: 26 },
  drawerItem: {
    marginHorizontal: focusTheme.space.large, marginBottom: focusTheme.space.small, borderRadius: focusTheme.radius.control,
    borderWidth: 1, borderColor: focusTheme.color.border,
  },
  drawerLabel: { flex: 1, minHeight: focusTheme.target, justifyContent: 'center', gap: 4 },
  drawerLabelHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: focusTheme.space.small },
  drawerLabelTitle: { color: focusTheme.color.text, fontSize: 17, fontWeight: '700' },
  drawerCurrent: { color: focusTheme.color.primary, fontSize: 12, fontWeight: '700' },
  drawerDescription: { color: focusTheme.color.muted, fontSize: 14 },
})
