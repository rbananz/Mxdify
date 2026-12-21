#!/bin/sh
# Mxdify for Spotify: one-line installer for macOS and Linux.
#
#   curl -fsSL https://raw.githubusercontent.com/rbananz/Mxdify/main/install.sh | sh
#
# What it does (no admin rights needed, unless Spotify itself lives in a system folder):
#   1. downloads the Mxdify program for this computer from the latest GitHub release
#   2. checks it against SHA256SUMS.txt from the same release (installs nothing if it doesn't match)
#   3. puts it in ~/.local/share/mxdify (Linux) or ~/Library/Application Support/Mxdify (Mac)
#   4. adds Mxdify to Spotify (Spotify's original files are backed up first)
#   5. starts the helper at login: it keeps Mxdify up to date and puts it back after Spotify updates
#   6. adds the `mxdify` command (mxdify update, mxdify restore, mxdify status, ...)
# Run the same line again any time to update. To remove everything:
#   curl -fsSL https://raw.githubusercontent.com/rbananz/Mxdify/main/install.sh | sh -s -- uninstall
set -u

REPO='rbananz/Mxdify'
BASE="${MXDIFY_BASE:-https://github.com/$REPO/releases/latest/download}"
say() { printf '%s\n' "$*"; }
die() { say ""; say "  ✖ $*"; say ""; exit 1; }

case "$(uname -s)" in
  Linux)  OS=linux; DIR="${XDG_DATA_HOME:-$HOME/.local/share}/mxdify" ;;
  Darwin) OS=macos; DIR="$HOME/Library/Application Support/Mxdify" ;;
  *)      die "This installer is for macOS and Linux. On Windows use the PowerShell line." ;;
esac
case "$(uname -m)" in
  x86_64|amd64)  ARCH=x64 ;;
  arm64|aarch64) ARCH=arm64 ;;
  *)             die "Unsupported processor: $(uname -m)" ;;
esac
EXE="$DIR/mxdify"
LINK_DIR="$HOME/.local/bin"
AUTOSTART="${XDG_CONFIG_HOME:-$HOME/.config}/autostart/mxdify-discord.desktop"
AGENT="$HOME/Library/LaunchAgents/com.mxdify.discord.plist"

stop_helper() { pkill -f "mxdify presence" 2>/dev/null || true; }

if [ "${1:-}" = "uninstall" ]; then
  say ""; say "  Removing Mxdify…"
  stop_helper
  [ -x "$EXE" ] && "$EXE" restore
  rm -f "$AUTOSTART" "$LINK_DIR/mxdify"
  if [ "$OS" = macos ]; then launchctl unload "$AGENT" 2>/dev/null; rm -f "$AGENT"; fi
  rm -rf "$DIR"
  say "  ✔ Spotify is back to normal and Mxdify has been removed."; say ""
  exit 0
fi

say ""
say "  Mxdify for Spotify"
say "  Themes, animated scenes, 3D visualizers, lyrics and more for the Spotify desktop app."
say ""

command -v curl >/dev/null 2>&1 || die "curl is needed."
TMP=$(mktemp -d) || die "Couldn't make a temporary folder."
trap 'rm -rf "$TMP"' EXIT
NAME="Mxdify-bin-$OS-$ARCH"

say "  Downloading the latest version…"
curl -fsSL "$BASE/$NAME" -o "$TMP/mxdify" || die "Download failed. Check your connection and try again."
curl -fsSL "$BASE/SHA256SUMS.txt" -o "$TMP/sums" || die "Couldn't download SHA256SUMS.txt. Nothing was installed."
WANT=$(awk -v n="$NAME" '{ f = $2; sub(/^\*/, "", f); if (f == n) print $1 }' "$TMP/sums")
[ -n "$WANT" ] || die "The download couldn't be checked (not in SHA256SUMS.txt). Nothing was installed."
if command -v sha256sum >/dev/null 2>&1; then GOT=$(sha256sum "$TMP/mxdify" | cut -d' ' -f1); else GOT=$(shasum -a 256 "$TMP/mxdify" | cut -d' ' -f1); fi
[ "$WANT" = "$GOT" ] || die "The download was damaged or changed (checksum mismatch). Nothing was installed."
say "  Download verified."

stop_helper
mkdir -p "$DIR" || die "Couldn't create $DIR"
cp "$TMP/mxdify" "$EXE.new" && chmod 755 "$EXE.new" && mv -f "$EXE.new" "$EXE" || die "Couldn't write $EXE"
VER=$("$EXE" version 2>/dev/null || echo "?")
printf '%s\n' "$VER" > "$DIR/VERSION.txt"

# the `mxdify` command
mkdir -p "$LINK_DIR" && ln -sf "$EXE" "$LINK_DIR/mxdify"

say "  Adding Mxdify to Spotify (Spotify will close for a moment)…"
"$EXE" apply; CODE=$?
if [ $CODE -eq 3 ] && [ "$OS" = linux ]; then
  # Spotify lives in a system folder (e.g. /opt or /usr/share): it needs your password once.
  say ""
  say "  Spotify is installed in a system folder, so this needs your password once."
  if [ -r /dev/tty ] && command -v sudo >/dev/null 2>&1; then
    sudo "$EXE" apply --no-restart < /dev/tty; CODE=$?
    say "  Tip: Spotify updates in that folder also need the password, so automatic repair can't"
    say "  put Mxdify back there. Run 'mxdify apply' after a Spotify update, or use the Flatpak version."
  fi
fi

# the helper: starts at login; Discord status, visualizers, updates and auto-repair after Spotify updates
if [ "$OS" = linux ]; then
  mkdir -p "$(dirname "$AUTOSTART")"
  printf '[Desktop Entry]\nType=Application\nName=Mxdify helper\nExec="%s" presence --quiet\nNoDisplay=true\nX-GNOME-Autostart-enabled=true\n' "$EXE" > "$AUTOSTART"
  (nohup "$EXE" presence --quiet >/dev/null 2>&1 &)
else
  mkdir -p "$(dirname "$AGENT")"
  cat > "$AGENT" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.mxdify.discord</string>
  <key>ProgramArguments</key><array><string>$EXE</string><string>presence</string><string>--quiet</string></array>
  <key>RunAtLoad</key><true/><key>KeepAlive</key><false/>
</dict></plist>
PLIST
  launchctl unload "$AGENT" 2>/dev/null; launchctl load "$AGENT" 2>/dev/null
fi

say ""
case $CODE in
  0) say "  ✔ Done! Mxdify $VER is installed."
     if [ "$OS" = macos ]; then say "  In Spotify press ⌘ ⌥ P (or click Customize at the top right) to pick a theme."
     else say "  In Spotify press Ctrl+Alt+P (or click Customize at the top right) to pick a theme."; fi
     say ""
     say "  It updates itself, and comes back by itself after Spotify updates."
     say "  Commands:  mxdify update · mxdify restore · mxdify apply · mxdify status" ;;
  2) say "  Mxdify is installed, but Spotify desktop wasn't found. Open Spotify once, then run: mxdify apply" ;;
  *) say "  Mxdify is installed, but adding it to Spotify failed (error $CODE). Try: mxdify apply" ;;
esac
case ":$PATH:" in *":$LINK_DIR:"*) ;; *) say ""; say "  To use the mxdify command, add $LINK_DIR to your PATH (or open a new terminal)." ;; esac
say ""
