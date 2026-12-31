import { test, expect, type Page } from '@playwright/test';
import { mockResidentCertificate } from '../src/data/mock/mockData';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const text = (page: Page, label: string) => page.getByText(label, { exact: true }).filter({ visible: true });

async function snapshot(page: Page, name: string) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({
    path: test.info().outputPath(name + '.png'), animations: 'disabled',
    mask: [page.locator('[aria-label="증명사진"], [aria-label="제공한 사진"]')],
  });
}

async function enterPin(page: Page, digits: string) {
  if (test.info().project.name === 'mobile') {
    for (const digit of digits) await button(page, digit).tap();
  } else {
    await page.keyboard.type(digits, { delay: 30 });
  }
}

async function register(page: Page) {
  await page.goto('/');
  await expect(button(page, '시작하기')).toBeVisible();
  await expect(page.getByText(/지갑 속 신분증을/)).toBeInViewport();
  await snapshot(page, 'onboarding');
  if (test.info().project.name === 'desktop') {
    await button(page, '다음 안내').click();
    await expect(page.getByText(/내 정보를 관리/)).toBeInViewport();
  }
  await button(page, '3번째 안내').click();
  await expect(page.getByText(/간편하게 제시/)).toBeInViewport();
  await button(page, '시작하기').click();
  await expect(button(page, '동의하고 계속')).toBeDisabled();
  await text(page, '약관 전체 동의').click();
  await text(page, '(선택) 마케팅 정보 수신 동의').click();
  await button(page, '동의하고 계속').click();
  await expect(page.getByLabel('이름')).toHaveAttribute('readonly', '');
  await expect(page.getByLabel('이름')).toHaveValue(mockResidentCertificate.name);
  await button(page, '인증번호 요청').click();
  await page.getByLabel('인증번호', { exact: true }).fill('000000');
  await snapshot(page, 'phone');
  await button(page, '확인').click();
  await expect(text(page, '비밀번호 설정')).toBeVisible();
  await enterPin(page, '135790');
  await expect(page.getByText(/비밀번호를 한 번 더/)).toBeVisible();
  await enterPin(page, '135790');
  await button(page, '비밀번호로 계속').click();
  await expect(text(page, '등록된 신분증이 없습니다')).toBeVisible();
  await snapshot(page, 'empty');
}

async function issue(page: Page, name: string) {
  await button(page, '신분증 추가').click();
  await text(page, name).click();
  await button(page, '동의하고 발급받기').click();
  await button(page, '동의').click();
  await expect(text(page, '발급이 완료되었습니다')).toBeVisible();
  await expect(page.getByAltText('증명사진').filter({ visible: true })).toHaveAttribute('src', /\/sample_img\./);
  await expect(page.getByAltText('발급기관 직인').filter({ visible: true })).toHaveAttribute('src',
    name === '주민등록증' ? /\/seal_mrc\./ : /\/seal_mdl\./);
  await snapshot(page, 'issued');
  await button(page, '확인').click();
  await expect(button(page, '나의 QR')).toBeVisible();
}

test('체험 가입, 발급, 카드 전환, QR 제시, 정보 제공과 재잠금', async ({ page, baseURL }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.protocol.startsWith('http') && url.origin !== new URL(baseURL!).origin) errors.push(url.origin);
  });
  await register(page);
  await issue(page, '자동차운전면허증');
  await issue(page, '주민등록증');
  await button(page, test.info().project.name === 'desktop' ? '다음 신분증' : '2번째 신분증').click();
  await expect(button(page, '주민등록증 견본 크게 보기')).toBeInViewport({ ratio: 0.95 });
  await snapshot(page, 'wallet');
  await button(page, '크게 보기').click();
  await expect(text(page, mockResidentCertificate.address)).toBeVisible();
  await snapshot(page, 'detail');
  await button(page, '닫기').click();
  await button(page, '법적 효력').click();
  await expect(text(page, '견본의 법적 효력')).toBeVisible();
  await button(page, '확인').click();
  await button(page, '나의 QR').click();
  await expect(text(page, '데모 · 주민등록증')).toBeVisible();
  await expect(page.getByRole('dialog').locator('svg').first()).toHaveAttribute('width', '220');
  await snapshot(page, 'qr');
  await button(page, '닫기').click();
  await button(page, 'QR 촬영').click();
  await button(page, '데모 QR로 계속').click();
  await expect(text(page, '신원 확인 체험 완료')).toBeVisible();
  await button(page, '확인').click();
  for (const sharePhoto of [false, true]) {
    await button(page, 'QR 촬영').click();
    await button(page, '정보 제공 요청 체험').click();
    if (sharePhoto) await text(page, '사진').click();
    await button(page, '동의하고 제공').click();
    await expect(text(page, '신원 확인 체험 완료')).toBeVisible();
    const photo = page.getByAltText('제공한 사진');
    if (sharePhoto) {
      await expect(photo).toHaveAttribute('src', /\/sample_img\./);
      await expect.poll(() => photo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
      await snapshot(page, 'result');
    } else {
      await expect(photo).toHaveCount(0);
    }
    await button(page, '확인').click();
  }
  await page.reload();
  await expect(page.getByText(/모바일 신분증 앱 비밀번호/)).toBeVisible();
  await enterPin(page, '111111');
  await expect(page.getByText(/남은 횟수: 4/)).toBeVisible();
  await snapshot(page, 'lock');
  await enterPin(page, '135790');
  await button(page, '전체 메뉴').click();
  await text(page, '이용 내역').click();
  await expect(text(page, '제공 정보: 성명, 생년월일, 주소, 사진')).toBeVisible();
  await page.goBack();
  await expect(text(page, '전체 메뉴')).toBeVisible();
  await snapshot(page, 'menu');
  expect(errors).toEqual([]);
});
