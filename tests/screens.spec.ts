import { test, expect, type Locator, type Page } from '@playwright/test';
import { mockDriverLicense, mockResidentCertificate } from '../src/data/mock/mockData';

const PIN = '135790';
const salt = '00112233445566778899aabbccddeeff';

// 앱의 pinStorage.web.ts 와 같은 형식으로 비밀번호 검증값을 만든다.
async function pinVerifier() {
  const encode = (value: string) => new TextEncoder().encode(value);
  const key = await crypto.subtle.importKey('raw', encode(PIN), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encode(salt), iterations: 600_000 }, key, 256,
  );
  return `${salt}:${Array.from(new Uint8Array(bits), b => b.toString(16).padStart(2, '0')).join('')}`;
}

const card = (vcType: string) => ({ vcType, vcId: `demo-${vcType}` });

// 가입과 발급은 wallet.spec.ts 에서 확인한다. 여기서는 가입을 마친 브라우저에서 시작한다.
test.use({
  storageState: async ({ baseURL }, use) => use({
    cookies: [],
    origins: [{
      origin: baseURL!,
      localStorage: [
        { name: 'mobileid.onboarded', value: 'true' },
        { name: 'mobileid.pin.web.v1', value: await pinVerifier() },
        { name: 'mobileid.wallet', value: JSON.stringify([card('mdriverlic'), card('identitycard')]) },
      ],
    }],
  }),
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const text = (page: Page, label: string) => page.getByText(label, { exact: true }).filter({ visible: true });
const typePin = (page: Page, digits: string) => page.keyboard.type(digits, { delay: 20 });

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(() => expect(errors).toEqual([]));

async function expectLock(page: Page) {
  await expect(page.getByText(/모바일 신분증 앱 비밀번호/)).toBeVisible();
}

async function unlock(page: Page, pin = PIN) {
  await page.goto('/');
  await expectLock(page);
  await typePin(page, pin);
  await expect(button(page, '나의 QR')).toBeVisible();
}

test('발급할 수 없는 신분증', async ({ page }) => {
  await unlock(page);
  await button(page, '신분증 추가').click();
  await text(page, '외국인등록증').click({ force: true });
  await expect(text(page, '발급 가능한 신분증')).toBeVisible();
  await text(page, '국가기술자격증').click();
  await button(page, '동의하고 발급받기').click();
  await button(page, '동의').click();
  await expect(text(page, '현재 발급할 수 없는 신분증입니다.')).toBeVisible();
  await button(page, '확인').click();
  await expect(text(page, '발급 가능한 신분증')).toBeVisible();
});

test('비밀번호 5회 오류 후 재시도와 초기화', async ({ page }) => {
  await page.goto('/');
  await expectLock(page);
  const failFive = async () => {
    for (let left = 4; left >= 0; left--) {
      await typePin(page, '111111');
      await expect(page.getByText(`남은 횟수: ${left}`)).toBeVisible();
    }
    await expect(text(page, '비밀번호를 5회 잘못 입력했습니다')).toBeVisible();
  };
  await failFive();
  await button(page, '다시 시도').click();
  await failFive();
  await button(page, '초기화').click();
  await expect(button(page, '시작하기')).toBeVisible();
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('mobileid.')))).toEqual([]);
});

test('비밀번호 변경', async ({ page }) => {
  await unlock(page);
  await button(page, '전체 메뉴').click();
  await text(page, '환경설정').click();
  await button(page, '비밀번호 변경 ›').click();
  await typePin(page, '246802');
  await expect(page.getByText(/비밀번호를 한 번 더/)).toBeVisible();
  await typePin(page, '246803');
  await expect(page.getByText(/비밀번호가 일치하지 않습니다/)).toBeVisible();
  await button(page, '확인').click();
  await typePin(page, '246802');
  await expect(page.getByText(/비밀번호를 한 번 더/)).toBeVisible();
  await typePin(page, '246802');
  await expect(text(page, '환경설정')).toBeVisible();
  await page.reload();
  await expectLock(page);
  await typePin(page, PIN);
  await expect(page.getByText(/남은 횟수: 4/)).toBeVisible();
  await typePin(page, '246802');
  await expect(button(page, '나의 QR')).toBeVisible();
});

test('메뉴 화면과 브라우저 뒤로 가기', async ({ page }) => {
  await unlock(page);
  await button(page, '전체 메뉴').click();
  const visit = async (label: string, check: () => Promise<void>) => {
    await text(page, label).click();
    await check();
    await page.goBack();
    await expect(text(page, '전체 메뉴')).toBeVisible();
  };
  await visit('공지사항', async () => {
    await text(page, '[업데이트] 국가기술자격증 발급 지원').click();
    await expect(page.getByText(/이번 업데이트부터/)).toBeVisible();
  });
  await visit('이용 안내', async () => {
    await expect(text(page, '저장 정보 삭제')).toBeVisible();
    await expect(page.getByRole('link', { name: /이용 안내 열기/ })).toHaveAttribute('target', '_blank');
  });
  await visit('고객센터', () => expect(text(page, '자주 묻는 질문')).toBeVisible());
  await visit('오픈소스 라이선스', () => expect(text(page, '체험판의 주요 오픈소스')).toBeVisible());

  await text(page, '분실 신고').click();
  await expect(button(page, '분실 신고하기')).toBeDisabled();
  await text(page, '주민등록증').click();
  await button(page, '분실 신고하기').click();
  await button(page, '신고').click();
  await expect(text(page, '신고 완료')).toBeVisible();
  await button(page, '확인').click();
  await expect(text(page, '전체 메뉴')).toBeVisible();
  await page.goBack();
  await expect(button(page, '나의 QR')).toBeVisible();
});

