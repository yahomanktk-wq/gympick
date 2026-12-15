// 2026-12-15: 운동일지 첫 로딩 자리표시 (통계 3칸 + 주간 그리드 + 기록 행)
import React from 'react';
import { View } from 'react-native';
import { R } from '../../theme';
import { SkeletonBlock } from '../motion/Skeleton';

export default function JournalSkeleton() {
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 16 }} accessibilityLabel="불러오는 중">
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {[0, 1, 2].map(i => (
          <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <SkeletonBlock style={{ width: 44, height: 26, borderRadius: 8 }} />
            <SkeletonBlock style={{ width: 32, height: 10, borderRadius: 5 }} />
          </View>
        ))}
      </View>
      <SkeletonBlock style={{ height: 180, borderRadius: R.card }} />
      {[0, 1, 2].map(i => (
        <SkeletonBlock key={i} style={{ height: 64, borderRadius: R.inner }} />
      ))}
    </View>
  );
}
