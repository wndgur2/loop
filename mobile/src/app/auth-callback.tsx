import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button, LoopColors, LoopText, Screen } from '@loop/ui';
import { useT } from '@/lib/i18n';

/**
 * Landing route for the email confirmation link.
 *
 * On native the link arrives as a deep link (loop://auth-callback?code=…) and never needs a
 * screen — expo-linking hands it to useAuthDeepLink in the root layout. On web the same link is
 * a real URL, so the router has to match a route or it renders "Unmatched Route" while the
 * exchange happens behind it.
 *
 * The exchange itself still lives in useAuthDeepLink; this screen only holds the user until the
 * session lands (the root layout routes away on success). If nothing happens the link was
 * expired or already used, so surface that instead of spinning forever.
 */
const GIVE_UP_MS = 8000;

export default function AuthCallbackScreen() {
  const t = useT();
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setTimedOut(true), GIVE_UP_MS);
    return () => clearTimeout(id);
  }, []);

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.center}>
        <View style={styles.inner}>
          {timedOut ? (
            <>
              <LoopText variant="body" color="ink2" style={styles.text}>
                {t('authcb.failed')}
              </LoopText>
              <Button
                label={t('signin.confirm.back')}
                onPress={() => router.replace('/sign-in')}
                style={styles.cta}
              />
            </>
          ) : (
            <>
              <ActivityIndicator color={LoopColors.warm} />
              <LoopText variant="body" color="ink2" style={styles.text}>
                {t('authcb.working')}
              </LoopText>
            </>
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    paddingHorizontal: 32,
  },
  // Cap the column so the CTA doesn't stretch edge-to-edge on a desktop browser.
  inner: { width: '100%', maxWidth: 420, alignItems: 'center', gap: 16 },
  text: { textAlign: 'center' },
  cta: { alignSelf: 'stretch' },
});
