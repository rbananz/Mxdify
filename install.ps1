# Mxdify for Spotify - one-line installer for Windows.
#
#   iwr -useb https://raw.githubusercontent.com/rbananz/Mxdify/main/install.ps1 | iex
#
# What it does (no admin rights needed):
#   1. downloads the latest Mxdify-Windows.zip from this project's GitHub releases
#   2. checks it against SHA256SUMS.txt from the same release
#   3. unpacks it to %LOCALAPPDATA%\Programs\Mxdify
#   4. adds Mxdify to Spotify (Spotify's original files are backed up first)
#   5. adds a Start menu folder, an entry in Settings > Apps, and the helper that starts when you sign in
#      (it keeps Mxdify up to date and puts it back after Spotify updates itself)
#   6. adds the `mxdify` command to your terminal (mxdify update, mxdify restore, mxdify status, ...)
# Run the same line again any time to update.
# Remove it any time from Settings > Apps > Mxdify for Spotify.

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072

  $Repo      = 'rbananz/Mxdify'
  $App       = 'Mxdify for Spotify'
  $Base      = "https://github.com/$Repo/releases/latest/download"
  $Dir       = Join-Path $env:LOCALAPPDATA 'Programs\Mxdify'
  $UninstKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\MxdifyForSpotify'
  $RunKey    = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'

  function Say([string]$Text, [string]$Color = 'Gray') { Write-Host $Text -ForegroundColor $Color }

  Say ''
  Say '  Mxdify for Spotify' 'Magenta'
  Say '  Themes, animated scenes, lyrics and more for the Spotify desktop app.' 'DarkGray'
  Say ''

  try {
    # --- Spotify must be the regular desktop app -----------------------------------------
    if (-not (Test-Path (Join-Path $env:APPDATA 'Spotify\Spotify.exe'))) {
      $store = Get-ChildItem (Join-Path $env:LOCALAPPDATA 'Packages') -Filter 'SpotifyAB.SpotifyMusic_*' -ErrorAction SilentlyContinue
      if ($store) {
        Say '  You have the Microsoft Store version of Spotify. Windows locks its files, so Mxdify cannot change it.' 'Yellow'
        Say '  Install Spotify from https://www.spotify.com/download/windows/ (same account and playlists), then run this again.' 'Yellow'
      } else {
        Say '  Spotify desktop was not found.' 'Yellow'
        Say '  Install it from https://www.spotify.com/download/windows/, open it once, then run this again.' 'Yellow'
      }
      return
    }

    # --- download and verify ---------------------------------------------------------------
    $tmp = Join-Path ([IO.Path]::GetTempPath()) ('mxdify-' + [Guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $tmp | Out-Null
    try {
      $zip = Join-Path $tmp 'Mxdify-Windows.zip'
      Say '  Downloading the latest version...'
      Invoke-WebRequest "$Base/Mxdify-Windows.zip" -OutFile $zip -UseBasicParsing
      $sumsFile = Join-Path $tmp 'SHA256SUMS.txt'
      Invoke-WebRequest "$Base/SHA256SUMS.txt" -OutFile $sumsFile -UseBasicParsing
      $line = Get-Content $sumsFile | Where-Object { $_ -match 'Mxdify-Windows\.zip\s*$' } | Select-Object -First 1
      if (-not $line) { throw 'The download could not be checked (it is not listed in SHA256SUMS.txt). Nothing was installed.' }
      $want = ($line.Trim() -split '\s+')[0].ToLower()
      $got  = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
      if ($want -ne $got) { throw 'The download was damaged or changed (checksum mismatch). Nothing was installed.' }
      Say '  Download verified.' 'DarkGray'

      # stop the background helper so its file can be replaced
      Get-Process -Name 'mxdify-repair' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
      Start-Sleep -Milliseconds 400
      New-Item -ItemType Directory -Path $Dir -Force | Out-Null
      Expand-Archive -Path $zip -DestinationPath $Dir -Force
    } finally {
      Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
    }

    $ver = '0'
    $verFile = Join-Path $Dir 'VERSION.txt'
    if (Test-Path $verFile) { $ver = (Get-Content $verFile -TotalCount 1).Trim() }

    # --- add Mxdify to Spotify -------------------------------------------------------------
    Say '  Adding Mxdify to Spotify (Spotify will close for a moment)...'
    $exe = Join-Path $Dir 'mxdify.exe'
    & $exe apply --log (Join-Path $Dir 'install.log')
    $code = $LASTEXITCODE

    # --- register: Settings > Apps, Start menu, sign-in helpers --------------------------
    $q = [char]34
    $uninstallCmd = 'powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ' + $q + (Join-Path $Dir 'uninstall.ps1') + $q
    New-Item -Path $UninstKey -Force | Out-Null
    Set-ItemProperty -Path $UninstKey -Name 'DisplayName'          -Value $App
    Set-ItemProperty -Path $UninstKey -Name 'DisplayVersion'       -Value $ver
    Set-ItemProperty -Path $UninstKey -Name 'Publisher'            -Value 'Mxdify (open source)'
    Set-ItemProperty -Path $UninstKey -Name 'DisplayIcon'          -Value (Join-Path $Dir 'mxdify.ico')
    Set-ItemProperty -Path $UninstKey -Name 'InstallLocation'      -Value $Dir
    Set-ItemProperty -Path $UninstKey -Name 'UninstallString'      -Value $uninstallCmd
    Set-ItemProperty -Path $UninstKey -Name 'QuietUninstallString' -Value ($uninstallCmd + ' -Quiet')
    Set-ItemProperty -Path $UninstKey -Name 'NoModify'             -Value 1 -Type DWord
    Set-ItemProperty -Path $UninstKey -Name 'NoRepair'             -Value 1 -Type DWord

    $repair = Join-Path $Dir 'mxdify-repair.exe'
    Set-ItemProperty -Path $RunKey -Name 'MxdifyForSpotify' -Value ($q + $repair + $q + ' ensure --log ' + $q + (Join-Path $Dir 'repair.log') + $q)
    Set-ItemProperty -Path $RunKey -Name 'MxdifyDiscord'    -Value ($q + $repair + $q + ' presence --log ' + $q + (Join-Path $Dir 'discord.log') + $q)

    $menu = Join-Path ([Environment]::GetFolderPath('Programs')) $App
    New-Item -ItemType Directory -Path $menu -Force | Out-Null
    $shell = New-Object -ComObject WScript.Shell
    $lnk = $shell.CreateShortcut((Join-Path $menu 'Repair Mxdify (after a Spotify update).lnk'))
    $lnk.TargetPath = $repair; $lnk.Arguments = 'apply --notify'; $lnk.IconLocation = (Join-Path $Dir 'mxdify.ico'); $lnk.Save()
    $lnk = $shell.CreateShortcut((Join-Path $menu 'Uninstall Mxdify.lnk'))
    $lnk.TargetPath = 'powershell.exe'; $lnk.Arguments = '-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File ' + $q + (Join-Path $Dir 'uninstall.ps1') + $q
    $lnk.IconLocation = (Join-Path $Dir 'mxdify.ico'); $lnk.Save()
    $lnk = $shell.CreateShortcut((Join-Path $menu 'Getting started.lnk'))
    $lnk.TargetPath = (Join-Path $Dir 'Getting started.txt'); $lnk.Save()
    $lnk = $shell.CreateShortcut((Join-Path $menu 'Web player extension folder.lnk'))
    $lnk.TargetPath = (Join-Path $Dir 'extension'); $lnk.Save()

    # an older wizard install left its own uninstaller here; the entry above replaces it
    Remove-Item (Join-Path $Dir 'Uninstall Mxdify.exe') -Force -ErrorAction SilentlyContinue

    # the `mxdify` command, like `spicetify`: add this folder to your PATH (just for you)
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    if (-not $userPath) { $userPath = '' }
    if (-not (($userPath -split ';') | Where-Object { $_.TrimEnd('\') -ieq $Dir.TrimEnd('\') })) {
      [Environment]::SetEnvironmentVariable('Path', (($userPath.TrimEnd(';') + ';' + $Dir).TrimStart(';')), 'User')
    }
    if (-not (($env:Path -split ';') -contains $Dir)) { $env:Path = $env:Path.TrimEnd(';') + ';' + $Dir }

    Start-Process -FilePath $repair -ArgumentList ('presence --log ' + $q + (Join-Path $Dir 'discord.log') + $q) -WindowStyle Hidden

    Say ''
    switch ($code) {
      0 { Say "  Done! Mxdify $ver is installed." 'Green'
          Say '  In Spotify press Ctrl+Alt+P (or click Customize at the top right) to pick a theme.' 'Green'
          Say ''
          Say '  It updates itself, and comes back by itself after Spotify updates.' 'Gray'
          Say '  Commands (in any new terminal):' 'Gray'
          Say '    mxdify update      get the newest version now' 'DarkGray'
          Say '    mxdify restore     take Mxdify out of Spotify' 'DarkGray'
          Say '    mxdify apply       put it back in' 'DarkGray'
          Say '    mxdify status      check it' 'DarkGray' }
      2 { Say '  Mxdify is installed, but Spotify desktop was not found. Open Spotify once, then use Start > Mxdify for Spotify > Repair Mxdify.' 'Yellow' }
      3 { Say '  Mxdify is installed, but Windows would not let it update Spotify. Quit Spotify completely (tray icon > Quit), then use Start > Mxdify for Spotify > Repair Mxdify.' 'Yellow' }
      4 { Say '  Mxdify is installed, but this is the Microsoft Store version of Spotify, which Windows locks. Install Spotify from spotify.com, then use Repair Mxdify.' 'Yellow' }
      default { Say "  Mxdify is installed, but adding it to Spotify failed (error $code). Details: $Dir\install.log" 'Yellow' }
    }
    Say '  Remove it any time from Settings > Apps > Mxdify for Spotify.' 'DarkGray'
    Say ''
  } catch {
    Say ''
    Say ('  Install failed: ' + $_.Exception.Message) 'Red'
    Say '  Nothing in Spotify was changed. You can run the command again.' 'DarkGray'
    Say ''
  }
}
