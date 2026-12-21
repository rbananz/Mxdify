#!/usr/bin/env bash
# Builds everything a release needs into dist/. People install with one command, like Spicetify:
#   Windows (PowerShell):  iwr -useb https://raw.githubusercontent.com/<you>/mxdify/main/install.ps1 | iex
#   macOS / Linux:         curl -fsSL https://raw.githubusercontent.com/<you>/mxdify/main/install.sh | sh
# Release files: Mxdify-Windows.zip · Mxdify-bin-<os>-<arch> · Mxdify-WebExtension-<v>.zip · SHA256SUMS.txt/.sig
# · install.ps1 · install.sh. There's no setup .exe to download, so no browser or SmartScreen download warning.
# Needs: Go 1.22+, zip, openssl.
set -euo pipefail
cd "$(dirname "$0")"
V=$(grep -oP "const BUILT_VERSION = '\K[^']+" runtime/mxdify.js | head -1)
rm -rf dist && mkdir -p dist/bin dist/live
REPO="${MXDIFY_REPO:-rbananz/Mxdify}"

# ---- Live updates -------------------------------------------------------------------------
# Every build is signed with your live-update key so installed copies can trust what you publish.
# The key comes from $MXDIFY_LIVE_KEY (PEM text — a GitHub secret in CI) or keys/live-signing-key.pem.
# The first local build creates that file. KEEP IT PRIVATE and keep using the same one: copies that
# are out there only accept updates signed with it.  (gh secret set MXDIFY_LIVE_KEY < keys/live-signing-key.pem)
KEYF=""
if [ -n "${MXDIFY_LIVE_KEY:-}" ]; then
  KEYF=$(mktemp); printf '%s\n' "$MXDIFY_LIVE_KEY" > "$KEYF"
elif [ -f keys/live-signing-key.pem ]; then
  KEYF=keys/live-signing-key.pem
elif [ -z "${GITHUB_ACTIONS:-}" ]; then
  mkdir -p keys && openssl ecparam -name prime256v1 -genkey -noout -out keys/live-signing-key.pem 2>/dev/null
  chmod 600 keys/live-signing-key.pem; KEYF=keys/live-signing-key.pem
  echo "  created keys/live-signing-key.pem — keep it private and back it up"
fi
PUB="__MXDIFY_LIVE_PUBKEY__"
if [ -n "$KEYF" ]; then PUB=$(openssl ec -in "$KEYF" -pubout -outform DER 2>/dev/null | base64 -w0); else echo "  ! no MXDIFY_LIVE_KEY secret — this build can't receive live updates"; fi
sed -e "s#'__MXDIFY_REPO__'#'$REPO'#" -e "s#'__MXDIFY_LIVE_PUBKEY__'#'$PUB'#" runtime/mxdify.js > dist/live/mxdify.js
cp dist/live/mxdify.js patcher/assets/mxdify.js
cp dist/live/mxdify.js extension/mxdify.js
if [ -n "$KEYF" ]; then
  SHA=$(sha256sum dist/live/mxdify.js | cut -d' ' -f1)
  MIN="${MXDIFY_MIN_SHELL:-2.7.0}"   # raise this when an update needs a newer installer (new helper features)
  NOTES=""; [ -f release-notes.txt ] && NOTES=$(cat release-notes.txt)
  printf 'mxdify-live\n%s\n%s\n%s' "$V" "$SHA" "$MIN" | openssl dgst -sha256 -sign "$KEYF" > dist/live/.sig.der
  V="$V" SHA="$SHA" MIN="$MIN" NOTES="$NOTES" python3 - <<'PY'
import json, os, base64, datetime
der = open('dist/live/.sig.der', 'rb').read()
# DER ECDSA signature -> raw r||s (what WebCrypto expects)
def rd(b, i):
    assert b[i] == 0x02; n = b[i + 1]; v = b[i + 2:i + 2 + n]; return v, i + 2 + n
_, i = der[0], 2 if der[1] < 0x80 else 3
r, i = rd(der, i); s_, i = rd(der, i)
raw = r.lstrip(b'\0').rjust(32, b'\0') + s_.lstrip(b'\0').rjust(32, b'\0')
m = {'v': os.environ['V'], 'sha256': os.environ['SHA'], 'minShell': os.environ['MIN'], 'file': 'mxdify.js',
     'notes': os.environ.get('NOTES', '')[:400], 'published': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
     'sig': base64.b64encode(raw).decode()}
json.dump(m, open('dist/live/manifest.json', 'w'), indent=1)
PY
  rm -f dist/live/.sig.der
fi
sed -i "s/const version = \".*\"/const version = \"$V\"/" patcher/main.go
sed -i "s/\"version\": \"[^\"]*\"/\"version\": \"$V\"/" extension/manifest.json

