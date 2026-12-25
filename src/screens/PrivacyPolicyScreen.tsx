import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, R, T } from '../theme';

interface Props {
  onClose: () => void;
}

interface Section {
  title: string;
  items: string[];
}

const SECTIONS: Section[] = [
  {
    title: '1. 수집하는 개인정보',
    items: [
      '이름, 이메일 주소 (회원가입 시)',
      '닉네임, 프로필 사진 (닉네임은 가입 시 자동으로 만들어지며 프로필에서 바꿀 수 있습니다)',
      '운동 기록 데이터 (운동일지 작성 시)',
      '체중·키 (선택 — 오운완 인증샷의 \'표시할 정보\'에서 체중·키를 켜고 직접 입력한 경우에만 그 운동일지와 함께 저장됩니다)',
      '위치 정보 (주변 헬스장 검색 시, 앱 사용 중에만 수집)',
      '기기 정보 (앱 운영 및 오류 수정 목적)',
      '트레이너 신청 시: 실명, 한 줄 소개',
      'PT 상담 신청 시: 상담 내용, 연락처 (선택, 동의한 경우에만)',
    ],
  },
  {
    title: '2. 개인정보 수집 및 이용 목적',
    items: [
      '회원 서비스 제공 및 관리',
      '주변 헬스장 검색 기능 제공',
      '운동 기록 저장 및 분석',
      '오운완 인증샷에 체중·키 표시 (사용자가 켠 경우에만)',
      '서비스 개선 및 오류 수정',
      '헬스장 회원·트레이너 확인 및 PT 상담 연결',
    ],
  },
  {
    title: '3. 개인정보 보유 및 이용 기간',
    items: [
      '회원 탈퇴 시까지 보유',
      'PT 상담 연락처: 상담 완료·취소 후 90일이 지나면 삭제',
      '관련 법령에 따라 일정 기간 보관이 필요한 경우 해당 기간 동안 보관',
    ],
  },
  {
    title: '4. 개인정보의 제3자 제공',
    items: [
      '짐픽은 아래 5항(헬스장 운영자 제공)을 제외하고 사용자의 개인정보를 제3자에게 제공하지 않습니다.',
      '단, 법령에 의거하거나 수사기관의 요청이 있는 경우는 예외입니다.',
    ],
  },
  {
    title: '5. 헬스장 운영자(관장님·트레이너)에게 제공되는 정보',
    items: [
      '헬스장 회원 가입(QR·초대 코드·가입 신청) 시: 닉네임, 짐픽 가입 시 입력한 이름, 가입일 → 해당 헬스장 관장님',
      '트레이너 신청 시: 닉네임, 실명, 한 줄 소개 → 해당 헬스장 관장님 (승인되면 실명과 소개는 헬스장 상세의 트레이너 목록에 공개됩니다)',
      'PT 상담 신청 시: 닉네임, 상담 내용, 연락처(선택) → 지정한 트레이너와 해당 헬스장 관장님',
      '제공 목적: 회원·트레이너 확인, PT 상담 응대',
      '보유 기간: 회원 탈퇴·헬스장 탈퇴·트레이너 해제 시까지 (PT 상담 연락처는 상담 종료 후 90일)',
      '연락처 제공은 동의한 경우에만 이루어지며, 동의하지 않아도 앱 안 대화로 상담할 수 있습니다.',
    ],
  },
  {
    title: '6. 다른 사용자에게 공개되는 정보',
    items: [
      '닉네임과 프로필 사진: 오운완·댓글·Q&A·후기와 내 운동일지 화면에 표시됩니다.',
      '오운완 사진과 운동 기록: 오운완마다 고른 공개 범위(전체 공개 / 우리 헬스장만 / 나만 보기)에 맞게 다른 사용자에게 보입니다.',
      '체중·키: 내가 표시를 켠 오운완 인증샷에만 들어가며, 그 오운완의 공개 범위를 따릅니다. 표시를 끄면 인증샷에 나타나지 않습니다.',
      '내 운동일지: 다른 사용자가 내 닉네임을 누르면 공개 범위에 맞는 오운완을 날짜별로 볼 수 있습니다.',
      '공유 링크: 내가 운동일지 공유 링크를 만들면, 링크를 받은 사람은 앱 없이도 웹에서 전체 공개 오운완을 볼 수 있습니다.',
      '프로필 > 내 기록 모두 숨기기를 켜면 내 운동일지와 모든 오운완이 나에게만 보입니다. (끄면 각 오운완의 공개 범위대로 다시 보입니다)',
      '가입 시 입력한 이름(실명)은 다른 사용자에게 공개되지 않습니다. (헬스장 운영자 제공은 5항, 트레이너 실명은 본인이 트레이너를 신청한 경우에만 공개)',
    ],
  },
  {
    title: '7. 위치정보 이용',
    items: [
      '위치 정보는 주변 헬스장 검색 목적으로만 사용됩니다.',
      '백그라운드에서 위치 정보를 수집하지 않습니다.',
      '앱 사용 중(포그라운드)에만 위치 정보에 접근합니다.',
    ],
  },
  {
    title: '8. 사용자의 권리',
    items: [
      '개인정보 열람, 수정, 삭제를 요청할 수 있습니다.',
      '문의: gympick.official@gmail.com',
    ],
  },
  {
    title: '9. 개인정보처리방침 변경',
    items: [
      '본 방침은 2026년 12월 22일부터 적용됩니다. (이전 버전: 2026년 11월 17일, 2026년 11월 9일, 2026년 3월 20일)',
      '변경 시 앱 내 공지를 통해 안내드립니다.',
    ],
  },
];

