import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '@/navigation/types';
import RealIdCard from '@/components/RealIdCard';
import { Alert } from '@/components/common/Alert';
import { fonts, spacing } from '@/theme';
import { useWalletStore } from '@/data/store/walletStore';

type Nav = NativeStackNavigationProp<RootStackParamList, 'IdDetail'>;
type Rt = RouteProp<RootStackParamList, 'IdDetail'>;

// 웹은 기기 센서 없이 실제 표시 영역에 맞춰 견본을 확대한다.
export default function IdDetailScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { vcId } = useRoute<Rt>().params;
  const id = useWalletStore((s) => s.getId(vcId));
  const [area, setArea] = useState({ width: 0, height: 0 });
  const length = Math.min(420, area.height * 0.56, (area.width - 32) * (355 / 217));

  return (
    <LinearGradient colors={['#0F1C3D', '#0A1428']} style={styles.root} onLayout={e => setArea(e.nativeEvent.layout)}>
      <View style={styles.center}>
        {id && length > 0 && (
          <View testID="card-detail" style={styles.rotated}>
            <RealIdCard id={id} width={length} variant="full" />
          </View>
        )}
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.xl }]}>
        <Pressable
          accessibilityRole="button"
          style={styles.nfcButton}
          onPress={() => Alert.alert('NFC 제출', '웹 데모에서는 NFC 제출을 지원하지 않습니다.')}
        >
          <Text style={styles.nfc}>NFC로 제출하기</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" style={styles.close} onPress={() => navigation.goBack()}>
          <Text style={styles.closeX}>✕</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  rotated: { transform: [{ rotate: '90deg' }] },
  bottom: { alignItems: 'center', gap: spacing.md },
  nfcButton: { minHeight: 44, justifyContent: 'center' },
  nfc: { fontFamily: fonts.semibold, fontSize: 18, color: '#FFFFFF', textDecorationLine: 'underline' },
  close: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeX: { color: '#FFFFFF', fontSize: 24, lineHeight: 26, fontFamily: fonts.regular },
});
