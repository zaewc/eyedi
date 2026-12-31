import React, { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Button, Header, Screen, Dialog } from '@/components/common';
import { colors, radius, spacing, typography } from '@/theme';
import { AppHttpService } from '@/data/services/httpService';
import { mockResidentCertificate } from '@/data/mock/mockData';

type Nav = NativeStackNavigationProp<RootStackParamList, 'PhoneAuth'>;

const web = Platform.OS === 'web';

export default function PhoneAuthScreen() {
  const navigation = useNavigation<Nav>();
  const [name, setName] = useState(web ? mockResidentCertificate.name : '');
  const [rrnFront, setRrnFront] = useState(web ? mockResidentCertificate.birthday.slice(2).replace(/-/g, '') : '');
  const [phone, setPhone] = useState(web ? '01000000000' : '');
  const [sent, setSent] = useState(false);
  const [authTxId, setAuthTxId] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rrnRef = useRef<TextInput>(null);

  const canSend = name.length > 0 && rrnFront.length === 6 && phone.length >= 10;

  const send = async () => {
    Keyboard.dismiss();
    setLoading(true);
    const r = await AppHttpService.sendAuthNumber(phone);
    setLoading(false);
    if (r.data) {
      setAuthTxId(r.data.authTxId);
      setSent(true);
    }
  };

  const verify = async () => {
    Keyboard.dismiss();
    setLoading(true);
    const r = await AppHttpService.verifyAuthNumber(authTxId, code);
    setLoading(false);
    if (r.data) {
      navigation.navigate('SetPin', { mode: 'create' });
    } else {
      setError(r.resultMessage);
    }
  };

  return (
    <Screen>
      <Header title="본인확인" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FormContainer>
          <View style={styles.body}>
            <Text style={styles.heading}>
              {web ? '예시 정보로 본인확인을\n체험해 보세요.' : '본인 명의의 휴대폰으로\n본인확인을 진행합니다.'}
            </Text>

            <Field label="이름">
              <TextInput
                accessibilityLabel="이름"
                editable={!web}
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="홍길동"
                returnKeyType="next"
                submitBehavior="submit"
                onSubmitEditing={() => rrnRef.current?.focus()}
              />
            </Field>
            <Field label="생년월일 (6자리)">
              <TextInput
                ref={rrnRef}
                accessibilityLabel="생년월일 (6자리)"
                editable={!web}
                style={styles.input}
                value={rrnFront}
                onChangeText={setRrnFront}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="900101"
              />
            </Field>
            <Field label="휴대폰 번호">
              <TextInput
                accessibilityLabel="휴대폰 번호"
                editable={!web}
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="01012345678"
              />
            </Field>

            {sent && (
              <Field label="인증번호 (데모: 000000)">
                <TextInput
                  accessibilityLabel="인증번호"
                  autoComplete={web ? 'off' : undefined}
                  autoFocus={web}
                  style={styles.input}
                  value={code}
                  onChangeText={(text) => setCode(web ? text.replace(/\D/g, '') : text)}
                  onSubmitEditing={web && code.length === 6 && !loading ? verify : undefined}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="6자리"
                />
              </Field>
            )}
            {web && <Text style={typography.bodySecondary}>실제 인증 문자는 발송되지 않습니다.</Text>}
          </View>

          <View style={styles.footer}>
            {!sent ? (
              <Button title="인증번호 요청" disabled={!canSend} loading={loading} onPress={send} />
            ) : (
              <Button title="확인" disabled={code.length !== 6} loading={loading} onPress={verify} />
            )}
          </View>
        </FormContainer>
      </KeyboardAvoidingView>

      <Dialog
        visible={!!error}
        title="본인확인 실패"
        message={error ?? ''}
        onConfirm={() => setError(null)}
      />
    </Screen>
  );
}

function FormContainer({ children }: React.PropsWithChildren) {
  return web ? (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <Pressable style={styles.flex} onPress={Keyboard.dismiss} accessible={false}>
      {children}
    </Pressable>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1 },
  body: { padding: spacing.lg },
  heading: { ...typography.h2, marginBottom: spacing.xl },
  field: { marginBottom: spacing.md },
  label: { ...typography.label, marginBottom: spacing.xs },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
  },
  footer: { padding: spacing.lg, marginTop: 'auto' },
});