test('카드 상세의 NFC 안내', async ({ page }) => {
  await unlock(page);
  await button(page, '자동차운전면허증 견본 크게 보기').click();
  const dialog = page.waitForEvent('dialog');
  const click = button(page, 'NFC로 제출하기').click();
  const alert = await dialog;
  expect(alert.message()).toContain('NFC 제출을 지원하지 않습니다');
  await alert.accept();
  await click;
  await button(page, '닫기').click();
  await expect(button(page, '나의 QR')).toBeVisible();
});

test('면허증과 주민등록증의 사진, 직인, 상세 화면 가상 번호', async ({ page }, info) => {
  await unlock(page);
  const mask = [page.locator('[aria-label="증명사진"]')];
  for (const [title, asset, seal] of [['자동차운전면허증', 'bg_mdl', 'seal_mdl'], ['주민등록증', 'bg_mrc', 'seal_mrc']]) {
    const sample = asset === 'bg_mrc' ? mockResidentCertificate : mockDriverLicense;
    if (asset === 'bg_mrc') await button(page, '2번째 신분증').click();
    const front = button(page, title + ' 견본 크게 보기');
    await expect(front).toBeInViewport({ ratio: 0.95 });
    await expect(front.getByText('0000000', { exact: true })).toHaveCount(0);
    const background = front.locator(`img[src*="${asset}"]`);
    await expect.poll(() => background.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    const bounds = await front.boundingBox();
    expect(bounds!.width / bounds!.height).toBeCloseTo(217 / 355, 2);
    await page.screenshot({ path: info.outputPath(asset + '-front.png'), mask });
    await front.click();
    await expect(button(page, '닫기')).toBeVisible();
    const detail = page.getByTestId('card-detail');
    await expect(detail.getByText('0000000', { exact: true })).toBeVisible();
    expect((await detail.textContent())?.replace(/\s/g, '')).toContain(
      sample.birthday.slice(2).replace(/-/g, '') + '-0000000',
    );
    await expect(detail.getByText('견본 · 신분증 효력 없음')).toHaveCount(0);
    await expect(detail.getByAltText('발급기관 직인')).toHaveAttribute('src', new RegExp(seal));
    for (const label of ['증명사진', '발급기관 직인']) {
      await expect.poll(() => detail.getByAltText(label).evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    }
    await page.screenshot({ path: info.outputPath(asset + '-detail.png'), mask });
    await button(page, '닫기').click();
  }
});

test('나의 QR을 30초마다 갱신', async ({ page }) => {
  await page.clock.install();
  await unlock(page);
  await button(page, '나의 QR').click();
  const qr = page.getByRole('dialog').locator('svg').first();
  await expect(qr).toHaveAttribute('width', '220');
  const before = await qr.innerHTML();
  await page.clock.runFor(31_000);
  await expect(qr).toHaveAttribute('width', '220');
  await expect.poll(() => qr.innerHTML()).not.toBe(before);
});

test('카메라로 나의 QR 스캔', async ({ page }) => {
  await unlock(page);
  await button(page, '나의 QR').click();
  const qr = page.getByRole('dialog').locator('svg').first();
  await expect(qr).toHaveAttribute('width', '220');
  const image = (await qr.screenshot()).toString('base64');
  await button(page, '닫기').click();

  // 카메라 장치만 QR 화면을 비추는 영상으로 대체하고 인식 과정은 그대로 실행한다.
  await page.evaluate(async src => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d')!;
    setInterval(() => {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, 640, 480);
      ctx.drawImage(img, 170, 90, 300, 300);
    }, 50);
    const stream = canvas.captureStream(20);
    (window as any).testTrack = stream.getVideoTracks()[0];
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => stream } });
  }, image);
  await button(page, 'QR 촬영').click();
  await button(page, '권한 허용').click();
  await expect(text(page, '신원 확인 체험 완료')).toBeVisible();
  await expect(text(page, '모바일 신분증 검증 데모')).toBeVisible();
  expect(await page.evaluate(() => (window as any).testTrack.readyState)).toBe('ended');
});

test('카메라 권한 거부', async ({ page }) => {
  await unlock(page);
  await page.evaluate(() => Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: () => Promise.reject(new DOMException('denied', 'NotAllowedError')) },
  }));
  await button(page, 'QR 촬영').click();
  await button(page, '권한 허용').click();
  await expect(page.getByText(/카메라를 열 수 없습니다/)).toBeVisible();
  await expect(button(page, '데모 QR로 계속')).toBeVisible();
});
