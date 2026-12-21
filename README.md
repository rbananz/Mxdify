# Mxdify — make Spotify yours

Themes, animated effects and extensions that live **inside the official Spotify app**. It works in both the desktop app and the web player, and nothing runs as a separate program. Everything is changed live from an in-app panel. Click the **Customize** button in Spotify's top bar, or press **Ctrl + Alt + P**.

## Install (one command, like Spicetify)

**Windows:** open **PowerShell** (press Start, type `PowerShell`, press Enter), paste this line and press Enter. No admin rights needed.

```powershell
iwr -useb https://raw.githubusercontent.com/rbananz/Mxdify/main/install.ps1 | iex
```

**macOS and Linux:** paste this into **Terminal**.

```sh
curl -fsSL https://raw.githubusercontent.com/rbananz/Mxdify/main/install.sh | sh
```

**Web player:** download the `Mxdify-WebExtension` zip from the latest release, unzip it, open `chrome://extensions`, turn on Developer mode, click **Load unpacked**, and choose the folder.

There's no setup `.exe` to download. Files fetched by PowerShell or curl don't get the "downloaded from the internet" mark, so the browser's download warning and the "Windows protected your PC" screen don't appear. Spicetify installs the same way.