echo "• building patcher"
( cd patcher
  UPD="-X main.updateRepo=$REPO"; [ "$PUB" != "__MXDIFY_LIVE_PUBKEY__" ] && UPD="$UPD -X main.updateKey=$PUB"
  B() { GOOS=$1 GOARCH=$2 go build -trimpath -ldflags "-s -w $UPD $4" -o "../dist/bin/$3" . ; }
  # Windows file details (publisher, description, version, icon, manifest). Unnamed, iconless files
  # look suspicious to antivirus heuristics and to people; these are what Properties → Details shows.
  winres() { # $1 file name, $2 description
    { command -v llvm-rc >/dev/null && command -v x86_64-w64-mingw32-windres >/dev/null; } || { echo "  (skipping Windows file details: needs llvm-rc and binutils-mingw-w64-x86-64)"; return; }
    local n="${V//./,}"; local R; R=$(mktemp -d)
    cp ../installer/windows/mxdify.ico "$R/app.ico"
    cat > "$R/app.manifest" <<MAN
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <assemblyIdentity type="win32" name="Mxdify.$1" version="$V.0"/>
  <description>$2</description>
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3"><security><requestedPrivileges>
    <requestedExecutionLevel level="asInvoker" uiAccess="false"/>
  </requestedPrivileges></security></trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1"><application>
    <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/>
  </application></compatibility>
</assembly>
MAN
    cat > "$R/app.rc" <<RC
1 VERSIONINFO
FILEVERSION $n,0
PRODUCTVERSION $n,0
FILEFLAGSMASK 0x3f
FILEFLAGS 0x0
FILEOS 0x40004
FILETYPE 0x1
FILESUBTYPE 0x0
BEGIN
  BLOCK "StringFileInfo"
  BEGIN
    BLOCK "040904b0"
    BEGIN
      VALUE "CompanyName", "${SIGN_NAME:-Mxdify (open source)}"
      VALUE "FileDescription", "$2"
      VALUE "FileVersion", "$V"
      VALUE "InternalName", "${1%.exe}"
      VALUE "LegalCopyright", "MIT License"
      VALUE "OriginalFilename", "$1"
      VALUE "ProductName", "Mxdify"
      VALUE "ProductVersion", "$V beta"
      VALUE "Comments", "Themes and visualizers for the Spotify desktop app. Not made by or affiliated with Spotify AB."
    END
  END
  BLOCK "VarFileInfo"
  BEGIN
    VALUE "Translation", 0x409, 1200
  END
END
1 ICON "app.ico"
1 24 "app.manifest"
RC
    # llvm-rc preprocesses on its own (GNU windres would need a C compiler); windres turns the .res into an object Go links in.
    ( cd "$R" && llvm-rc /fo app.res app.rc && x86_64-w64-mingw32-windres -J res -i app.res -O coff -o rsrc_windows_amd64.syso ) \
      && cp "$R/rsrc_windows_amd64.syso" . || { echo "  Windows file details failed"; exit 1; }
    rm -rf "$R"
  }
  winres mxdify.exe "Mxdify for Spotify: installs and removes Mxdify"
  B windows amd64 mxdify.exe ""
  winres mxdify-repair.exe "Mxdify helper: Discord status, visualizer sound levels, repairs Mxdify after Spotify updates"
  B windows amd64 mxdify-repair.exe "-H windowsgui"
  rm -f rsrc_windows_amd64.syso
  B darwin  arm64 mxdify-macos-arm64 ""
  B darwin  amd64 mxdify-macos-x64 ""
  B linux   amd64 mxdify-linux-x64 ""
  B linux   arm64 mxdify-linux-arm64 "" )

# Optional code signing (removes "Unknown publisher" and lets Windows build trust in the downloads).
#   a) A certificate file:
#        SIGN_PFX=/path/cert.pfx SIGN_PASS=secret SIGN_NAME="Your Name" ./build.sh
#   b) Azure Artifact Signing (about $10 a month; individuals in the US and Canada). Needs jsign (https://ebourg.github.io/jsign/):
#        AZURE_SIGN_ENDPOINT=eus.codesigning.azure.net AZURE_SIGN_ACCOUNT=my-account AZURE_SIGN_PROFILE=my-profile \
#        AZURE_SIGN_TOKEN=$(az account get-access-token --resource https://codesigning.azure.net --query accessToken -o tsv) \
#        SIGN_NAME="Your Name" ./build.sh
#      (.github/workflows/release.yml does this for you once the AZURE_* secrets are set.)
if [ -n "${AZURE_SIGN_ACCOUNT:-}" ]; then
  JSIGN="${JSIGN:-jsign}"
  command -v "${JSIGN%% *}" >/dev/null || [ -f "${JSIGN##* }" ] || { echo "jsign is required for Azure Artifact Signing"; exit 1; }
  [ -n "${AZURE_SIGN_TOKEN:-}" ] && [ -n "${AZURE_SIGN_PROFILE:-}" ] && [ -n "${AZURE_SIGN_ENDPOINT:-}" ] || { echo "Set AZURE_SIGN_ENDPOINT, AZURE_SIGN_PROFILE and AZURE_SIGN_TOKEN too"; exit 1; }
  SIGNER="$PWD/dist/.sign.sh"
  HOST="${AZURE_SIGN_ENDPOINT#https://}"; HOST="${HOST%/}"
  cat > "$SIGNER" <<SIG
