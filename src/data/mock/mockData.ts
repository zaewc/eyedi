import {
  DriverLicense,
  ResidentCertificate,
  VcStatus,
  MobileId,
} from '@/types';

export const mockDriverLicense: DriverLicense = {
  vcId: 'vc-dl-0001',
  vcType: 'mdriverlic',
  vcStatus: VcStatus.NORMAL,
  issuerId: 'did:omn:koroad',
  assertionCode: 'assert-dl-01',
  vcIssuanceDate: '2023-04-16',
  vcExpirationDate: '2033-04-15',
  idStatus: '정상',
  isDetailViewing: false,
  isMasking: true,
  isOnline: true,
  isSelected: false,
  name: '노아영',
  birthday: '2006-09-28',
  sex: '여',
  address: '광주전남통합특별시 남구 대남대로159번길 24, 104동 1203호 (봉선동, e편한세상봉선셀레스티지)',
  dlNo: process.env.EXPO_OS === 'web' ? 'DE-MO-000000-00' : '11-90-123456-01',
  asort: '제1종 보통',
  conditionCode: '',
  issuanceDate: '2023-04-16',
  issuerName: '서울지방경찰청장',
  aptdInspectBegin: '2032-01-01',
  aptdInspectEnd: '2032-12-31',
  organDonation: 0,
  ihidNum: process.env.EXPO_OS === 'web' ? '' : '060928-4555414',
};

export const mockResidentCertificate: ResidentCertificate = {
  vcId: 'vc-rc-0001',
  vcType: 'identitycard',
  vcStatus: VcStatus.NORMAL,
  issuerId: 'did:omn:mois',
  assertionCode: 'assert-rc-01',
  vcIssuanceDate: '2022-11-10',
  vcExpirationDate: '2032-11-09',
  idStatus: '정상',
  isDetailViewing: false,
  isMasking: true,
  isOnline: true,
  isSelected: false,
  name: '노아영',
  birthday: '2006-09-28',
  sex: '여',
  address: '광주전남통합특별시 남구 대남대로159번길 24, 104동 1203호 (봉선동, e편한세상봉선셀레스티지)',
  ihidNum: process.env.EXPO_OS === 'web' ? '' : '060928-4555414',
  issude: '2022-11-10',
  issuernm: '전남광주통합특별시 남구청장',
  foreignflag: 'N',
};

export const issuedSampleByType: Record<string, MobileId> = {
  mdriverlic: mockDriverLicense,
  identitycard: mockResidentCertificate,
};

export * from './catalog';
