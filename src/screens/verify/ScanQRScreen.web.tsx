import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import jsQR from 'jsqr';
import { RootStackParamList } from '@/navigation/types';
import { Header, Screen, Button } from '@/components/common';
import { colors, radius, spacing, typography } from '@/theme';
import { VpvService } from '@/data/services/vpvService';
import { useWalletStore } from '@/data/store/walletStore';
import { issuedSampleByType } from '@/data/mock/mockData';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ScanQR'>;

export default function ScanQRScreen() {
  const navigation = useNavigation<Nav>();
  const id = useWalletStore((s) => s.ids[0]);
  const [phase, setPhase] = useState<'permission' | 'camera' | 'processing'>('permission');
  const [error, setError] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const handled = useRef(false);
  const canScan = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  const onScan = async (data: string) => {
    if (!id || handled.current || !navigation.isFocused()) return;
    handled.current = true;
    setPhase('processing');

    // 카메라가 읽은 이름·사진 등은 표시하지 않고, 앱에 포함된 견본만 사용한다.
    let type: unknown;
    try {
      const qr = JSON.parse(data);
      if (qr?.demo === true && qr.msg === 'vp') type = qr.vp?.vcType;
    } catch {
      // 일반 QR도 앱과 같이 검증 기관의 정보 제공 요청으로 시연한다.
    }
    if (typeof type === 'string' && Object.hasOwn(issuedSampleByType, type)) {
      const sample = issuedSampleByType[type];
      navigation.replace('VerifyComplete', {
        verifier: '모바일 신분증 검증 데모',
        purpose: '신원 확인',
        name: sample.name,
        photo: true,
        disclosed: [
          { label: '생년월일', value: 'birthday' in sample ? sample.birthday : sample.birth },
          { label: '주소', value: sample.address },
          { label: '발급기관', value: 'issuerName' in sample ? sample.issuerName : 'issuernm' in sample ? sample.issuernm : sample.engissuernm },
        ],
      });
      return;
    }

    const profile = await VpvService.parseVerifierQr('TRX-DEMO-0001');
    if (navigation.isFocused()) navigation.replace('VerifyConfirm', { profile, vcId: id.vcId });
  };

  const onDemo = async () => {
    if (!id) return;
    const payload = await VpvService.createPresentationPayload({
      trxCode: 'CPM-DEMO',
      vcId: id.vcId,
      vcType: id.vcType,
      disclosedClaims: {},
      createdAt: new Date().toISOString(),
    });
    onScan(payload);
  };

  useEffect(() => {
    const preview = video.current;
    if (phase !== 'camera' || !preview) return;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;
    let closed = false;
    const stop = () => {
      closed = true;
      clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
      preview.srcObject = null;
    };
    const fail = () => {
      if (closed) return;
      setError('카메라를 열 수 없습니다. 브라우저에서 카메라 권한을 확인하거나 데모 QR로 계속해 주세요.');
      setPhase('permission');
    };
    const start = async () => {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (closed) return stop();
      preview.srcObject = stream;
      stream.getVideoTracks()[0].onended = fail;
      await preview.play();
      if (closed) return;

      // 프레임을 로컬에서만 해석하고 화면을 나가는 즉시 카메라를 종료한다.
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return fail();
      canvas.width = canvas.height = 480;
      timer = setInterval(() => {
        if (preview.readyState < 2) return;
        const { videoWidth: w, videoHeight: h } = preview;
        const side = Math.min(w, h);
        ctx.drawImage(preview, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 480, 480);
        const pixels = ctx.getImageData(0, 0, 480, 480);
        const qr = jsQR(pixels.data, 480, 480);
        if (qr) onScan(qr.data);
      }, 200);
    };
    start().catch(fail);
    return stop;
  }, [phase]);

  if (phase === 'processing') {
    return <Screen style={styles.center}><ActivityIndicator color={colors.primary} /></Screen>;
  }

  if (phase === 'camera') {
    return (
      <Screen background="#000">
        <video ref={video} muted playsInline style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover' }} />
        <Header title="QR 스캔" onBack={() => navigation.goBack()} light />
        <View style={styles.center}>
          <View style={styles.frame} />
          <Text style={styles.guide}>상대방의 '나의 QR'을{'\n'}사각형 안에 맞춰 주세요.</Text>
        </View>
        <Button title="데모 QR로 계속" variant="secondary" onPress={onDemo} style={styles.demo} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title="QR 스캔" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.permission}>
        <Text style={styles.icon}>📷</Text>
        <Text style={styles.title}>{canScan ? '카메라 권한이 필요합니다' : '카메라를 사용할 수 없습니다'}</Text>
        <Text style={styles.description}>
          {error || (canScan
            ? 'QR 코드를 스캔하려면 카메라 접근을 허용해 주세요.'
            : '카메라를 지원하는 브라우저에서 HTTPS 또는 localhost로 접속해 주세요.')}
        </Text>
        {canScan && <Button title="권한 허용" onPress={() => setPhase('camera')} />}
        <Button title="데모 QR로 계속" variant={canScan ? 'ghost' : 'primary'} onPress={onDemo} />
        <Button title="정보 제공 요청 체험" variant="ghost" onPress={() => onScan('')} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  permission: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  icon: { fontSize: 64, marginBottom: spacing.lg },
  title: { ...typography.h3, textAlign: 'center', marginBottom: spacing.sm },
  description: { ...typography.bodySecondary, textAlign: 'center', marginBottom: spacing.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { width: 240, height: 240, borderRadius: radius.lg, borderWidth: 3, borderColor: '#fff' },
  guide: { ...typography.body, color: '#fff', textAlign: 'center', backgroundColor: colors.overlay, padding: spacing.sm, marginTop: spacing.lg },
  demo: { alignSelf: 'center', marginBottom: spacing.lg },
});
