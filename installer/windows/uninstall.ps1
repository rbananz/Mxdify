# Mxdify for Spotify - uninstaller (used by Settings > Apps and the Start menu shortcut).
# Restores Spotify's original files, removes the sign-in helpers, shortcuts and this folder.
param([switch]$Quiet)

$ErrorActionPreference = 'Continue'
$Dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$App = 'Mxdify for Spotify'

if (-not $Quiet) {
  Add-Type -AssemblyName PresentationFramework
  $answer = [System.Windows.MessageBox]::Show('Remove Mxdify and restore Spotify to its original files?', $App, 'YesNo', 'Question')
  if ($answer -ne 'Yes') { return }
}

Get-Process -Name 'mxdify-repair' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 300

$exe = Join-Path $Dir 'mxdify.exe'
if (Test-Path $exe) { & $exe restore }

$run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
Remove-ItemProperty -Path $run -Name 'MxdifyForSpotify' -ErrorAction SilentlyContinue
Remove-ItemProperty -Path $run -Name 'MxdifyDiscord' -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\MxdifyForSpotify' -Recurse -ErrorAction SilentlyContinue

# take the `mxdify` command back out of PATH
$userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if ($userPath) {
  $kept = ($userPath -split ';') | Where-Object { $_ -and ($_.TrimEnd('\') -ine $Dir.TrimEnd('\')) }
  [Environment]::SetEnvironmentVariable('Path', ($kept -join ';'), 'User')
}
Remove-Item -Path (Join-Path ([Environment]::GetFolderPath('Programs')) $App) -Recurse -Force -ErrorAction SilentlyContinue

if (-not $Quiet) {
  [System.Windows.MessageBox]::Show('Spotify is back to normal and Mxdify has been removed.', $App) | Out-Null
}

# This script lives in the folder being removed, so delete it a moment after we exit.
$q = [char]34
Start-Process -FilePath 'cmd.exe' -ArgumentList ('/c timeout /t 2 /nobreak >nul & rmdir /s /q ' + $q + $Dir + $q) -WindowStyle Hidden