#!/usr/bin/env bash
set -e
$JSIGN --storetype TRUSTEDSIGNING --keystore "$HOST" --storepass "\$MXDIFY_SIGN_PASS" --alias "$AZURE_SIGN_ACCOUNT/$AZURE_SIGN_PROFILE" \
  --tsaurl http://timestamp.acs.microsoft.com --tsmode RFC3161 --name "Mxdify for Spotify" --replace "\$1" >/dev/null
SIG
  chmod +x "$SIGNER"
  export MXDIFY_SIGN_PASS="$AZURE_SIGN_TOKEN"
  for f in dist/bin/mxdify.exe dist/bin/mxdify-repair.exe; do "$SIGNER" "$f"; done
  echo "  signing with Azure Artifact Signing (${SIGN_NAME:-$AZURE_SIGN_ACCOUNT})"
elif [ -n "${SIGN_PFX:-}" ]; then
  command -v osslsigncode >/dev/null || { echo "osslsigncode is required for signing"; exit 1; }
  SIGNER="$PWD/dist/.sign.sh"
  cat > "$SIGNER" <<SIG
#!/usr/bin/env bash
set -e
rm -f "\$1.signed"
osslsigncode sign -pkcs12 "$SIGN_PFX" -pass "\$MXDIFY_SIGN_PASS" -n "Mxdify for Spotify" -t http://timestamp.digicert.com -h sha256 -in "\$1" -out "\$1.signed" 2>/dev/null \\
  || { echo "  (timestamp server unreachable — signing without timestamp)" >&2; rm -f "\$1.signed"; osslsigncode sign -pkcs12 "$SIGN_PFX" -pass "\$MXDIFY_SIGN_PASS" -n "Mxdify for Spotify" -h sha256 -in "\$1" -out "\$1.signed" >/dev/null; }
mv "\$1.signed" "\$1"
SIG
  chmod +x "$SIGNER"
  export MXDIFY_SIGN_PASS="${SIGN_PASS:-}"
  for f in dist/bin/mxdify.exe dist/bin/mxdify-repair.exe; do "$SIGNER" "$f"; done
  echo "  signing enabled (${SIGN_NAME:-certificate})"
fi

rm -f dist/.sign.sh

echo "• packaging the one-line installs"
# Set MXDIFY_REPO=owner/repo (GitHub Actions does this for you) so install.ps1 knows where releases live.
W=$(mktemp -d)
cp dist/bin/mxdify.exe dist/bin/mxdify-repair.exe installer/windows/mxdify.ico installer/windows/uninstall.ps1 "$W/"
cp installer/windows/GettingStarted.txt "$W/Getting started.txt"
cp installer/windows/SAFETY.txt "$W/What Mxdify changes.txt"
cp -r extension "$W/extension"
printf '%s\r\n' "$V" > "$W/VERSION.txt"
( cd "$W" && zip -qr "$OLDPWD/dist/Mxdify-Windows.zip" . )
rm -rf "$W"
sed "s#__REPO__#$REPO#g" installer/windows/install.ps1 > dist/install.ps1
sed "s#__REPO__#$REPO#g" installer/unix/install.sh > dist/install.sh
cp dist/install.ps1 install.ps1; cp dist/install.sh install.sh # the one-line installs fetch these from the repo root
# Mac and Linux: the bare program files, for the one-line installer and for self-updates
for f in dist/bin/mxdify-linux-* dist/bin/mxdify-macos-*; do cp "$f" "dist/Mxdify-bin-${f#dist/bin/mxdify-}"; done

echo "• packaging the web player extension"
( cd extension && zip -qr "../dist/Mxdify-WebExtension-$V.zip" . )
( cd dist && sha256sum Mxdify-* > SHA256SUMS.txt && cat SHA256SUMS.txt )
# signed checksums: the app-file updater (mxdify-repair.exe) only installs downloads listed here
if [ -n "$KEYF" ]; then openssl dgst -sha256 -sign "$KEYF" dist/SHA256SUMS.txt | base64 -w0 > dist/SHA256SUMS.sig; fi
case "$KEYF" in /tmp/*) rm -f "$KEYF";; esac
echo "✔ done → dist/"
