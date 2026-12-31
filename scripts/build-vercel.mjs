// Vercel용 웹 빌드. 인적사항·사진·직인이 들어가므로 Vercel 로그인 보호(All Deployments)를 끄지 않는다.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = 'web-build';

// Exif, XMP, IPTC 같은 메타데이터와 주석을 뺀다. 화소와 색상 정보는 그대로 둔다.
function stripJpeg(buf) {
  if (buf.readUInt16BE(0) !== 0xffd8) throw new Error('JPEG 파일이 아닙니다');
  const kept = [buf.subarray(0, 2)];
  let pos = 2;
  while (pos < buf.length) {
    if (buf[pos] !== 0xff) throw new Error(`JPEG 구조를 읽을 수 없습니다 (${pos})`);
    const marker = buf[pos + 1];
    if (marker === 0xda) {
      kept.push(buf.subarray(pos));
      return Buffer.concat(kept);
    }
    const end = pos + 2 + buf.readUInt16BE(pos + 2);
    const isColor = marker === 0xee || (marker === 0xe2 && buf.toString('latin1', pos + 4, pos + 15) === 'ICC_PROFILE');
    const isMetadata = ((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe) && !isColor;
    if (!isMetadata) kept.push(buf.subarray(pos, end));
    pos = end;
  }
  throw new Error('JPEG 화소 데이터가 없습니다');
}

execFileSync('npm', ['run', 'build:web'], { stdio: 'inherit' });

for (const name of readdirSync(OUT, { recursive: true })) {
  if (!/\.jpe?g$/i.test(name)) continue;
  const file = join(OUT, name);
  const before = readFileSync(file);
  const after = stripJpeg(before);
  writeFileSync(file, after);
  console.log(`메타데이터 제거: ${name} (${before.length} → ${after.length})`);
}
