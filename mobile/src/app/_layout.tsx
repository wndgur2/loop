import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoopColors, LoopMotion } from '@loop/ui';
import { AuthProvider, useAuth } from '@/features/auth/auth-context';
import { useAuthDeepLink } from '@/features/auth/use-auth-deep-link';
import { useActiveGoal } from '@/features/goals/queries';
import { useAppFonts } from '@/lib/fonts';
import { LanguageProvider } from '@/lib/i18n';
import { loginPurchases, logoutPurchases } from '@/lib/purchases';
import { queryClient } from '@/lib/query-client';

// Hold the splash until Pretendard is registered so the first frame renders in-brand (no system-font flash).
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Native loads the TTFs and holds the splash; web resolves immediately and lets CSS swap the
  // subset WOFF2 in (lib/fonts.web.ts) so the first paint isn't gated on a font download.
  const [fontsLoaded, fontError] = useAppFonts();

  useEffect(() => {
    // Reveal the app once fonts are ready; don't block forever if a font fails to decode.
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <SafeAreaProvider>
          <LanguageProvider>
            <QueryClientProvider client={queryClient}>
              <AuthProvider>
                <RootNavigator />
                <StatusBar style="dark" />
              </AuthProvider>
            </QueryClientProvider>
          </LanguageProvider>
        </SafeAreaProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { session, loading } = useAuth();
  const { data: goal, isLoading: goalLoading } = useActiveGoal();
  const segments = useSegments();
  const router = useRouter();

  // Email confirmation link (deep link) → session exchange. Once a session is set, the routing effect below takes over.
  useAuthDeepLink();

  // Identify the RevenueCat customer as the Supabase user so the webhook's app_user_id matches
  // (no-op on web / Expo Go / when no SDK key — see lib/purchases).
  const userId = session?.user.id;
  useEffect(() => {
    if (userId) void loginPurchases(userId);
    else void logoutPurchases();
  }, [userId]);

  useEffect(() => {
    if (loading) return;
    const seg0 = segments[0] as string | undefined;

    if (!session) {
      // Legal docs stay reachable before sign-in (consent links on the sign-up form).
      // auth-callback is mid-exchange and has no session yet — bouncing it would kill the flow.
      if (seg0 !== 'sign-in' && seg0 !== 'legal' && seg0 !== 'auth-callback') {
        router.replace('/sign-in');
      }
      return;
    }
    if (goalLoading) return;

    if (!goal) {
      if (seg0 !== 'onboarding') router.replace('/onboarding');
      return;
    }
    // Authenticated + has a goal → go to the main app
    if (seg0 === 'sign-in' || seg0 === 'onboarding' || seg0 === 'auth-callback') {
      router.replace('/');
    }
  }, [loading, session, goal, goalLoading, segments, router]);

  // The gate itself has to stay: until the session (and then the goal) is known we don't know
  // which route is correct, and rendering the Stack early would flash the wrong screen before
  // the effect above redirects. What we can drop is the *spinner* on the fast path — when the
  // gate resolves in a few frames it only adds a third visual state between canvas and the
  // screen's own skeleton, which reads as a blink.
  //
  // Delaying it via `entering` rather than a timer + state means a gate that resolves quickly
  // unmounts before the indicator is ever visible, while a genuinely slow one still gets
  // feedback. html/body already paint the canvas colour, so the held frame is seamless.
  if (loading || (session && goalLoading)) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: LoopColors.canvas,
        }}
      >
        <Animated.View entering={FadeIn.delay(250).duration(LoopMotion.timing.base)}>
          <ActivityIndicator color={LoopColors.warm} />
        </Animated.View>
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: LoopColors.canvas } }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="auth-callback" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="account" options={{ presentation: 'card' }} />
      <Stack.Screen name="feedback/[id]" options={{ presentation: 'card' }} />
      <Stack.Screen name="feedback/new" options={{ presentation: 'modal' }} />
      <Stack.Screen name="chat/[mode]" options={{ presentation: 'card' }} />
      <Stack.Screen name="legal/[doc]" options={{ presentation: 'card' }} />
      <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
