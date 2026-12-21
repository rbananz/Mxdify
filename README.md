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

The script:
1. Downloads the latest release.
2. Checks it against `SHA256SUMS.txt`, and installs nothing if the checksum doesn't match.
3. Adds Mxdify to Spotify, after saving an untouched backup of Spotify's file.
4. Starts the background helper at sign-in. It keeps Mxdify up to date and puts it back after Spotify updates.
5. Adds the `mxdify` command to your terminal.

Run the same line again any time to repair or update straight away. Nothing else needs installing (no Node.js or Python).

### What it changes
- It adds **one script** to Spotify's UI bundle (`Apps/xpui.spa`), after saving an untouched backup next to it.
- It needs **no administrator rights** on Windows and installs per user to `%LOCALAPPDATA%\Programs\Mxdify` (`~/.local/share/mxdify` on Linux, `~/Library/Application Support/Mxdify` on macOS).
- **Nothing about you is collected.** Themes, settings and listening stats stay on your computer. Mxdify only goes online to:
  - check GitHub for updates (at sign-in and every few hours; `mxdify updates off` stops it),
  - load the Community gallery and the add-ons you install, from GitHub and jsDelivr, only when you open it,
  - load a web font from Google Fonts, if you pick one,
  - look up lyrics on lrclib.net (song title, artist and length), only after you turn on 3D Lyrics and agree,
  - check whether someone shared a profile style (sends GitHub that profile's Spotify ID), only if you turn on *See other people's styles*; it's off by default,
  - show your song in Discord, through the Discord app on your computer, if you set that up.
- **Code from other people needs your OK.** Community extensions and visualizers ask first, are pinned to the exact version you saw, and a changed copy is refused. Settings you paste in can't turn any of them on.
- Uninstalling puts Spotify's original file back **byte-for-byte**.

### Commands

| Command | What it does |
|---|---|
| `mxdify update` | Gets the newest Mxdify now and adds it to Spotify (also `mxdify upgrade`) |
| `mxdify apply` | Adds Mxdify to Spotify, or adds it again |
| `mxdify restore` | Takes Mxdify out and puts Spotify's original files back. This also turns auto-repair off. |
| `mxdify status` | Shows whether Mxdify is in Spotify right now |
| `mxdify auto on` / `off` | Whether Mxdify comes back by itself after Spotify updates (on by default) |
| `mxdify version` | Shows the version |

To remove everything:
- **Windows:** Settings → Apps → *Mxdify for Spotify*, or Start → *Mxdify for Spotify* → *Uninstall Mxdify*.
- **macOS and Linux:** `curl -fsSL https://raw.githubusercontent.com/rbananz/Mxdify/main/install.sh | sh -s -- uninstall`

### How updates work (all automatic, nothing to click)

- **Mxdify inside Spotify** updates itself within a few hours of a release. These are signed live updates, so you don't need to restart or reinstall.
- **The Mxdify program** (the helper and the `mxdify` command) checks for a new release when you sign in and then every 6 hours, on Windows, macOS and Linux. It swaps in the new files and restarts itself. It only installs files listed in the release's signed `SHA256SUMS.txt`, and refuses anything that doesn't match.
- **Spotify updates itself** and replaces its files, which removes Mxdify. The helper watches for this and puts Mxdify back on its own. If Spotify is installed in a system folder on Linux (for example `/opt`), it can't do this without your password. In that case, run `mxdify apply` after a Spotify update, or use the Flatpak version.

### Publishing (one time)

1. Push this project to https://github.com/rbananz/Mxdify (branch `main`). `install.ps1` and `install.sh` at the root are what the install commands download; `./build.sh` keeps them up to date.
2. Add the `MXDIFY_LIVE_KEY` secret (the contents of `keys/live-signing-key.pem`). It signs the updates.
3. Push a tag such as `git tag v0.3.1 && git push --tags`. `.github/workflows/release.yml` builds everything and publishes the release. Every install picks the release up automatically.

## Download warnings ("unknown publisher", "isn't commonly downloaded", "virus")

New, unsigned Windows programs get warnings from browsers, SmartScreen and sometimes Microsoft Defender, even when they're harmless. Mxdify also does things antivirus software watches for (changing another app's files, starting a helper at sign-in, listening to the speakers for visualizers), so it's worth doing all of these:

Since there's no `.exe` download any more, the browser and SmartScreen download warnings are gone. What can still happen is an antivirus flagging the program itself:

1. **Sign the programs.** Set up [Azure Artifact Signing](https://learn.microsoft.com/azure/artifact-signing/quickstart) (about $10 a month; individuals in the US and Canada can sign up). Microsoft checks your identity, then your name replaces "Unknown publisher". Add the `AZURE_*` and `SIGN_NAME` secrets listed in `.github/workflows/release.yml`, and every release is signed automatically (both programs inside `Mxdify-Windows.zip`). To sign locally instead, see the signing notes in `build.sh`. Signed files still show a warning for a while until they build up reputation; that's true for every kind of certificate.
2. **Report false virus detections.** If Defender flags a release, submit the file at <https://www.microsoft.com/wdsi/filesubmission> as a software developer, choose "Incorrectly detected as malware", and mention it's open source with a link to the repo. Do it for each release that gets flagged.
3. **Only share the install command,** never a loose `.exe`. It checks the checksum before installing anything.
4. **Keep releases on GitHub,** built by the release workflow. Each file then has a public build log and a checksum, which helps people (and reviewers) trust it.

The build already adds a name, description, version, icon and standard manifest to both Windows programs (`mxdify.exe`, `mxdify-repair.exe`); unnamed, iconless programs look more suspicious to antivirus software. It needs `llvm-rc` and `binutils-mingw-w64-x86-64`, which the release workflow installs.

## Beta

Mxdify is in beta, so its version numbers stay below 1.0. Versions 2.0 to 2.8.1 were earlier builds under the old numbering; they count as older than 0.2, so updates still go the right way.

## New in 0.2 (beta)

- **Visualizers.** Look → Visualizer, the button next to 3D lyrics in the player bar, or Ctrl+Alt+V. Eight built in (Halo, Neon bars, Pulsar, Oscilloscope, Starburst, Aurora waves, Retro EQ, Orbit), full screen with song info and controls, or behind Spotify as a wallpaper (Background → Visualizer). The player-bar button shows tiny live bars while music plays.
  - **They hear the real music** on Windows and Linux: Mxdify's helper listens to what your speakers play (WASAPI loopback on Windows; PulseAudio/PipeWire monitor on Linux), turns it into 64 frequency bands, a waveform, loudness and beats, and sends only those numbers to Spotify over 127.0.0.1, 60 times a second. It only listens while a visualizer is on screen, and nothing is recorded or sent anywhere. Visualizers follow Spotify's play/pause, so other apps' sounds don't move them while Spotify is paused. On a Mac and in the web player without the helper, they move with a stand-in.
  - **Make your own:** a code editor with a live preview that updates as you type, a blank template, and every built-in available to remix. Share it through Community (Create → Visualizer makes the package and a preview picture); other people install it from Browse → Visualizers after a consent prompt, because it's code. See [CREATORS.md](CREATORS.md#visualizers).
- **Mxdify gets its own page in Spotify.** Clicking Customize opens Mxdify in Spotify's main area, like apps in Spicetify, with tabs across the top: Home, Insights, Look, Community, Tweak and More. Your library and the player stay usable, and clicking anything that navigates takes you there. To get the floating window back, click the window button in the page's top bar, or go to Extras → Open Mxdify as → Window.
- **Works with Spotify's newer layout.** Recent Spotify builds renamed their layout areas (the main area is now `#main-view` instead of `.Root__main-view`). Mxdify finds both, so the page, panel corners, gaps, glass and the floating player bar work on newer builds too.
- **Sharp previews.** Theme and scene cards are drawn at your screen's full resolution once they scroll into view.
- **Insights counts artists with "&" in their name as one artist** (for example Simon & Garfunkel).
- **0.2.3: more profile features** (Mxdify → Profile; only you see them unless noted):
  - **Visualizer banner:** any visualizer as your banner, moving with the song you're playing. People who see your shared style get a gradient instead.
  - **Beat ring:** a ring around your photo that grows with the bass and flashes on each beat. Shared styles show it as the Pulse ring.
  - **Status:** Focusing, Studying, At the gym, Chilling, Gaming, Party mode, On the road, Winding down, or your own words, with an optional note. It can clear itself after 1 hour, 4 hours or at midnight.
  - **Listener level:** a level and progress bar that grow with all your listening (level 2 at 5 hours, 10 at 135, 20 at 415, 30 at 780), with titles from Listener to Legend.
  - **My top 4:** four songs that say who you are, shown as big covers under your header that play when clicked. Add the current song, fill from what you play most, reorder or remove.
  - **Profile card:** a 1200×675 picture of your profile (banner colors, photo, name, status, level, stats and top 4) to save or copy and post anywhere.
- **0.3.0: install with one command, and it keeps itself going.** Install like Spicetify: one line in PowerShell, or one line in Terminal on Mac and Linux. There's no installer to download, so no "unknown publisher" warning. You also get a `mxdify` command (`update`, `apply`, `restore`, `status`, `auto on|off`). When Spotify updates itself and removes Mxdify, the background helper now puts it back by itself on every system, without cutting you off mid-song. Mac and Linux now update their app files automatically too (signed, like Windows).
- **0.3.1: a smoother, roomier page.** Mxdify's page inside Spotify now also uses the Now Playing space while it's open (switch it off under More › Extras). It fades in softly, the highlight glides between tabs, each tab's content slides in from the side you moved towards, and mouse-wheel scrolling is eased. Section labels are calmer (no more all-caps), and tiles have soft backgrounds instead of outlines. The animated scene behind the frosted page draws at up to 24 frames a second while the page covers it, which keeps the page itself fluid.
- **0.2.9: 3D visualizers.** Four new ones in real 3D, with depth, perspective and a moving camera: **Pulse sphere** (a ball of light whose patches each follow a pitch; every kick bursts it outward), **Hyper tunnel** (fly down a curving tunnel where each ring carries the sound from when it was made), **Neon terrain** (fly over mountains made of your music under a pulsing sun) and **Spectrum city** (a skyline of towers, one per pitch, rolling away as time passes). Pulse sphere is the new default. All 3D visualizers share one hidden WebGL canvas, released 10 seconds after the last one closes. Gallery previews now pause while they're off screen or the panel is closed. You can make your own 3D visualizers: start from “Blank 3D” in the editor (`gl: true`, with helpers for shaders, meshes and matrices; see CREATORS.md).
- **0.2.8: uses less memory.** Graphics memory is now given back the moment something stops: the live scene when you switch it off (before, every switch left another copy behind), profile banner scenes when you leave a profile, theme previews 20 seconds after you stop browsing them, and visualizers when you close them. The full-screen visualizer pauses the scene behind it, its glow uses a quarter-size canvas instead of a second full-size one, and the wallpaper visualizer draws at a lower resolution. Theme previews keep at most 60 pictures. The helper keeps its memory under 24 MB. In testing: about 150 MB less after using the visualizer, about 70 MB less while it's open. `test/mem.py` measures it.
- **0.2.7: visualizers redrawn to hit on the beat.** The helper now has a fast kick detector (it hears a kick drum within about 20 ms instead of ~85 ms), and visualizers get a new `kick` value that jumps on every beat by how hard it hit. All eight built-ins were redrawn with glow and real beat moves: shockwaves off the album art, sparks that blast out on the kick, a mirror floor that flashes, ripples through the rings. Visualizers can turn on `bloom` (soft glow) and `punch` (a small zoom on every kick).
- **0.2.6: avatar decorations removed.** Drawn in code they looked like clip art, so they're gone, along with Save as profile picture, which only existed to bake them into your photo. Profile effects, the profile theme, the animated photo and the cover maker stay.
- **0.2.4: Discord-style profiles.** Under Mxdify → Profile → Like Discord:
  - **Profile effects:** confetti, falling petals, floating hearts, sparkles, lightning, pixel rain or bubbles burst over your profile when it opens. They can keep drifting afterwards if you like.
  - **Profile theme:** two colours that tint your whole profile page.
  - **Animated photo:** a GIF, animated WebP or short video plays as your photo. It stays on this computer.
  - **Playlist cover maker:** square covers in your profile's style (your banner, a scene, a glow, an album mosaic or a gradient) with your own title. Upload them under Edit details on any playlist, and everyone sees them.
  - Effects and the theme travel with your shared look, so other Mxdify users see them too.
  - Fixed: switching photo effects could attach them to the wrong element.
- **0.2.2: new logo and a startup animation.** The "Wave M" logo (one stroke that is both an M and a sound wave) replaces the old one everywhere: in Spotify, the installer, the app icon, the web extension and the website. While Spotify starts, the logo draws itself; turn it off under Extras → Startup animation. It never takes clicks and leaves as soon as Spotify is ready.
- **0.2.1:** the top buttons of the visualizer, 3D lyrics and Zen mode work on Windows. Spotify's top strip drags the window there, which swallowed the clicks, and Windows' own window buttons sat on top of the close button. The Windows programs now also carry a name, description, version and icon.

## Earlier betas (numbered 2.6–2.7 at the time)

- **Live updates.** New versions reach everyone inside Spotify, so nobody has to download anything again. Mxdify checks every few hours, downloads the new version in the background and starts it the next time Spotify opens (or right away with **Restart now** on Home). Each update must carry your signature, and an update that fails to start is rolled back automatically. Settings live under Backup → Updates.
- **App files update themselves too** (Windows). At sign-in, `mxdify-repair.exe` installs a newer signed release (patcher + helper) and the helper restarts on the new version.
- **Discord "Handshake timeout" fixed** on Windows.
- **3D lyrics stay in sync** even when Spotify reports a stale play state or a frozen seek slider.
- **Insights** (top of the menu): a full listening dashboard for the past week, month or year, or all time:
  - minutes, songs, artists, your current and best day streak, peak hour and how much you replay;
  - top artists with bars, top songs with covers;
  - a 24-hour listening clock and a 6-month calendar of every day you listened;
  - new artists you discovered.
  - **Make my card** saves a "Wrapped"-style picture of it (1080×1350) to post anywhere.
- **Command palette** (Ctrl+Alt+K, or ⌘⌥K on Mac, or the Search button): type to find any theme, scene, effect, snippet, page or action, such as Zen mode, lyrics, a random theme, sleep timer, player controls or your extensions. Recent actions show first.
- **Automations** (Tweak → Automations): rules like "between 10 pm and 7 am, use Starlight", "when Michael Bublé plays, use Winter" or "at midnight, open Zen mode". Theme rules switch back when they stop matching and never undo a theme you picked yourself.

## Scenes: animated wallpapers (Themes → Scenes, or Background → Animated scene)

21 scenes, grouped in Themes as Space, Nature, City and retro, and Abstract. The old particle themes (Starlight, Winter, Autumn, Campfire, Terminal and the rest) are now full scenes too.

Full animated scenes drawn on your graphics card behind frosted-glass panels:

| Scene | What it shows |
|---|---|
| Neon Drive | Retro sunset and an endless grid |
| Rain on Glass | Drops sliding down a window over your album art |
| Northern Lights | Aurora over a mountain lake |
| Moonlit Sea | Moonlight glittering on the waves |
| Liquid | Slowly flowing color |
| Living Cover | Your album art, melted into slow motion |
| Andromeda | A turning spiral galaxy |
| Lava Lamp | Glossy rising blobs |

Every scene uses your theme colors, and the album-based ones crossfade when the song changes. Speed and quality (Battery, Balanced, Smooth) are adjustable. The default renders at half resolution and 30 fps, and pauses while Spotify is minimized. If graphics acceleration is off, Mxdify falls back to a gradient.

## Discord status (Mxdify → Discord status)

Shows the song you're playing on your Discord profile, with:
- album art and a progress bar;
- two lines of your own text (use `{title}`, `{artist}` and `{theme}`);
- a "Listen on Spotify" button for your friends.

**One-time setup:**
1. Create a free app on the Discord Developer Portal. Its name is what shows after "Listening to".
2. Paste the app's Application ID into Mxdify.
3. In Discord, turn off Settings → Connections → Spotify → "Display Spotify as your status". Otherwise Discord shows Spotify's own status first.

Your name in the member list then reads "Listening to <song>", just like Spotify's own status. The song title links to the track.

**How it works.** The installer adds a small helper (`mxdify presence`) that starts when you sign in. It only listens on this computer (127.0.0.1:47851) and only accepts requests from Spotify itself. It passes "what's playing" to the Discord desktop app and does nothing until you turn Discord status on.

## My extensions (Mxdify → My extensions)

Write your own extensions right inside Spotify:
- A code editor with Ctrl+S to save and run.
- An output panel for logs and errors.
- Four templates to start from: Hello, Skip short songs, Song button, Dim when paused.

Extensions get a small toolkit (`ext`) whose events, timers, CSS, buttons and storage clean themselves up when you turn the extension off. They also get the full `Mxdify` API, including player controls. From the editor you can save an extension as a file or share it through Community → Create. See [CREATORS.md](CREATORS.md#extension-toolkit).

## Profile makeover (Mxdify → Profile)

New in 2.5:
- **The banner is its own layer.** It fades softly into the page, drifts with parallax as you scroll, and settles in with an intro animation when the page opens.
- **Your own picture:** drag it in the preview to choose what shows, and zoom in.
- **Image looks:** Natural, Cinematic, Dreamy, Theme tint and Duotone.
- **Banner heights:** Normal, Tall and Extra tall.
- **Photo shapes:** circle, squircle and rounded square.
- **New name styles:** Rainbow, Shimmer, Neon and Chrome.
- **"About me" card:** a short bio plus up to 6 links.
- **"Your week in music" chart:** your last 7 days, plus the hours you listen most.

New in 2.4:
- **Banners:** any of the 21 scenes can play as an animated banner.
- **Photo effects:** orbiting stars, hearts or music notes, sparkles, flames, snow, or a spinning vinyl record that turns while music plays.
- **Name fonts.**
- **Listening badges:** hour milestones, day streaks, Night owl, Early bird, Explorer, Superfan and Marathon.
- **This week's stats.**
- **An "On repeat this week" shelf** under the header.
- **A pinned profile song** with a play button.

Badges, stats, the shelf and the song come from your listening on this computer and only you see them. Shared looks can now include the scene banner, the photo effect and the name font.


Restyle your Spotify profile page:
- **Banner:** theme colors, your own gradient, aurora, a mosaic of album covers you've played lately, or any image.
- **Effect:** any animated effect (stars, snow, sparkles…) playing inside the banner.
- **Photo ring:** glow, spinning or pulse.
- **Name style:** gradient, glow or outline.
- **Tagline:** your own text, plus a live "Listening to…" pill.

Mxdify recognizes your profile automatically the first time you open it.

**Who sees it.** Spotify draws profile pages itself, so people without Mxdify always see your normal profile. Other Mxdify users can see your look if you share it:
1. Download `mxdify-profile.json` from the Profile page.
2. Put it in a public GitHub repo.
3. Set the repo description to `Mxdify profile spotify:user:<your id>`.
4. Add the topic `mxdify-profile`.

Shared looks carry colors, the effect, the ring and the name style only. Images, album covers and your tagline never leave your computer. If two different GitHub accounts claim the same Spotify profile, Mxdify shows neither. Anyone can hide a shared look with one click.

## Community — share what you make

**Browse** (inside Mxdify → Community) lists themes, snippets and extensions that people have published. One click installs them:
- **Themes and snippets** are pure looks, so they apply instantly.
- **Extensions** run code, so Mxdify shows a warning first and locks the extension to the exact version you installed. Extensions only run in the desktop app.

**Create** lets you package your own theme, CSS snippet or extension (with a generated preview image) and walks you through publishing it. Publishing means a public GitHub repo with the topic `mxdify-addon`. See [CREATORS.md](CREATORS.md).

## Themes

- **13 animated themes**, each a complete look: effect, colors and shape.

  | Theme | Effect |
  |---|---|
  | Starlight | layered starfield with glowing stars and shooting stars |
  | Nebula | drifting colored clouds over stars |
  | Aurora | northern-light curtains |
  | Meteor Shower | constant meteors |
  | Winter | snow |
  | Cherry Blossom | sakura petals |
  | Autumn | falling leaves |
  | Rainy Night | rain |
  | Firefly Forest | glowing fireflies |
  | Campfire | rising embers |
  | Deep Sea | bubbles |
  | Terminal | code rain |
  | Stardust | sparkles |

  Hover any of them in the panel to see it animate live.
- **16 color themes**, plus **favorites** (Ctrl+Alt+T cycles through them) and a full theme editor with sharing codes.
- **How "behind" effects work:** Mxdify draws them *inside* each panel, just above the panel color and below Spotify's content. Spotify's own colors, headers and menus stay solid, so nothing bleeds through or overlaps.

## Match my music

Under Colors → Dynamic color, choose **Match my music**. Spotify's colors follow the album art, and the effect follows the album's mood:

| Album colors | Effect |
|---|---|
| Warm red | embers |
| Orange | autumn leaves |
| Gold | sparkles |
| Green | fireflies |
| Teal | bubbles |
| Blue | aurora |
| Deep blue | meteors |
| Purple | nebula |
| Pink | petals |
| Grey / black-and-white | starfield |

The effect cross-fades when the song changes.

## 3D Lyrics (Ctrl+Alt+L, or the "3D" button in the player bar)

The lyrics clock now catches the exact moment Spotify's time display ticks over, which keeps it within about 50 ms of the song. Lines move on one tilted stage, so text no longer shimmers.


Synced lyrics on a rotating 3D drum.
- The current line lights up word by word, like karaoke, and the drum tilts with your mouse.
- Your animated effect and the album art play behind it.
- **Flat** mode is available too, and you can nudge the timing (`[` / `]`) and resize the text (`-` / `+`).

Lyrics come from **LRCLIB**, a free public library of synced lyrics. Mxdify asks first. When it's on, only the song title, artist and length are sent to lrclib.net. If you choose **Spotify only**, nothing is sent and Mxdify uses the lyrics shown in Spotify's own Lyrics view. Results are cached on your computer.

## Zen mode (Ctrl+Alt+Z)

A full-screen now-playing view in four styles, switched with keys **1–4**: **Cover**, **Vinyl** (spinning record with a tonearm), **Ambient** (full-bleed blurred art) and **Clock**. Your theme's animated effect keeps running behind it. It can also start as a screensaver when you're idle.

## Effects tab

There are 16 effects, each with a live preview, including **Hyperspace** (3D stars flying at you, steered by your mouse), **Spiral galaxy** (a turning 3D galaxy that tilts with your mouse) and **Bokeh lights**.

**Depth:** near snowflakes, petals and leaves are big and soft-focused; far ones are small and dim.

**Mouse interaction** (on by default): snow and petals swirl away from your cursor, fireflies follow it, and stars shift with parallax.

The default **Blend** layer draws on top with a light-only blend. It shows in dark areas, disappears into white text, and works on every Spotify version.

## Extensions tab

| | |
|---|---|
| **Listening stats** | Your own "Wrapped" any day: minutes, plays, top artists and songs, and recent history. Choose today, 7 days or all time. **Create share card** makes a ready-to-post image, and you can also export CSV. Stored locally. |
| **Skip blocklist** | Block a song, an artist or any word, and matching tracks are skipped automatically. Use **Ctrl+Alt+B** to block whatever is playing. |
| **Now-playing pop-ups** | A card with the cover art when the song changes, plus optional system notifications. |
| **Quick keys** | Ctrl+Alt+→/← for next/previous, **C** copies "Song — Artist", **L** searches the lyrics on Genius, **Y** searches YouTube. |
| **Focus timer** | Pomodoro sessions that pause your music during breaks and resume after. |

You can add your own extensions too: drop `.js` files into the Mxdify extensions folder (`%APPDATA%\mxdify\extensions`, `~/Library/Application Support/mxdify/extensions` or `~/.config/mxdify/extensions`) and run the installer or *Repair Mxdify* again. They get the full `window.Mxdify` API:

```js
Mxdify.addTheme('Lemon Night', { frame:'#0b0b06', bg:'#14140c', surface:'#222214', elevated:'#29291a',
  text:'#fbfbe8', subtext:'#b9b99a', accent:'#f7e463', onAccent:'#14140c' });
Mxdify.setEffect('snow', { density: 70 });
Mxdify.addSnippet('italic', 'Italic titles', 'My tweak', 'h1 { font-style: italic !important; }');
Mxdify.on('apply', palette => console.log(palette));
Mxdify.nowPlaying();  Mxdify.history();
```

## Everything else

- **Dynamic album colors:** accent only, full palette, or rainbow.
- **Backgrounds:** album art, Aurora, or your own image, with frosted-glass panels.
- **Layout:** corners, gaps, floating player bar and fonts.
- **Hide elements:** 13 toggles, plus a point-and-click picker (**Ctrl+Alt+H**).
- **Polish pack**, on by default: smooth hover fades, card lift, a glowing progress bar and soft depth shadows.
- **Snippets** and a live **Custom CSS** editor.
- **Sleep timer** and a **theme schedule** (follow your OS setting, or switch by time of day).
- **Backup & share.**

Mxdify is cosmetic: it doesn't block ads or unlock Premium features. It's an independent project, not affiliated with Spotify.

## Building

```
./build.sh          # → dist/: Mxdify-Windows.zip, Mxdify-bin-<os>-<arch>, web extension zip, install.ps1/.sh, SHA256SUMS
npm test            # headless-Chrome tests against a mock Spotify DOM (needs Python + Playwright)
```

You need Go 1.22+, `zip` and `openssl`.

### Sending live updates

Copies of Mxdify only accept updates signed with **your live-update key**. The first `./build.sh` creates `keys/live-signing-key.pem`. Keep it private, back it up and never commit it (`keys/` is in `.gitignore`). If you lose it, people will have to reinstall once to get a build with a new key.

One-time setup:

```
gh secret set MXDIFY_LIVE_KEY < keys/live-signing-key.pem    # lets GitHub Actions sign builds
git tag v0.2.0 && git push --tags                            # first public release; people install this once
```

Each update after that:

1. Bump `const BUILT_VERSION = '…'` at the top of `runtime/mxdify.js`.
2. Send it:
   - **Inside Spotify only** (themes, features, fixes in `runtime/`): run GitHub → Actions → **Live update** → Run workflow, adding notes if you like. Locally, run `./build.sh && tools/publish-live.sh`. This pushes the update to the `live` branch, which installed copies read.
   - **Patcher or Discord helper changed too** (`patcher/`): tag a release (`git tag v0.2.1 && git push --tags`). The release also sends the live update. Installed copies swap in the new program files on their own within a few hours.
3. If an update needs the new app files, build it with `MXDIFY_MIN_SHELL=0.2.1`. Older installs then show "needs a newer installer" instead of loading it.

To roll back, publish the old code under a higher version number. A copy whose update fails to start twice goes back to its built-in version on its own. The web extension doesn't download code (browser stores forbid it), so it updates through the Chrome/Edge store.

### Code signing (removes "Unknown publisher")

```
SIGN_PFX=/path/to/cert.pfx SIGN_PASS='password' SIGN_NAME="Your Name" ./build.sh
```

This signs `mxdify.exe` and `mxdify-repair.exe` (needs `osslsigncode`). Windows then shows your name as the publisher. Where to get a certificate:

| Option | Cost | Notes |
|---|---|---|
| **SignPath Foundation** | Free for open-source projects | Requires a public GitHub repo with automated builds. The publisher shows as "SignPath Foundation". |
| **Azure Artifact Signing** (formerly Trusted Signing) | About $10/month | Microsoft's recommended route. Individuals must be in the US or Canada. |
| **OV certificate** (DigiCert, Sectigo, …) | $150–300/year | Available worldwide. |

With any certificate, a brand-new program can still be treated with suspicion for a while until it builds reputation.

### Layout

| Path | What it is |
|---|---|
| `runtime/mxdify.js` | Everything you see inside Spotify (one dependency-free file). |
| `patcher/` | Go patcher with the runtime embedded. Supports `apply`, `ensure`, `restore`, `status`, `presence` and `update`. |
| `tools/publish-live.sh` | Publishes `dist/live/` (signed update) to the `live` branch. |
| `installer/windows/install.ps1`, `installer/unix/install.sh` | The one-line installers (the build fills in your repo). |
| `extension/` | Chrome/Edge extension for open.spotify.com. |
| `test/` | Mock Spotify page plus test suites. |

MIT License.

## Website

The download site lives in [`docs/`](docs): one page, the scene shaders and the screenshots, with no build step. The hero and the gallery draw the real scenes live, using `docs/scenes.js`. That file is generated from the runtime, so run `python3 tools/site_scenes.py` after changing a scene. To put the site online:
1. On GitHub, go to **Settings**, then **Pages**, and choose **Deploy from a branch**, branch `main`, folder `/docs`.

The install box shows the real command for Windows, macOS or Linux (it picks the visitor's computer), with a Copy button. The screenshots in `docs/img` come from `test/site_shots.py`, which shows Mxdify on a stand-in Spotify window (`test/mock.html`).
