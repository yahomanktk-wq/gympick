import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { C, R, T } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { geocodeAddress } from '../../lib/geocoding';
import { uploadManagerDoc } from '../../lib/managerDocStorage';

interface Props {
  visible: boolean;
  userId: string;
  onClose: () => void;
}

type Step = 'form' | 'complete';

export default function ManagerRequestModal({ visible, userId, onClose }: Props) {
  const { user } = useAuth();
  const [step,     setStep]     = useState<Step>('form');
  const [gymName,  setGymName]  = useState('');
  const [location, setLocation] = useState('');
  const [phone,    setPhone]    = useState('');
  const [message,  setMessage]  = useState('');
  const [loading,  setLoading]  = useState(false);
  const [blockReason,  setBlockReason]  = useState<'managed' | 'pending' | null>(null);
  const [blockGymName, setBlockGymName] = useState('');
  const [docLocalUri, setDocLocalUri] = useState<string | null>(null);
  const [docPath,      setDocPath]     = useState<string | null>(null);
  const [docUploading, setDocUploading] = useState(false);

  useEffect(() => {
    if (!visible || !userId) return;
    let cancelled = false;
    (async () => {
      try {
        const { supabase } = await import('../../lib/supabase');
        const [{ data: managedGym }, { data: pending }] = await Promise.all([
          supabase.from('gyms').select('id, name').eq('manager_id', userId).maybeSingle(),
          supabase.from('manager_requests').select('id').eq('user_id', userId).eq('status', 'pending').maybeSingle(),
        ]);
        if (cancelled) return;
        if (managedGym) {
          setBlockReason('managed');
          setBlockGymName((managedGym as any).name ?? '');
        } else if (pending) {
          setBlockReason('pending');
          setBlockGymName('');
        } else {
          setBlockReason(null);
          setBlockGymName('');
        }
      } catch { /* 제출 시점 체크가 실제 gate */ }
    })();
    return () => { cancelled = true; };
  }, [visible, userId]);

  function handleClose() {
    setStep('form');
    setGymName('');
    setLocation('');
    setPhone('');
    setMessage('');
    setLoading(false);
    setBlockReason(null);
    setBlockGymName('');
    setDocLocalUri(null);
    setDocPath(null);
    setDocUploading(false);
    onClose();
  }

  function pickDocument() {
    Alert.alert('인증 서류 첨부', '사업자등록증 또는 재직증명서 사진을 선택하세요', [
      { text: '취소', style: 'cancel' },
      {
        text: '카메라로 찍기', onPress: async () => {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== 'granted') { Alert.alert('권한 필요', '카메라 접근 권한이 필요합니다.'); return; }
          const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.85 });
          if (!result.canceled && result.assets[0]) await handleDocPicked(result.assets[0].uri);
        },
      },
      {
        text: '앨범에서 선택', onPress: async () => {
          let result: ImagePicker.ImagePickerResult;
          try {
            result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.85 });
          } catch {
            Alert.alert('권한 필요', '사진 라이브러리 접근 권한이 필요합니다.');
            return;
          }
          if (!result.canceled && result.assets[0]) await handleDocPicked(result.assets[0].uri);
        },
      },
    ]);
  }

  async function handleDocPicked(uri: string) {
    setDocLocalUri(uri);
    setDocUploading(true);
    const path = await uploadManagerDoc(uri, userId);
    setDocUploading(false);
    if (!path) {
      Alert.alert('업로드 실패', '서류 업로드에 실패했어요. 잠시 후 다시 시도해주세요.');
      setDocLocalUri(null);
      return;
    }
    setDocPath(path);
  }

  function removeDocument() {
    setDocLocalUri(null);
    setDocPath(null);
  }

  async function handleSubmit() {
    if (!gymName.trim() || !location.trim()) return;
    if (!docPath) {
      Alert.alert('서류 사진을 첨부해주세요.', '사업자등록증 또는 재직증명서 사진을 첨부한 후 신청할 수 있어요.');
      return;
    }
    setLoading(true);
    const coords = await geocodeAddress(location.trim());
    if (!coords) {
      setLoading(false);
      Alert.alert(
        '주소를 확인해주세요',
        `"${location.trim()}" 주소를 찾을 수 없어요.\n\n도로명 주소나 지번 주소를 정확하게 입력해주세요.\n예) 서울 강남구 테헤란로 152`,
        [{ text: '확인', style: 'default' }],
      );
      return;
    }
    try {
      const { supabase } = await import('../../lib/supabase');

      // 이미 pending 상태인 신청이 있는지 확인
      const { data: existing } = await supabase
        .from('manager_requests')
        .select('id')
        .eq('user_id', userId)
        .eq('status', 'pending')
        .maybeSingle();

      if (existing) {
        setLoading(false);
        const { Alert } = await import('react-native');
        Alert.alert(
          '신청 진행 중',
          '이미 매니저 신청이 접수되어 있어요.\n승인 또는 거절 후 다시 신청할 수 있어요.'
        );
        return;
      }

      // 이미 매니저 계정인지 확인 (gyms 테이블에 manager_id로 연결된 헬스장 있는지)
      const { data: managedGym } = await supabase
        .from('gyms')
        .select('id, name')
        .eq('manager_id', userId)
        .maybeSingle();

      if (managedGym) {
        setLoading(false);
        const { Alert } = await import('react-native');
        Alert.alert(
          '이미 관리 중인 헬스장이 있어요',
          `현재 ${managedGym.name} 헬스장을 관리 중이에요.\n매니저는 하나의 헬스장만 관리할 수 있어요.`
        );
        return;
      }

      // Supabase manager_requests 테이블에 저장
      const { error } = await supabase.from('manager_requests').insert({
        user_id:            userId,
        gym_name:           gymName.trim(),
        location:           location.trim(),
        phone:              phone.trim(),
        message:            message.trim(),
        status:             'pending',
        document_photo_url: docPath,
      });

      if (error) {
        console.warn('[ManagerRequestModal] Supabase 저장 실패:', error.message);
      }

      setStep('complete');
    } catch (e: any) {
      console.warn('[ManagerRequestModal] 오류:', e.message);
      setStep('complete');
    } finally {
      setLoading(false);
    }
  }

  const canSubmit = gymName.trim().length > 0 && location.trim().length > 0 && !!docPath && !loading && !blockReason && !docUploading;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={handleClose}>
      <SafeAreaView style={s.safe}>
        {/* Header */}
        <View style={s.header}>
          <TouchableOpacity style={s.headerBtn} onPress={handleClose} activeOpacity={0.7}>
            <Ionicons name="close" size={20} color={C.text} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>헬스장 매니저 신청</Text>
          <View style={s.headerBtn} />
        </View>

        {step === 'complete' ? (
          /* ── Complete screen ── */
          <View style={s.completeWrap}>
            <View style={s.completeIcon}>
              <Ionicons name="checkmark-circle" size={72} color={C.accent} />
            </View>
            <Text style={s.completeTitle}>신청이 완료되었습니다!</Text>
            <Text style={s.completeBody}>1~2 영업일 내 검토 후 안내드리겠습니다.</Text>
            <Text style={s.completeSub}>승인 후 헬스장 관리 기능이 활성화됩니다.</Text>
            <TouchableOpacity style={s.completeBtn} onPress={handleClose} activeOpacity={0.85}>
              <Text style={s.completeBtnText}>확인</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* ── Form ── */
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={s.scroll}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={s.desc}>
                매니저 신청을 위한 참고 정보입니다. 승인 후 매니저 대시보드에서 헬스장을 직접 등록할 수 있어요.
              </Text>

              <View style={s.benefitsCard}>
                <Text style={s.benefitsTitle}>매니저가 되면 이런 걸 할 수 있어요</Text>
                {[
                  { icon: 'business-outline' as const,     text: '헬스장 정보 직접 관리 (주소 · 운영시간 · 전화번호)' },
                  { icon: 'barbell-outline' as const,       text: '보유 머신 직접 관리 (없는 브랜드는 신규 등록도 가능)' },
                  { icon: 'megaphone-outline' as const,     text: '추천 루틴 · 공지사항 · 회원 요청사항 관리' },
                  { icon: 'stats-chart-outline' as const,   text: '머신별 이용 통계 확인' },
                  { icon: 'image-outline' as const,         text: '헬스장 사진 등록' },
                  { icon: 'globe-outline' as const,         text: '보유 머신 웹페이지 기능 사용 (매니저 연결 헬스장 전용)' },
                ].map((item, i) => (
                  <View key={i} style={s.benefitRow}>
                    <Ionicons name={item.icon} size={15} color={C.accent} style={s.benefitIcon} />
                    <Text style={s.benefitText}>{item.text}</Text>
                  </View>
                ))}
              </View>

              <View style={s.warnCard}>
                <Ionicons name="warning" size={14} color="#f4a623" />
                <Text style={s.warnText}>
                  가품 머신을 등록할 경우 계정 제재/헬스장 노출 제한이 있을 수 있어요.
                </Text>
              </View>

              {blockReason && (
                <View style={s.blockBanner}>
                  <Ionicons name="warning" size={14} color="#f4a623" />
                  <Text style={s.blockBannerText}>
                    {blockReason === 'managed'
                      ? `이미 ${blockGymName} 헬스장을 관리 중이에요. 매니저는 하나의 헬스장만 관리할 수 있어요.`
                      : '이미 검토 대기 중인 신청이 있어요. 처리 완료 후 재신청해주세요.'}
                  </Text>
                </View>
              )}

              <Text style={s.fieldLabel}>헬스장 이름 <Text style={s.required}>*</Text></Text>
              <TextInput
                style={s.input}
                value={gymName}
                onChangeText={v => setGymName(v)}
                placeholder="예: IronHub Fitness 강남점"
                placeholderTextColor={C.textDim}
                autoCorrect={false}
                autoCapitalize="none"
                spellCheck={false}
              />

              <Text style={s.fieldLabel}>위치 <Text style={s.required}>*</Text></Text>
              <TextInput
                style={s.input}
                value={location}
                onChangeText={v => setLocation(v)}
                placeholder="예: 서울 강남구 테헤란로 123"
                placeholderTextColor={C.textDim}
                autoCorrect={false}
                autoCapitalize="none"
                spellCheck={false}
              />

              <Text style={s.fieldLabel}>전화번호</Text>
              <TextInput
                style={s.input}
                value={phone}
                onChangeText={v => setPhone(v)}
                placeholder="예: 02-1234-5678"
                placeholderTextColor={C.textDim}
                keyboardType="phone-pad"
                autoCorrect={false}
                spellCheck={false}
              />

              <Text style={s.fieldLabel}>추가 메시지</Text>
              <TextInput
                style={[s.input, s.inputMulti]}
                value={message}
                onChangeText={v => setMessage(v)}
                placeholder="운영 중인 헬스장에 대해 자유롭게 적어주세요."
                placeholderTextColor={C.textDim}
                multiline
                numberOfLines={4}
                autoCorrect={false}
                autoCapitalize="none"
                spellCheck={false}
                textAlignVertical="top"
              />

              <Text style={s.fieldLabel}>인증 서류 <Text style={s.required}>*</Text></Text>
              {docLocalUri ? (
                <View style={s.docPreviewWrap}>
                  <Image source={{ uri: docLocalUri }} style={s.docPreviewImg} resizeMode="cover" />
                  {docUploading ? (
                    <View style={s.docUploadingOverlay}>
                      <ActivityIndicator color="#fff" />
                    </View>
                  ) : (
                    <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} style={s.docRemoveBtn} onPress={removeDocument} activeOpacity={0.8}>
                      <Ionicons name="close" size={16} color="#fff" />
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                <TouchableOpacity style={s.docAttachBtn} onPress={pickDocument} activeOpacity={0.8}>
                  <Ionicons name="document-attach-outline" size={18} color={C.textSub} />
                  <Text style={s.docAttachBtnText}>사업자등록증 · 재직증명서 사진 첨부</Text>
                </TouchableOpacity>
              )}
              <View style={s.noteCard}>
                <Ionicons name="information-circle-outline" size={14} color={C.textDim} />
                <Text style={s.noteText}>
                  본인 확인을 위해 사업자등록증 또는 재직증명서 사진 첨부가 필요해요.{'\n'}
                  신청 내용은 GymPick 관리팀이 검토하며, 승인 시 앱 내 알림으로 안내드립니다.
                </Text>
              </View>

              <View style={{ height: 32 }} />
            </ScrollView>

            <View style={s.ctaBar}>
              <TouchableOpacity
                style={[s.submitBtn, !canSubmit && s.submitBtnDisabled]}
                onPress={handleSubmit}
                activeOpacity={0.85}
                disabled={!canSubmit}
              >
                <Text style={[s.submitBtnText, !canSubmit && s.submitBtnTextDisabled]}>
                  {loading ? '신청 중...' : '매니저 신청하기'}
                </Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </Modal>
  );
}

const s = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: C.bg },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 8, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: C.border,
  },
  headerBtn:   { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', ...T.section, color: C.text },

  scroll: { padding: 20, paddingBottom: 16 },

  desc: {
    fontSize: 13, color: C.textSub, lineHeight: 20,
    marginBottom: 24,
  },

  fieldLabel: {
    fontSize: 12, fontWeight: '700', color: C.textSub,
    letterSpacing: 0.8, textTransform: 'uppercase',
    marginBottom: 8, marginTop: 4,
  },
  required: { color: C.accent },

  input: {
    backgroundColor: C.surface,
    borderRadius: R.inner,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: C.text,
    fontSize: 15,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  inputMulti: {
    minHeight: 110,
    paddingTop: 14,
  },

  blockBanner: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#2a2000',
    borderRadius: R.inner,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#5a3d00',
  },
  blockBannerText: { flex: 1, fontSize: 13, color: '#f4a623', lineHeight: 18 },

  benefitsCard: {
    backgroundColor: C.surface,
    borderRadius: R.inner,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  benefitsTitle: {
    fontSize: 13, fontWeight: '800', color: C.text,
    marginBottom: 12,
  },
  benefitRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    gap: 8, marginBottom: 8,
  },
  benefitIcon: { marginTop: 1 },
  benefitText: { flex: 1, fontSize: 13, color: C.textSub, lineHeight: 19 },

  warnCard: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#2a2000',
    borderRadius: R.inner,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#5a3d00',
  },
  warnText: { flex: 1, fontSize: 12, color: '#f4a623', lineHeight: 18 },

  noteCard: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: C.surface,
    borderRadius: R.inner,
    padding: 14,
    marginTop: 4,
  },
  noteText: { flex: 1, fontSize: 12, color: C.textSub, lineHeight: 18 },

  docAttachBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.surface,
    borderRadius: R.inner,
    borderWidth: 1,
    borderColor: C.border,
    borderStyle: 'dashed',
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 16,
  },
  docAttachBtnText: { fontSize: 13, color: C.textSub, fontWeight: '600' },
  docPreviewWrap: {
    position: 'relative',
    marginBottom: 16,
  },
  docPreviewImg: {
    width: '100%',
    height: 180,
    borderRadius: R.inner,
    backgroundColor: C.surface,
  },
  docUploadingOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: R.inner,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docRemoveBtn: {
    position: 'absolute',
    top: 8, right: 8,
    width: 28, height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  ctaBar: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: C.border,
    backgroundColor: C.bg,
  },
  submitBtn: {
    backgroundColor: C.accent,
    borderRadius: R.btn,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitBtnDisabled: { backgroundColor: C.surfaceHigh },
  submitBtnText:         { fontSize: 16, fontWeight: '800', color: C.bg },
  submitBtnTextDisabled: { color: C.textDim },

  // Complete screen
  completeWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 32,
  },
  completeIcon:  { marginBottom: 20 },
  completeTitle: { ...T.title, color: C.text, textAlign: 'center', marginBottom: 12 },
  completeBody:  { fontSize: 15, color: C.textSub, textAlign: 'center', lineHeight: 22, marginBottom: 6 },
  completeSub:   { fontSize: 13, color: C.textSub, textAlign: 'center', marginBottom: 40 },
  completeBtn: {
    backgroundColor: C.accent,
    borderRadius: R.btn,
    paddingVertical: 14,
    paddingHorizontal: 48,
  },
  completeBtnText: { fontSize: 16, fontWeight: '800', color: C.bg },
});
