// 2026-12-02: 작은 머신 이미지 썸네일
//
// 루틴 선택 > 이전 운동일지 참고 카드에서 머신명 텍스트 대신 쓰는 정사각형 썸네일.
//  - 이미지는 MachineCard와 같은 getMachineImageUrl(machineId)로 스토리지 원본을 불러온다
//    (같은 URL이라 캐시가 공유된다)
//  - 저작권 미승인 브랜드는 MachineCard처럼 어둡게 가리고 자물쇠만 표시한다
//  - 이미지 로드 실패 시 회색 placeholder(바벨 아이콘)를 보여준다

import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { getMachineImageUrl } from '../lib/machineImageUrl';
import { getBrandCopyrightStatus } from '../data/brandCopyrightStore';
import ImageShimmer from './motion/ImageShimmer';

interface Props {
  machineId: string;
  brand:     string;
  size?:     number;
}

export default function MachineThumb({ machineId, brand, size = 48 }: Props) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);   // 2026-12-15: 뜨기 전까지 쉬머
  const approved = getBrandCopyrightStatus(brand);
  const radius = Math.round(size * 0.2);

  return (
    <View style={[s.box, { width: size, height: size, borderRadius: radius }]}>
      {failed ? (
        <View style={s.placeholder}>
          <Ionicons name="barbell-outline" size={Math.round(size * 0.45)} color={C.textDim} />
        </View>
      ) : (
        <Image
          source={{ uri: getMachineImageUrl(machineId) }}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
          cachePolicy="memory-disk"
          autoplay={false}
          transition={150}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      )}
      {!failed && !loaded && <ImageShimmer tone="light" />}
      {!approved && !failed && (
        <View style={s.lockOverlay}>
          <Ionicons name="lock-closed" size={Math.round(size * 0.3)} color="#FFFFFF" style={{ opacity: 0.9 }} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E9E9EC',
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
