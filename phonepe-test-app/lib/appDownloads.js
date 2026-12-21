'use strict';

const fs = require('fs');
const path = require('path');

const APP_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(APP_ROOT, '..');
const FLUTTER_ROOT = path.join(REPO_ROOT, 'phonepe-flutter-app');

function extractYamlVersion(content, regex) {
  const match = content.match(regex);
  if (!match || !match[1]) return null;
  return match[1].trim().replace(/^[\^~>=<\s"']+|["'\s]+$/g, '');
}

function getMobileAppVersion() {
  if (process.env.MOBILE_APP_VERSION) {
    return String(process.env.MOBILE_APP_VERSION).trim();
  }
  // 1. Vendored phonepe_payment_sdk plugin pubspec.yaml
  try {
    const sdkPubspec = fs.readFileSync(
      path.join(FLUTTER_ROOT, 'third_party', 'phonepe_payment_sdk', 'pubspec.yaml'),
      'utf8'
    );
    const ver = extractYamlVersion(sdkPubspec, /^version:\s*([^\s+#]+)/m);
    if (ver) return ver;
  } catch {
    // Try lockfile / app pubspec next.
  }
  // 2. Resolved phonepe_payment_sdk version in pubspec.lock
  try {
    const lockfile = fs.readFileSync(path.join(FLUTTER_ROOT, 'pubspec.lock'), 'utf8');
    const ver = extractYamlVersion(
      lockfile,
      /phonepe_payment_sdk:[\s\S]*?version:\s*"([^"]+)"/
    );
    if (ver) return ver;
  } catch {
    // Try app pubspec next.
  }
  // 3. Declared phonepe_payment_sdk dependency in pubspec.yaml
  try {
    const pubspec = fs.readFileSync(path.join(FLUTTER_ROOT, 'pubspec.yaml'), 'utf8');
    const depVer = extractYamlVersion(pubspec, /^\s*phonepe_payment_sdk:\s*([^\s#]+)/m);
    if (depVer) return depVer;
  } catch {
    // Fall back when outside monorepo (e.g. standalone serverless deploy).
  }
  return '3.0.3';
}

function parseRemoteUrl(raw) {
  if (!raw) return null;
  try {
    const parsed = new URL(String(raw).trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function findExistingFile(candidates) {
  for (const filePath of candidates) {
    if (!filePath) continue;
    try {
      const stat = fs.statSync(filePath);
      if (stat.isFile() && stat.size > 0) {
        return { filePath, sizeBytes: stat.size };
      }
    } catch {
      // Try next candidate.
    }
  }
  return null;
}

function resolvePlatformDownload(platform) {
  const kind = String(platform || '').toLowerCase();
  if (kind !== 'apk' && kind !== 'ipa') return null;

  const version = getMobileAppVersion();
  const appBaseName = `phonepe_flutter_${version}`;
  const fileName = `${appBaseName}.${kind}`;
  const contentType =
    kind === 'apk' ? 'application/vnd.android.package-archive' : 'application/octet-stream';

  const remoteUrl = parseRemoteUrl(
    kind === 'apk' ? process.env.APK_DOWNLOAD_URL : process.env.IPA_DOWNLOAD_URL
  );
  if (remoteUrl) {
    return {
      platform: kind,
      version,
      appName: appBaseName,
      fileName,
      contentType,
      available: true,
      source: 'remote',
      url: `/api/downloads/${kind}`,
      remoteUrl,
      filePath: null,
      sizeBytes: null,
    };
  }

  const candidates =
    kind === 'apk'
      ? [
          process.env.APK_FILE_PATH,
          path.join(FLUTTER_ROOT, 'build', 'app', 'outputs', 'flutter-apk', fileName),
          path.join(FLUTTER_ROOT, 'build', 'app', 'outputs', 'flutter-apk', 'app-release.apk'),
          path.join(FLUTTER_ROOT, 'build', 'app', 'outputs', 'flutter-apk', 'app-profile.apk'),
          path.join(FLUTTER_ROOT, 'build', 'app', 'outputs', 'flutter-apk', 'app-debug.apk'),
          path.join(APP_ROOT, 'downloads', fileName),
        ]
      : [
          process.env.IPA_FILE_PATH,
          path.join(FLUTTER_ROOT, 'build', 'ios', 'ipa', fileName),
          path.join(FLUTTER_ROOT, 'build', 'ios', 'ipa', 'phonepe-pg-app.ipa'),
          path.join(FLUTTER_ROOT, 'build', 'ios', 'ipa', 'Runner.ipa'),
          path.join(APP_ROOT, 'downloads', fileName),
        ];

  const found = findExistingFile(candidates);
  return {
    platform: kind,
    version,
    appName: appBaseName,
    fileName,
    contentType,
    available: Boolean(found),
    source: found ? 'local' : null,
    url: `/api/downloads/${kind}`,
    remoteUrl: null,
    filePath: found ? found.filePath : null,
    sizeBytes: found ? found.sizeBytes : null,
  };
}

function getDownloadsMeta() {
  const apk = resolvePlatformDownload('apk');
  const ipa = resolvePlatformDownload('ipa');
  return {
    version: apk.version,
    appName: apk.appName,
    apk: {
      available: apk.available,
      url: apk.url,
      fileName: apk.fileName,
      sizeBytes: apk.sizeBytes,
      source: apk.source,
    },
    ipa: {
      available: ipa.available,
      url: ipa.url,
      fileName: ipa.fileName,
      sizeBytes: ipa.sizeBytes,
      source: ipa.source,
    },
  };
}

function sendPlatformDownload(req, res, platform) {
  const resolved = resolvePlatformDownload(platform);
  if (!resolved) {
    res.status(400).json({ ok: false, error: 'Unsupported download type. Expected apk or ipa.' });
    return;
  }

  if (!resolved.available) {
    const buildHint =
      resolved.platform === 'apk'
        ? 'Run `flutter build apk --debug` in phonepe-flutter-app or set APK_DOWNLOAD_URL.'
        : 'Run `flutter build ios --debug --no-codesign` and package into build/ios/ipa/ or set IPA_DOWNLOAD_URL.';
    res.status(404).json({
      ok: false,
      error: `${resolved.fileName} is not built or configured on this server. ${buildHint}`,
    });
    return;
  }

  if (resolved.source === 'remote' && resolved.remoteUrl) {
    res.setHeader('Cache-Control', 'no-cache');
    res.redirect(302, resolved.remoteUrl);
    return;
  }

  res.setHeader('Content-Type', resolved.contentType);
  res.setHeader('Content-Length', String(resolved.sizeBytes));
  res.setHeader('Content-Disposition', `attachment; filename="${resolved.fileName}"`);
  res.setHeader('Cache-Control', 'no-cache');

  if (req.method === 'HEAD') {
    res.status(200).end();
    return;
  }

  const stream = fs.createReadStream(resolved.filePath);
  stream.on('error', (err) => {
    if (!res.headersSent) {
      res.status(500).json({ ok: false, error: `Failed to read ${resolved.fileName}: ${err.message}` });
    } else {
      res.destroy(err);
    }
  });
  stream.pipe(res);
}

module.exports = {
  getMobileAppVersion,
  resolvePlatformDownload,
  getDownloadsMeta,
  sendPlatformDownload,
};