export default function PrivacyPolicyScreen({ onClose }: Props) {
  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }} style={s.backBtn} onPress={onClose} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>개인정보처리방침</Text>
        <View style={s.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        <Text style={s.intro}>
          GymPick(이하 "짐픽")은 사용자의 개인정보를 소중히 여기며, 관련 법령에 따라 안전하게 처리합니다.
        </Text>

        {SECTIONS.map((section) => (
          <View key={section.title} style={s.card}>
            <Text style={s.sectionTitle}>{section.title}</Text>
            {section.items.map((item, i) => (
              <View key={i} style={s.itemRow}>
                <Text style={s.bullet}>•</Text>
                <Text style={s.itemText}>{item}</Text>
              </View>
            ))}
          </View>
        ))}

        {/* Company info */}
        <View style={s.infoCard}>
          <Text style={s.infoLabel}>회사명</Text>
          <Text style={s.infoValue}>GymPick</Text>
          <View style={s.infoDivider} />
          <Text style={s.infoLabel}>이메일</Text>
          <Text style={s.infoValue}>gympick.official@gmail.com</Text>
        </View>

        <Text style={s.lastUpdated}>최종 수정일: 2026년 12월 22일</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: C.bg },
  scroll: { paddingHorizontal: 16, paddingBottom: 48 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -0.3,
  },
  headerSpacer: { width: 40 },

  intro: {
    fontSize: 14,
    color: C.textSub,
    lineHeight: 22,
    marginTop: 20,
    marginBottom: 16,
  },

  card: {
    backgroundColor: C.surface,
    borderRadius: R.card,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: C.text,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  itemRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  bullet: {
    fontSize: 13,
    color: C.accent,
    lineHeight: 20,
    fontWeight: '700',
  },
  itemText: {
    flex: 1,
    fontSize: 13,
    color: C.textSub,
    lineHeight: 20,
  },

  infoCard: {
    backgroundColor: C.surface,
    borderRadius: R.card,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: C.textSub,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: C.text,
  },
  infoDivider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 12,
  },

  lastUpdated: {
    fontSize: 12,
    color: C.textSub,
    textAlign: 'center',
    marginBottom: 16,
  },
});
