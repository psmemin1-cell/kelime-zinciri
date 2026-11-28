// Yerel APK derlemesi: npm run apk
// Gerekenler: JDK 17+, Android SDK (ANDROID_HOME) ve NDK. Çıktı release/kelime-zinciri-v<sürüm>.apk
import { execSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: 'inherit' });

run('npx expo prebuild -p android --clean --no-install');
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
run(`${gradlew} assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a`, join(root, 'android'));

const src = join(root, 'android/app/build/outputs/apk/release/app-release.apk');
const dest = join(root, 'release', `kelime-zinciri-v${version}.apk`);
mkdirSync(dirname(dest), { recursive: true });
copyFileSync(src, dest);
const mb = statSync(dest).size / 1024 / 1024;
console.log(`\nAPK: ${dest} (${mb.toFixed(1)} MB)`);
if (mb > 50) console.warn('UYARI: APK 50 MB üstünde; depoya eklemeyin, CI artifact olarak bırakın.');
