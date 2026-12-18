import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as AppleAuthentication from 'expo-apple-authentication';
import { C, R } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { useShake } from '../../components/motion/useShake';
import { FadeIn } from '../../components/motion/Skeleton';

interface Props {
  onSignUp:         () => void;
  onForgotPassword: () => void;
}

export default function SignInScreen({ onSignUp, onForgotPassword }: Props) {
  const { signIn, signInGoogle, signInApple } = useAuth();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState<string | null>(null);
  // 2026-12-15: 로그인 실패·빈 입력이면 입력칸을 좌우로 흔들고 빨간 테두리
  const { shakeStyle, shake } = useShake();
  const [loading,  setLoading]  = useState(false);

  async function handleGoogleSignIn() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    const { error } = await signInGoogle();
    setLoading(false);
    if (error) Alert.alert('로그인 실패', error);
  }

  async function handleAppleSignIn() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    const { error } = await signInApple();
    setLoading(false);
    if (error && error !== 'Apple 로그인이 취소되었습니다.') {
      Alert.alert('로그인 실패', error);
    }
  }

  async function handleSignIn() {
    setError(null);
    const e = email.trim();
    if (!e || !password) {
      setError('이메일과 비밀번호를 입력해주세요.');
      shake();
      return;
    }
    setLoading(true);
    const result = await signIn(e, password);
    setLoading(false);
    if (result.error) { setError(result.error); shake(); }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Logo / icon */}
        <View style={s.iconRing}>
          <Ionicons name="barbell" size={32} color={C.accent} />
        </View>

        <Text style={s.title}>로그인</Text>
        <Text style={s.sub}>
          운동을 기록하고, 진행 상황을 추적하고,{'\n'}즐겨찾기를 저장하세요.
        </Text>

        {/* Fields */}
        <Animated.View style={[s.fields, { borderColor: error ? C.danger : 'transparent' }, shakeStyle]}>
          <TextInput
            style={s.input}
            placeholder="이메일"
            placeholderTextColor={C.textDim}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            returnKeyType="next"
          />
          <View style={s.divider} />
          <TextInput
            style={s.input}
            placeholder="비밀번호"
            placeholderTextColor={C.textDim}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            returnKeyType="done"
            onSubmitEditing={handleSignIn}
          />
        </Animated.View>

        {/* 비밀번호 재설정 링크 */}
        <TouchableOpacity
          style={{ alignSelf: 'flex-end', marginBottom: 8, marginTop: 4 }}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onForgotPassword(); }}
          activeOpacity={0.7}
        >
          <Text style={{ fontSize: 13, color: C.accent, fontWeight: '600' }}>
            비밀번호를 잊으셨나요?
          </Text>
        </TouchableOpacity>

        {/* Error */}
        {error && (
          // 2026-12-15: 감싸는 뷰도 가로로 늘려야 문구 칸(flex:1) 너비가 0이 되지 않음
          <FadeIn key={error} duration={280} style={{ alignSelf: 'stretch' }}>
            <View style={s.errorBox}>
              <Ionicons name="alert-circle-outline" size={15} color="#ff6b6b" />
              <Text style={s.errorText}>{error}</Text>
            </View>
          </FadeIn>
        )}

        {/* Sign In button */}
        <TouchableOpacity
          style={[s.btn, loading && s.btnDisabled]}
          activeOpacity={0.85}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); handleSignIn(); }}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={C.bg} />
            : <Text style={s.btnText}>로그인</Text>
          }
        </TouchableOpacity>

        {/* Create account */}
        <TouchableOpacity style={s.secondaryBtn} activeOpacity={0.7} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onSignUp(); }}>
          <Text style={s.secondaryText}>계정 만들기</Text>
        </TouchableOpacity>

        {/* 구분선 */}
        <View style={s.dividerRow}>
          <View style={s.dividerLine} />
          <Text style={s.dividerText}>또는</Text>
          <View style={s.dividerLine} />
        </View>

        {/* Google 로그인 */}
        <TouchableOpacity
          style={s.socialBtn}
          onPress={handleGoogleSignIn}
          activeOpacity={0.85}
          disabled={loading}
        >
          <View style={s.socialBtnInner}>
            <Text style={s.socialBtnIcon}>G</Text>
            <Text style={s.socialBtnText}>Google로 계속하기</Text>
          </View>
        </TouchableOpacity>

        {/* Apple 로그인 (iOS만) */}
        {Platform.OS === 'ios' && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={12}
            style={s.appleBtn}
            onPress={handleAppleSignIn}
          />
        )}

        <Text style={s.footer}>
          로그인 없이 헬스장과 머신을 탐색할 수 있어요.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 48,
  },

  iconRing: {
    width:           72,
    height:          72,
    borderRadius:    36,
    backgroundColor: C.accentBg,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    24,
  },

  title: { fontSize: 24, fontWeight: '900', color: C.text, letterSpacing: -0.5, marginBottom: 8, textAlign: 'center' },
  sub:   { fontSize: 14, color: C.textSub, textAlign: 'center', lineHeight: 21, marginBottom: 32 },

  fields: {
    alignSelf: 'stretch',
    backgroundColor: C.surface,
    borderRadius: R.card,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,          // 2026-12-15: 에러 때 빨간 테두리 (평소 투명)
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 15,
    color: C.text,
    fontWeight: '500',
  },
  divider: { height: 1, backgroundColor: C.border },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'stretch',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  errorText: { fontSize: 13, color: '#ff6b6b', fontWeight: '600', flex: 1 },

  btn: {
    alignSelf: 'stretch',
    backgroundColor: C.accent,
    borderRadius: R.btn,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontSize: 15, fontWeight: '800', color: C.bg },

  secondaryBtn: {
    alignSelf: 'stretch',
    borderRadius: R.btn,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: C.border,
    marginBottom: 24,
  },
  secondaryText: { fontSize: 15, fontWeight: '700', color: C.text },

  footer: { fontSize: 12, color: C.textSub, textAlign: 'center', lineHeight: 18 },

  dividerRow: {
    flexDirection: 'row', alignItems: 'center',
    alignSelf: 'stretch', marginVertical: 20, gap: 12,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: C.border },
  dividerText: { fontSize: 12, color: C.textSub, fontWeight: '600' },

  socialBtn: {
    alignSelf: 'stretch',
    backgroundColor: C.surface,
    borderRadius: R.btn,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 14,
    marginBottom: 12,
  },
  socialBtnInner: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 10,
  },
  socialBtnIcon: { fontSize: 16, fontWeight: '900', color: '#4285F4' },
  socialBtnText: { fontSize: 15, fontWeight: '700', color: C.text },

  appleBtn: { alignSelf: 'stretch', height: 50, marginBottom: 12 },
});
