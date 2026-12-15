// 2026-12-15: 오운완 피드 첫 로딩 자리표시 (2열 카드 6개)
import React from 'react';
import { View } from 'react-native';
import { SkeletonBlock } from '../motion/Skeleton';

export default function FeedSkeleton({ cardW, gap, pad }: { cardW: number; gap: number; pad: number }) {
  const h = Math.round(cardW * 1.6);
  return (
    <View style={{ paddingTop: 8, paddingHorizontal: pad, flexDirection: 'row', flexWrap: 'wrap', gap }} accessibilityLabel="불러오는 중">
      {Array.from({ length: 6 }).map((_, i) => (
        <View key={i} style={{ width: cardW, gap: 8 }}>
          <SkeletonBlock style={{ width: cardW, height: h }} />
          <SkeletonBlock style={{ width: cardW * 0.6, height: 12, borderRadius: 6 }} />
        </View>
      ))}
    </View>
  );
}
