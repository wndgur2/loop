import { Tabs } from 'expo-router';
import type { BottomTabBarButtonProps } from 'expo-router/build/react-navigation/bottom-tabs';
import { PlatformPressable } from 'expo-router/build/react-navigation/elements';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, usePressScale, LoopColors, LoopFont, LoopMotion } from '@loop/ui';
import { useT } from '@/lib/i18n';

/** Height of the tab bar content (icon + label) area. The bottom safe area is added separately via inset. */
const TAB_BAR_CONTENT_HEIGHT = 64;

/**
 * Tab button with no platform press feedback (no Android ripple / iOS opacity dim).
 * Instead the content squishes (scales down) while pressed and springs back.
 *
 * Built on PlatformPressable — the same component the default tab button uses — rather than a
 * plain Pressable. That matters on web: react-navigation hands the button an `href`, so
 * react-native-web renders a real <a>. PlatformPressable calls preventDefault() before invoking
 * onPress (while still letting ⌘/ctrl/middle-click open a new tab); a plain Pressable does not,
 * so the browser followed the link and every tab tap did a full document load — the whole app
 * cold-booted, replaying transitions and re-fetching with an empty query cache.
 *
 * Press feedback is disabled via pressOpacity/pressColor so the squish is the only affordance.
 */
function SquishTabButton({
  children,
  style,
  onPress,
  onPressIn,
  onPressOut,
  ref: _ref,
  ...rest
}: BottomTabBarButtonProps) {
  const {
    animatedStyle,
    onPressIn: scaleIn,
    onPressOut: scaleOut,
  } = usePressScale({
    scaleTo: LoopMotion.scale.squish,
    spring: LoopMotion.spring.squish,
  });
  return (
    <PlatformPressable
      {...rest}
      style={style}
      pressOpacity={1}
      pressColor="transparent"
      android_ripple={null}
      onPress={onPress}
      onPressIn={(e) => {
        scaleIn();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scaleOut();
        onPressOut?.(e);
      }}
    >
      <Animated.View style={[styles.squishInner, animatedStyle]}>{children}</Animated.View>
    </PlatformPressable>
  );
}

/** Four bottom tabs — Feedback (home) · Reflect · Dashboard · Settings. Matches the demo TabBar tone. */
export default function TabsLayout() {
  const t = useT();
  // Reflect each device's bottom safe area (home indicator / gesture nav) and preserve it below the tab bar.
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: LoopColors.warmDeep,
        tabBarInactiveTintColor: LoopColors.ink4,
        tabBarStyle: {
          backgroundColor: LoopColors.canvas,
          borderTopWidth: 0,
          height: TAB_BAR_CONTENT_HEIGHT + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom,
        },
        tabBarLabelStyle: {
          fontFamily: LoopFont.semibold,
          fontSize: 10.5,
          fontWeight: '600',
          letterSpacing: 0.1,
        },
        sceneStyle: { backgroundColor: LoopColors.canvas },
        tabBarButton: (props) => <SquishTabButton {...props} />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tab.feedback'),
          tabBarIcon: ({ color, focused }) => (
            <Icon name={focused ? 'home-fill' : 'home'} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="reflect"
        options={{
          title: t('tab.reflect'),
          tabBarIcon: ({ color }) => <Icon name="loop" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: t('tab.insights'),
          tabBarIcon: ({ color }) => <Icon name="chart" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t('tab.settings'),
          tabBarIcon: ({ color }) => <Icon name="settings" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  squishInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
