import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '@/navigation/types';
import { Dialog, PinPad, PinDots } from '@/components/common';
import { fonts, spacing } from '@/theme';
import { useAuthStore } from '@/data/store/authStore';
import { useWalletStore } from '@/data/store/walletStore';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Lock'>;

const PIN_LEN = 6;
const MAX_TRIES = 5;
const web = Platform.OS === 'web';
const BG = '#EBF5FF'; // v1 @color/bg_password
const RED = '#EB003B'; // v1 @color/red_eb

export default function LockScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const verifyPin = useAuthStore((s) => s.verifyPin);
  const unlock = useAuthStore((s) => s.unlock);
  const biometricEnabled = useAuthStore((s) => !web && s.biometricEnabled);

  const [value, setValue] = useState('');
  const [tries, setTries] = useState(0);

  const enter = () => {
    unlock();
    navigation.reset({ index: 0, routes: [{ name: 'Main' }] });
  };

  const tryBiometric = async () => {
    if (!biometricEnabled) return;
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!enrolled) return;
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: '생체 인증으로 로그인',
      cancelLabel: '비밀번호 입력',
    });
    if (res.success) enter();
  };

  useEffect(() => {
    tryBiometric();
  }, []);

  const onChange = async (next: string) => {
    setValue(next);
    if (next.length === PIN_LEN) {
      const ok = await verifyPin(next);
      if (ok) {
        enter();
      } else {
        setTries((t) => t + 1);
        if (web) setValue('');
        else setTimeout(() => setValue(''), 350);
      }
    }
  };

  const remaining = MAX_TRIES - tries;
  const offerReset = web && remaining <= 0;

  const reset = async () => {
    await Promise.all([useAuthStore.getState().reset(), useWalletStore.getState().clear()]);
    navigation.reset({ index: 0, routes: [{ name: 'Splash' }] });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <Text style={styles.title}>모바일 신분증 앱 비밀번호{'\n'}6자리를 입력하세요.</Text>

        <View style={styles.dots}>
          <PinDots length={PIN_LEN} filled={value.length} />
        </View>

        {web && value.length === PIN_LEN ? (
          <Text style={styles.warn} accessibilityLiveRegion="polite">비밀번호를 확인하고 있습니다.</Text>
        ) : tries > 0 ? (
          <Text style={styles.error}>비밀번호를 잘못 입력하셨습니다.{'\n'}다시 입력해 주세요. (남은 횟수: {remaining})</Text>
        ) : (
          <Text style={styles.warn}>
            {web
              ? '비밀번호를 잊으셨나요?\n5회 실패 후 체험 정보를 초기화할 수 있습니다.'
              : '비밀번호를 5회 잘못 입력하면\n모바일 신분증이 앱에서 삭제됩니다.'}
          </Text>
        )}
      </View>

      <View style={[styles.pad, { paddingBottom: insets.bottom + spacing.md }]}>
        {biometricEnabled && (
          <Pressable style={styles.bioBtn} onPress={tryBiometric}>
            <Text style={styles.bioText}>생체 인증 로그인</Text>
          </Pressable>
        )}
        <PinPad value={value} maxLength={PIN_LEN} onChange={onChange} disabled={offerReset} shuffle />
      </View>
      <Dialog
        visible={offerReset}
        title="비밀번호를 5회 잘못 입력했습니다"
        message={'초기화하면 이 브라우저에 저장된\n체험용 신분증과 설정이 삭제됩니다.'}
        cancelText="다시 시도"
        confirmText="초기화"
        onCancel={() => setTries(0)}
        onConfirm={reset}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG, justifyContent: 'space-between' },
  top: { alignItems: 'center', paddingTop: spacing.xxl },
  title: { fontFamily: fonts.bold, fontSize: 20, color: '#111111', textAlign: 'center', lineHeight: 30 },
  dots: { marginTop: spacing.xxl },
  warn: { fontFamily: fonts.regular, fontSize: 13, color: web ? '#5A6472' : '#7A8390', textAlign: 'center', marginTop: spacing.xl, lineHeight: 19 },
  error: { fontFamily: fonts.semibold, fontSize: 13, color: RED, textAlign: 'center', marginTop: spacing.xl, lineHeight: 19 },
  pad: { paddingHorizontal: spacing.lg },
  bioBtn: { alignSelf: 'center', padding: spacing.md, marginBottom: spacing.sm },
  bioText: { fontFamily: fonts.semibold, fontSize: 15, color: '#246beb' },
});
