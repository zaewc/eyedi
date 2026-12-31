import React from 'react';
import { Image } from 'react-native';

const samplePhoto = require('../../assets/img/sample_img.jpg');
const SEAL: Record<string, number> = {
  mdriverlic: require('../../assets/img/cards/seal_mdl.jpg'),
  identitycard: require('../../assets/img/cards/seal_mrc.png'),
  rsdcard: require('../../assets/img/cards/seal_mrc.png'),
  // 웹 체험판은 발급 가능한 두 종류의 카드에 쓰는 이미지만 포함한다.
  ...(process.env.EXPO_OS !== 'web' && {
    nationmerit: require('../../assets/img/cards/seal_mnh.png'),
    indepatriot: require('../../assets/img/cards/seal_mnh.png'),
    prmntrsdcard: require('../../assets/img/cards/seal_mep.png'),
    ovkorrsdcard: require('../../assets/img/cards/seal_mep.png'),
  }),
};

export function CardPortrait({ width, height }: { width: number; height: number }) {
  return <Image accessibilityLabel="증명사진" source={samplePhoto} style={{ width, height }} resizeMode="cover" />;
}

export function IssuerMark({ type, size }: { type: string; size: number }) {
  const source = SEAL[type];
  if (!source) return null;
  return (
    <Image
      accessibilityLabel="발급기관 직인"
      source={source}
      style={{ width: size, height: size, ...(type === 'mdriverlic' && { borderRadius: size / 2, opacity: 0.9 }) }}
      resizeMode="contain"
    />
  );
}
