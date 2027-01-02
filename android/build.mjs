// Builds the website and packs it into an installable Android app.
//   node android/build.mjs               build everything
//   node android/build.mjs --skip-site   reuse the last website build
// Needs a JDK (17 or newer) and the Android SDK: platform 36 and build-tools 35.0.0.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Phones refuse an update whose code is lower than the installed one. The GitHub workflow sets both.
const VERSION_NAME = process.env.VERSION_NAME || '1.0.0';
const VERSION_CODE = process.env.VERSION_CODE || '1';

const here = import.meta.dirname;
const web = path.join(here, '..', 'docs-next');
const out = path.join(here, 'build');
const site = path.join(out, 'site');
const win = process.platform === 'win32';
const exe = (name) => (win ? `${name}.exe` : name);
const sdk = process.env.ANDROID_HOME
  ?? path.join(...(win ? [process.env.LOCALAPPDATA, 'Android', 'Sdk'] : [os.homedir(), 'Android', 'Sdk']));
const tools = path.join(sdk, 'build-tools', '35.0.0');
const androidJar = path.join(sdk, 'platforms', 'android-36', 'android.jar');
// The java on PATH can be a launcher without the JDK beside it, so ask it where it lives
const javaHome = process.env.JAVA_HOME || findJavaHome();
function findJavaHome() {
  const probe = path.join(out, 'Probe.java');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(probe, 'class Probe { public static void main(String[] a) { System.out.print(System.getProperty("java.home")); } }');
  return execFileSync('java', [probe], { encoding: 'utf8' }).trim();
}
const jdk = (name) => path.join(javaHome, 'bin', exe(name));
const run = (file, args, options) => execFileSync(file, args, { stdio: 'inherit', ...options });

if (!process.argv.includes('--skip-site')) {
  console.log('Building the website...');
  run(process.execPath, [path.join(web, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'build', '--force', '--outDir', site], {
    cwd: web,
    env: { ...process.env, SITE_URL: 'https://ai-platform-handbook.prodevopsguytech.com', ASTRO_TELEMETRY_DISABLED: '1' },
  });
}
if (!fs.existsSync(path.join(site, 'index.html'))) throw new Error('No website build found; run without --skip-site');

console.log('Building the app...');
const work = path.join(out, 'work');
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(path.join(work, 'classes'), { recursive: true });

const res = path.join(work, 'res.zip');
const unsigned = path.join(work, 'unsigned.apk');
run(path.join(tools, exe('aapt2')), ['compile', '--dir', path.join(here, 'res'), '-o', res]);
run(path.join(tools, exe('aapt2')), [
  'link', '-o', unsigned, '-I', androidJar, '--manifest', path.join(here, 'AndroidManifest.xml'), '--java', work,
  '--min-sdk-version', '26', '--target-sdk-version', '36', '--version-code', VERSION_CODE, '--version-name', VERSION_NAME, res,
]);
const pkg = path.join('com', 'prodevopsguytech', 'aihandbook');
run(jdk('javac'), [
  '-nowarn', '-Xlint:-options', '-source', '11', '-target', '11', '-encoding', 'UTF-8', '-cp', androidJar, '-d', path.join(work, 'classes'),
  path.join(work, pkg, 'R.java'), path.join(here, 'src', pkg, 'MainActivity.java'),
]);
const classes = fs.readdirSync(path.join(work, 'classes', pkg)).map((name) => path.join(work, 'classes', pkg, name));
run(jdk('java'), ['-cp', path.join(tools, 'lib', 'd8.jar'), 'com.android.tools.r8.D8', '--release', '--min-api', '26', '--lib', androidJar, '--output', work, ...classes]);

// aapt2 skips folders that start with "_", and the site has "_astro", so files are added with jar
fs.cpSync(site, path.join(work, 'assets', 'site'), { recursive: true });
run(jdk('jar'), ['--update', '--no-manifest', '--file', unsigned, '-C', work, 'classes.dex', '-C', work, 'assets']);
const aligned = path.join(work, 'aligned.apk');
run(path.join(tools, exe('zipalign')), ['-f', '4', unsigned, aligned]);

const signing = path.join(here, 'signing');
const keystore = path.join(signing, 'handbook.keystore');
const password = path.join(signing, 'password.txt');
if (!fs.existsSync(keystore)) {
  fs.mkdirSync(signing, { recursive: true });
  fs.writeFileSync(password, randomBytes(24).toString('hex'));
  run(jdk('keytool'), [
    '-genkeypair', '-keystore', keystore, '-storetype', 'PKCS12', '-storepass:file', password, '-alias', 'handbook',
    '-keyalg', 'RSA', '-keysize', '3072', '-validity', '10000', '-dname', 'CN=AI Platform Engineering Handbook',
  ]);
}
const apk = path.join(out, 'AI-Platform-Handbook.apk');
run(jdk('java'), ['-jar', path.join(tools, 'lib', 'apksigner.jar'), 'sign', '--ks', keystore, '--ks-pass', `file:${password}`, '--out', apk, aligned]);
run(jdk('java'), ['-jar', path.join(tools, 'lib', 'apksigner.jar'), 'verify', '--verbose', apk]);
console.log(`\nDone: ${apk} (${(fs.statSync(apk).size / 1e6).toFixed(1)} MB)`);
