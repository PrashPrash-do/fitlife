// Runs after `cap add android` (the android/ folder is generated in CI).
// Raises minSdk for Health Connect, keeps only the read permissions the app uses,
// (the privacy policy is public/privacypolicy.html).
import { readFileSync, writeFileSync } from 'node:fs';

const edit = (file, from, to) => {
  const text = readFileSync(file, 'utf8');
  if (!from.test(text)) throw new Error(`Pattern ${from} not found in ${file}`);
  writeFileSync(file, text.replace(from, to));
};

edit('android/variables.gradle', /minSdkVersion = \d+/, 'minSdkVersion = 26');

const keep = ['READ_STEPS', 'READ_ACTIVE_CALORIES_BURNED', 'READ_HEART_RATE', 'READ_EXERCISE'];
const plugin = readFileSync('node_modules/@capgo/capacitor-health/android/src/main/AndroidManifest.xml', 'utf8');
const removals = [...plugin.matchAll(/android\.permission\.health\.(\w+)/g)]
  .map((m) => m[1])
  .filter((p) => !keep.includes(p))
  .map((p) => `    <uses-permission android:name="android.permission.health.${p}" tools:node="remove" />`)
  .join('\n');

const manifest = 'android/app/src/main/AndroidManifest.xml';
edit(manifest, /<manifest /, '<manifest xmlns:tools="http://schemas.android.com/tools" ');
edit(manifest, /<\/manifest>/, `${removals}\n</manifest>`);

