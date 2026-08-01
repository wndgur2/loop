import { useFonts } from 'expo-font';

/**
 * Pretendard registration (native).
 *
 * Keys must match LoopFont in @loop/ui (Pretendard-Medium/SemiBold/Bold). The root layout holds
 * the splash until this resolves so the first frame is already in-brand — on native that costs
 * nothing visible because the splash covers it.
 *
 * Web takes a completely different path — see fonts.web.ts.
 */
export function useAppFonts(): [boolean, Error | null] {
  return useFonts({
    'Pretendard-Medium': require('../../assets/fonts/Pretendard-Medium.ttf'),
    'Pretendard-SemiBold': require('../../assets/fonts/Pretendard-SemiBold.ttf'),
    'Pretendard-Bold': require('../../assets/fonts/Pretendard-Bold.ttf'),
  });
}
