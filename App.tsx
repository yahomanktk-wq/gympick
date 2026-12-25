import React, { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import { Modal } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { C } from './src/theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import * as SplashScreen from 'expo-splash-screen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { AuthProvider } from './src/context/AuthContext';
import ToastHost from './src/components/motion/ToastHost';
import { supabase } from './src/lib/supabase';
import { fetchAppUpdateConfig, getUpdateStatus, type UpdateStatus } from './src/lib/db/appUpdate';
import AppUpdateModal from './src/components/AppUpdateModal';
import TabNavigator from './src/navigation/TabNavigator';
import WorkoutFeedScreen from './src/screens/WorkoutFeedScreen';
import WorkoutAnalyticsScreen from './src/screens/WorkoutAnalyticsScreen';
import MachineRankingScreen   from './src/screens/MachineRankingScreen';
import MachineHistoryScreen   from './src/screens/MachineHistoryScreen';
import ResetPasswordScreen from './src/screens/auth/ResetPasswordScreen';
import OnboardingScreen from './src/screens/onboarding/OnboardingScreen';
import { initAnalytics, track } from './src/lib/analytics';
import { parseGymLink, type GymLinkTarget } from './src/lib/deepLink';
import GymDetailModal from './src/screens/flow/GymDetailModal';
import { perfStart, perfEnd } from './src/lib/perf';

const Stack = createNativeStackNavigator();

// 2026-12-18: 앱 시작 때 흰 화면이 잠깐 보이던 문제 — 화면이 그려지기 전 바탕을 앱 배경색(검정)으로
const NAV_THEME = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: C.bg, card: C.bg },
};
initAnalytics();

SplashScreen.preventAutoHideAsync();

// 2026-10-16: 모듈이 처음 평가되는 시점(JS 번들 로드 직후)을 콜드스타트
// 측정 시작점으로 잡는다 — 스플래시가 실제로 사라지는 시점까지의 총
// 소요시간을 보기 위함.
perfStart('App:coldstart_total');

