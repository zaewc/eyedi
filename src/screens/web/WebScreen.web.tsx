import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { Header, Screen } from '@/components/common';
import { WEB_URLS } from '@/data/services/endpoints';
import { colors, spacing, typography } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

const guide = [
  ['신분증 발급', '홈 오른쪽 위의 추가 버튼을 누른 뒤 운전면허증이나 주민등록증을 선택하세요. 체험용 신분증은 이 브라우저에만 저장됩니다.'],
  ['신분증 보기', '카드를 좌우로 넘기거나 아래 점을 눌러 선택하세요. 카드를 누르면 견본 정보를 크게 볼 수 있습니다.'],
  ['QR 촬영', '나의 QR을 다른 기기의 웹 체험판에서 스캔하세요. 카메라 없이도 QR 촬영 화면에서 데모 QR로 계속할 수 있습니다.'],
  ['저장 정보 삭제', '전체 메뉴에서 환경설정을 열고 앱 초기화를 선택하세요.'],
];

const licenses = [
  ['화면과 탐색', 'React, React DOM, React Native, React Native Web, Expo, React Navigation'],
  ['저장과 상태 관리', 'AsyncStorage, Zustand, @noble/hashes'],
  ['QR 코드', 'react-native-qrcode-svg, jsQR'],
];

export default function WebScreen() {
  const navigation = useNavigation();
  const { url, title } = useRoute<RouteProp<RootStackParamList, 'Web'>>().params;
  const isLicense = url === WEB_URLS.license;

  return (
    <Screen>
      <Header title={title} onBack={navigation.goBack} />
      <ScrollView contentContainerStyle={styles.body}>
        {isLicense && <Text style={typography.h3}>체험판의 주요 오픈소스</Text>}
        {(isLicense ? licenses : guide).map(([label, body]) => (
          <View key={label}>
            <Text style={styles.heading}>{label}</Text>
            <Text style={typography.bodySecondary}>{body}</Text>
          </View>
        ))}
        <a
          href={isLicense ? WEB_URLS.license : WEB_URLS.useGuidance}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: colors.primaryDark, lineHeight: '44px' }}
        >
          공식 앱 {title} 열기 (새 창)
        </a>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.lg, gap: spacing.xl },
  heading: { ...typography.title, marginBottom: spacing.sm },
});
