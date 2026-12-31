import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { VpvService } from '@/data/services/vpvService';
import { MobileId } from '@/types';

const REFRESH_SEC = 30;

function claimsFor(id: MobileId, detailed: boolean): Record<string, string> {
  if (Platform.OS === 'web') return {};
  const claims = { name: id.name, birthday: 'birthday' in id ? id.birthday : id.birth };
  if (!detailed) return claims;
  return {
    ...claims,
    address: id.address,
    issuer: 'issuerName' in id ? id.issuerName : 'issuernm' in id ? id.issuernm : '',
    verified: 'true',
  };
}

// 바텀시트와 전체 화면이 같은 갱신 주기와 만료 처리를 사용한다.
export function usePresentationQr(id: MobileId | undefined, detailed: boolean) {
  const [payload, setPayload] = useState<string | null>(null);
  const [left, setLeft] = useState(REFRESH_SEC);

  useEffect(() => {
    setPayload(null);
    setLeft(REFRESH_SEC);
    if (!id) return;
    let alive = true;
    let timer: ReturnType<typeof setInterval>;

    const regenerate = async () => {
      const next = await VpvService.createPresentationPayload({
        trxCode: `CPM-${Date.now()}`,
        vcId: id.vcId,
        vcType: id.vcType,
        disclosedClaims: claimsFor(id, detailed),
        createdAt: new Date().toISOString(),
      });
      if (!alive) return;
      setPayload(next);
      setLeft(REFRESH_SEC);

      // 백그라운드 탭에서는 타이머가 멈출 수 있으므로 실제 경과 시간을 사용한다.
      const expires = Date.now() + REFRESH_SEC * 1000;
      timer = setInterval(() => {
        const seconds = Math.ceil((expires - Date.now()) / 1000);
        if (seconds > 0) {
          setLeft(seconds);
        } else {
          clearInterval(timer);
          setPayload(null);
          setLeft(0);
          regenerate();
        }
      }, 1000);
    };
    regenerate();
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [id, detailed]);

  return { payload, left };
}