export default function App() {
  React.useEffect(() => {
    track('app_open');
  }, []);

  const [showResetPassword, setShowResetPassword] = useState(false);
  // 2026-10-19 (F6-2a): 헬스장/머신 링크로 열린 대상 — 최상위 GymDetailModal로 표시
  const [linkTarget, setLinkTarget] = useState<GymLinkTarget | null>(null);
  const [appReady, setAppReady] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  // --- 업데이트 안내 팝업 (강제/권장) ---
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>('none');
  const [updateMessage, setUpdateMessage] = useState<string | undefined>(undefined);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  useEffect(() => {
    (async () => {
      perfStart('App:fetchAppUpdateConfig');
      const config = await fetchAppUpdateConfig();
      perfEnd('App:fetchAppUpdateConfig');
      if (!config) return; // 설정 없음/네트워크 오류 → 조용히 체크 스킵
      const currentVersion = Constants.expoConfig?.version ?? '0.0.0';
      setUpdateStatus(getUpdateStatus(currentVersion, config));
      setUpdateMessage(config.message);
    })();
  }, []);

  const [fontsLoadedRaw, fontError] = useFonts({
    'KCC-Ganpan':            require('./assets/fonts/kcc_ganpan.ttf'),
    'Mat Saleh':             require('./assets/fonts/mat_saleh.ttf'),
    'Matcha Cih':            require('./assets/fonts/matcha_cih.ttf'),
    'Quicksilver-Italic':    require('./assets/fonts/quicksilver_italic.ttf'),
    'SportypoReguler':       require('./assets/fonts/sportypo_reguler_demo.ttf'),
    'Stadium1956-Regular':   require('./assets/fonts/stadium1956_regular.otf'),
    'Vdevaca-Bold':          require('./assets/fonts/v_de_vacia_defharo.ttf'),
    'BlackwoodCastle':       require('./assets/fonts/blacc.ttf'),
    'BlackwoodCastleShadow': require('./assets/fonts/blaccs.ttf'),
    'CollegeBoy':            require('./assets/fonts/college_boy.otf'),
    'Flamer':                require('./assets/fonts/flamer.ttf'),
    'HeavyHeapRg-Regular':   require('./assets/fonts/heavy_heap_rg.otf'),
    'Honfleur-Heavy':        require('./assets/fonts/honfleur_heavy.otf'),
    'BasicFont':             require('./assets/fonts/basif.ttf'),
    'Abrakadaboom':          require('./assets/fonts/abrakadaboom.ttf'),
    'KERISKEDU_Line':        require('./assets/fonts/keriskedu_line.ttf'),
    'HeirofLightRegular':    require('./assets/fonts/heiroflightregular.ttf'),
    'BMkkubulimTTF-Regular': require('./assets/fonts/bmkkubulim.ttf'),
    'biergartenlt':          require('./assets/fonts/biergartenlt.ttf'),
    'BlackHanSans-Regular':  require('./assets/fonts/black_han_sans.ttf'),   // 2026-11-23 홈 연속 기록 단어 (OFL)
    'AlfaSlabOne':           require('./assets/fonts/alfa_slab_one.ttf'),    // 2026-12-04 오운완 F*CKING 레이아웃 (OFL)
    ...((() => {
      try {
        return { 'Oklahoma': require('./assets/fonts/oklahoma.ttf') };
      } catch {
        return {};
      }
    })()),
  });
  // 폰트를 못 불러와도 앱은 열리게 (기본 글꼴로 표시)
  const fontsLoaded = fontsLoadedRaw || !!fontError;

  useEffect(() => {
    const prepare = async () => {
      perfStart('App:onboarding_check');
      try {
        // AsyncStorage 읽기에 최대 3초 timeout 적용
        const val = await Promise.race([
          AsyncStorage.getItem('onboarding_completed'),
          new Promise<null>(resolve => setTimeout(() => resolve(null), 3000)),
        ]);
        setOnboardingDone(val === 'true');
      } catch {
        // 읽기 실패 시 온보딩 완료로 처리 (기존 유저 보호)
        setOnboardingDone(true);
      } finally {
        perfEnd('App:onboarding_check');
        // 최소 1초 스플래시 유지 보장
        perfStart('App:min_splash_wait');
        await new Promise(resolve => setTimeout(resolve, 1000));
        perfEnd('App:min_splash_wait');
        setAppReady(true);
        // 2026-12-18: 스플래시는 여기서 바로 숨기지 않고, 폰트까지 준비돼 첫 화면을 그릴 때 숨긴다(아래 effect).
        // 예전엔 폰트가 늦으면 스플래시가 사라진 뒤 빈(흰) 화면이 잠깐 보였음
      }
    };
    prepare();
  }, []);

  // 2026-10-16: appReady/onboardingDone/fontsLoaded 셋 다 갖춰져 실제로
  // 스플래시가 사라지는(아래 return null 가드를 벗어나는) 시점에 콜드스타트
  // 총 소요시간을 1회만 찍는다.
  const coldstartLogged = React.useRef(false);
  // 2026-12-18: 앱이 실제로 그려질 준비가 다 됐을 때 스플래시를 숨긴다
  useEffect(() => {
    if (appReady && onboardingDone !== null && fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appReady, onboardingDone, fontsLoaded]);

  useEffect(() => {
    if (coldstartLogged.current) return;
    if (appReady && onboardingDone !== null && fontsLoaded) {
      coldstartLogged.current = true;
      perfEnd('App:coldstart_total');
    }
  }, [appReady, onboardingDone, fontsLoaded]);

  useEffect(() => {
    // 앱이 열려있는 상태에서 딥링크 수신
    const subscription = Linking.addEventListener('url', handleDeepLink);

    // 앱이 종료된 상태에서 딥링크로 열린 경우
    Linking.getInitialURL().then(url => {
      if (url) handleDeepLink({ url });
    });

    return () => subscription.remove();
  }, []);

  async function handleDeepLink({ url }: { url: string }) {
    if (!url) return;

    // 헬스장/머신 링크: https://gympick.app/gym/{id}[#machine={id}], gympick://gym/{id}
    const target = parseGymLink(url);
    if (target) {
      track('open_gym_link', { gym_id: target.gymId, has_machine: !!target.machineId });
      setLinkTarget(target);
      return;
    }

    // gympick://reset-password?... 형태 처리
    if (!url.includes('reset-password')) return;

    // URL에서 토큰 파싱
    // Supabase가 보내는 링크: gympick://reset-password#access_token=...&refresh_token=...
    const hashPart = url.split('#')[1] ?? url.split('?')[1] ?? '';
    const params = new URLSearchParams(hashPart);

    const accessToken  = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (accessToken && refreshToken) {
      // Supabase 세션 설정
      const { error } = await supabase.auth.setSession({
        access_token:  accessToken,
        refresh_token: refreshToken,
      });

      if (!error) {
        setShowResetPassword(true);
      }
    }
  }

  if (!appReady || onboardingDone === null || !fontsLoaded) return null;

  return (
    <AuthProvider>
      <SafeAreaProvider>
        <NavigationContainer theme={NAV_THEME}>
          <Stack.Navigator screenOptions={{ headerShown: false, gestureEnabled: false }}>
            {!onboardingDone ? (
              <Stack.Screen name="Onboarding" component={OnboardingScreen} />
            ) : null}
            <Stack.Screen name="Main"              component={TabNavigator}            options={{ gestureEnabled: false }} />
            {/* 2026-12-18: 홈 맨 아래에서 더 끌어올려 들어오면(params.from === 'bottom') 아래에서 위로 올라옴. 닫기는 기존처럼 왼쪽→오른쪽으로 쓸기.
                그 외 진입(사진 탭·더보기 버튼 등)은 기존처럼 오른쪽에서 */}
            <Stack.Screen
              name="WorkoutFeed"
              component={WorkoutFeedScreen}
              options={({ route }) => ((route.params as { from?: string } | undefined)?.from === 'bottom'
                ? { animation: 'slide_from_bottom', gestureEnabled: true, fullScreenGestureEnabled: true }
                : { gestureEnabled: true, fullScreenGestureEnabled: true })}
            />
            <Stack.Screen name="WorkoutAnalytics" component={WorkoutAnalyticsScreen}  options={{ gestureEnabled: true, fullScreenGestureEnabled: true }} />
            <Stack.Screen name="MachineRanking"   component={MachineRankingScreen}    options={{ gestureEnabled: true, fullScreenGestureEnabled: true }} />
            <Stack.Screen name="MachineHistory"   component={MachineHistoryScreen}    options={{ gestureEnabled: true, fullScreenGestureEnabled: true }} />
          </Stack.Navigator>

          {/* 헬스장/머신 링크로 열기 (F6-2a) — GymDetailModal이 useNavigation을 쓰므로 NavigationContainer 안에 둔다 */}
          <GymDetailModal
            visible={!!linkTarget}
            gymId={linkTarget?.gymId ?? null}
            initialMachineId={linkTarget?.machineId}
            onClose={() => setLinkTarget(null)}
          />
        </NavigationContainer>

        {/* 비밀번호 재설정 화면 (딥링크로 진입 시) */}
        <Modal
          visible={showResetPassword}
          animationType="slide"
          onRequestClose={() => setShowResetPassword(false)}
        >
          <ResetPasswordScreen
            onComplete={() => {
              setShowResetPassword(false);
              // 로그아웃 처리 (새 비밀번호로 다시 로그인 유도)
              supabase.auth.signOut();
            }}
          />
        </Modal>

        <AppUpdateModal
          visible={updateStatus === 'required' || (updateStatus === 'recommended' && !updateDismissed)}
          required={updateStatus === 'required'}
          message={updateMessage}
          onDismiss={() => setUpdateDismissed(true)}
        />

        {/* 2026-12-15: 앱 화면용 토스트 (모달 안에서는 모달 자체 ToastHost가 보여줌) */}
        <ToastHost />
        <StatusBar style="light" />
      </SafeAreaProvider>
    </AuthProvider>
  );
}
