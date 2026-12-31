import React from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, useWindowDimensions, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { colors, fonts, radius, spacing } from '@/theme';
import { ClockIcon } from './icons';
import { usePresentationQr } from '@/screens/verify/usePresentationQr';
import { MobileId, vcTypeName } from '@/types';

const web = Platform.OS === 'web';

interface Props {
  visible: boolean;
  id?: MobileId;
  onClose: () => void;
}

// v1 fragment_main 의 QR 바텀시트(나의 QR) 대응
export default function QrSheet({ visible, id, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { payload, left } = usePresentationQr(visible ? id : undefined, true);
  const { height, width } = useWindowDimensions();
  const size = web ? Math.max(128, Math.min(220, height - 286, width - 88)) : 220;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + spacing.xl }]} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title}>나의 QR</Text>
          {web && (
            <Pressable style={styles.close} accessibilityRole="button" accessibilityLabel="닫기" onPress={onClose}>
              <Text style={styles.title}>✕</Text>
            </Pressable>
          )}
          {id && <Text style={styles.sub}>{web && '데모 · '}{vcTypeName(id.vcType)}</Text>}

          <View style={[styles.qrBox, { width: size + 40, height: size + 40 }]}>
            {payload ? <QRCode value={payload} size={size} /> : <ActivityIndicator color={colors.primary} size="large" />}
          </View>

          <View style={styles.timerRow}>
            <ClockIcon size={18} color={colors.text} />
            <Text style={styles.timerLabel}>남은 시간</Text>
            <Text style={styles.timerValue}>{left}초</Text>
          </View>
          <Text style={styles.notice}>
            {web ? '체험용 QR입니다. 30초마다 자동 갱신됩니다.' : '검증 기관에 QR을 제시하세요. 30초마다 자동 갱신됩니다.'}
          </Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  handle: { width: 80, height: 5, borderRadius: 3, backgroundColor: '#E2E2E2', marginBottom: spacing.lg },
  close: { position: 'absolute', right: 12, top: 20, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  sub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  qrBox: {
    borderRadius: radius.md,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.lg },
  timerLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text },
  timerValue: { fontFamily: fonts.semibold, fontSize: 16, color: colors.primary },
  notice: { fontFamily: fonts.regular, fontSize: 12, color: web ? colors.textSecondary : colors.textTertiary, marginTop: spacing.sm, textAlign: 'center' },
});
