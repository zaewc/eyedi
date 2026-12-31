import React from 'react';
import { Image } from 'react-native';
import { colors } from '@/theme';

const samplePhoto = require('../../../assets/img/sample_img.jpg');

export default function VerificationPhoto() {
  return (
    <Image
      accessibilityLabel="제공한 사진"
      source={samplePhoto}
      style={{ width: 96, height: 122, borderRadius: 6, borderWidth: 1, borderColor: colors.border }}
      resizeMode="cover"
    />
  );
}
