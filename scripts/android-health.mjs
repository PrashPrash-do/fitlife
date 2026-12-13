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
// Lets the browser return to the app after Google sign-in (com.prashanth.fitlife://auth).
edit(manifest, /(<activity[\s\S]*?)(<\/activity>)/, `$1    <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="com.prashanth.fitlife" android:host="auth" />
            </intent-filter>
        $2`);
edit(manifest, /<manifest /, '<manifest xmlns:tools="http://schemas.android.com/tools" ');
edit(manifest, /<\/manifest>/, `${removals}\n    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n    <uses-permission android:name="android.permission.ACTIVITY_RECOGNITION" />\n</manifest>`);


// ProFit AI launcher icon: replaces the default Capacitor icons.
import { cpSync, readdirSync, existsSync } from 'node:fs';
for (const d of readdirSync('scripts/android-icons')) {
  cpSync(`scripts/android-icons/${d}`, `android/app/src/main/res/${d}`, { recursive: true });
}
const bg = 'android/app/src/main/res/values/ic_launcher_background.xml';
if (existsSync(bg)) writeFileSync(bg, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0B0F0A</color>\n</resources>\n');

// Phone step counter: native plugin, background job and its dependency.
import { mkdirSync } from 'node:fs';
const javaDir = 'android/app/src/main/java/com/prashanth/fitlife';
mkdirSync(javaDir, { recursive: true });
for (const f of readdirSync('scripts/android-native')) cpSync(`scripts/android-native/${f}`, `${javaDir}/${f}`);
edit('android/app/build.gradle', /^dependencies \{/m, 'dependencies {\n    implementation "androidx.work:work-runtime:2.9.1"\n    implementation "com.google.guava:guava:32.1.3-android"');

// Dark launch background so there is no white flash before the animation.
edit('android/app/src/main/res/values/styles.xml', /<item name="android:background">@drawable\/splash<\/item>/, '<item name="android:background">#07080A</item>\n        <item name="windowSplashScreenBackground">#07080A</item>');

// Sign with our fixed key every time (the committed keystore), so each new APK installs over the old one.
// Also give each release a growing versionCode and a real versionName.
import { copyFileSync } from 'node:fs';
copyFileSync('scripts/signing/debug.keystore', 'android/app/profit.keystore');
const pkgVersion = JSON.parse(readFileSync('package.json', 'utf8')).version;
const [maj, min, pat] = pkgVersion.split('.').map(Number);
const versionCode = maj * 10000 + min * 100 + pat;
edit('android/app/build.gradle', /versionCode 1\b/, `versionCode ${versionCode}`);
edit('android/app/build.gradle', /versionName "1\.0"/, `versionName "${pkgVersion}"`);
edit('android/app/build.gradle', /^    buildTypes \{/m,
  `    signingConfigs {
        debug {
            storeFile file('profit.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {`);

// Security hardening (from the APK audit): release build signed with the same fixed key,
// no ADB backup of app data, and no plain-http traffic.
edit('android/app/build.gradle', /minifyEnabled false/, 'minifyEnabled false\n            signingConfig signingConfigs.debug');
mkdirSync('android/app/src/main/res/xml', { recursive: true });
writeFileSync('android/app/src/main/res/xml/network_security_config.xml',
  '<?xml version="1.0" encoding="utf-8"?>\n<network-security-config>\n    <base-config cleartextTrafficPermitted="false" />\n</network-security-config>\n');
edit(manifest, /android:allowBackup="true"/, 'android:allowBackup="false" android:networkSecurityConfig="@xml/network_security_config"');

// Code shrinking + obfuscation (R8): removes unused library code and renames the rest.
// The keep rules protect everything Capacitor, our step counter, Health Connect and WorkManager load by name.
edit('android/app/build.gradle', /minifyEnabled false/, 'minifyEnabled true\n            shrinkResources true');
import { appendFileSync } from 'node:fs';
appendFileSync('android/app/proguard-rules.pro', `
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable
-keep class com.getcapacitor.** { *; }
-keep public class * extends com.getcapacitor.Plugin { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keepclassmembers class * { @com.getcapacitor.PluginMethod public *; @android.webkit.JavascriptInterface public *; }
-keep class com.prashanth.fitlife.** { *; }
-keep class * extends androidx.work.ListenableWorker { public <init>(...); }
-keep class androidx.health.** { *; }
-keep class * extends com.google.protobuf.GeneratedMessageLite { *; }
-dontwarn **
`);
