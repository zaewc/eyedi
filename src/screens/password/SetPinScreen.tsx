import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Header, PinPad, PinDots, Screen, Dialog } from '@/components/common';
import { spacing, typography } from '@/theme';
import { useAuthStore } from '@/data/store/authStore';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SetPin'>;
type Rt = RouteProp<RootStackParamList, 'SetPin'>;

const PIN_LEN = 6;

export default function SetPinScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Rt>();
  const mode = route.params?.mode ?? 'create';
  const setPin = useAuthStore((s) => s.setPin);

  const [step, setStep] = useState<'first' | 'confirm'>('first');
  const [first, setFirst] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const saving = Platform.OS === 'web' && step === 'confirm' && value.length === PIN_LEN;

  const onChange = (next: string) => {
    setValue(next);
    if (next.length === PIN_LEN) {
      if (Platform.OS === 'web') handleComplete(next);
      else setTimeout(() => handleComplete(next), 120);
    }
  };

  const handleComplete = async (pin: string) => {
    if (step === 'first') {
      setFirst(pin);
      setValue('');
      setStep('confirm');
    } else if (pin === first) {
      try {
        await setPin(pin);
      } catch {
        setError('비밀번호를 저장하지 못했습니다.\n기기 저장 공간과 권한을 확인해 주세요.');
        setValue('');
        return;
      }
      if (!navigation.isFocused()) return;
      if (mode === 'create') navigation.replace('BiometricSetup');
      else navigation.goBack();
    } else {
      setError('비밀번호가 일치하지 않습니다.\n다시 설정해 주세요.');
      setValue('');
      setFirst('');
      setStep('first');
    }
  };

  return (
    <Screen>
      <Header
        title={mode === 'change' ? '비밀번호 변경' : '비밀번호 설정'}
        onBack={saving ? undefined : () => navigation.goBack()}
      />
      <View style={styles.body}>
        <View>
          <Text accessibilityLiveRegion="polite" style={styles.title}>
            {step === 'first' ? '사용할 비밀번호 6자리를\n입력해 주세요.' : '비밀번호를 한 번 더\n입력해 주세요.'}
          </Text>
          {Platform.OS === 'web' && (
            <Text style={styles.hint} accessibilityLiveRegion="polite">
              {saving ? '비밀번호를 저장하고 있습니다.' : '체험용으로만 쓸 숫자를 정해 주세요.'}
            </Text>
          )}
        </View>
        <PinDots length={PIN_LEN} filled={value.length} />
      </View>
      <View style={styles.pad}>
        <PinPad value={value} maxLength={PIN_LEN} onChange={onChange} disabled={!!error} />
      </View>

      <Dialog visible={!!error} title="알림" message={error ?? ''} onConfirm={() => setError(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xxl },
  title: { ...typography.h3, textAlign: 'center' },
  hint: { ...typography.bodySecondary, textAlign: 'center', marginTop: spacing.sm },
  pad: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
});
