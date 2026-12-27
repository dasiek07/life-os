# Life OS – setup (about 10 minutes, all free)

After these steps you will have:

- **a website** – `https://dasiek07.github.io/life-os/` – that installs on your phone like an app,
- **a Windows app** (`Life OS_…_x64-setup.exe`) – a real app in the Start menu, no browser bar,
- **sync** – everything you log appears on both devices within seconds. Sign in with your **Listo account** (same server).

The code is ready. You only need to click a few things, exactly like with Listo.

---

## Step 1. Create the database table (1 min)

1. Open **supabase.com** → your project (the one Listo uses).
2. **SQL Editor** → *New query* → paste the whole file `supabase/schema.sql` → **Run**.
   You should see *Success. No rows returned*.

`config.js` already points to that project, so there is nothing to paste back.

## Step 2. Publish the code to GitHub (2 min)

1. Open **GitHub Desktop** → **File → Add local repository** → choose the folder `Life OS/app`.
   (It is already a git repository with everything committed.)
2. Click **Publish repository**:
   - **Name:** `life-os` ← keep exactly this name; the app address depends on it
   - **untick** *Keep this code private* (free GitHub Pages need a public repository; the repository holds only code — your data lives in Supabase, protected by your account)
   - **Publish**.

## Step 3. Turn on the website and the Windows build (1 min + ~10 min waiting)

1. On github.com open the `life-os` repository → **Settings → Pages** → *Source*: **GitHub Actions**.
2. **Actions** tab → *Build Life OS* → **Run workflow**.
   This publishes the website **and** builds the Windows installer.
3. After about 10 minutes:
   - the website is at `https://dasiek07.github.io/life-os/`
   - the installer is under **Releases** (right column of the repository) → `Life OS_…_x64-setup.exe`

## Step 4. Sign-in links (optional, 1 min)

Supabase → **Authentication → URL Configuration** → **Redirect URLs** → add `https://dasiek07.github.io/life-os/`.
Only needed if you ever create a *new* account from Life OS (the confirmation email then opens Life OS).

## Step 5. Calendar for two and notifications (once, 5 min)

Without this step the app works as before; only connecting two people and notifications while the app is closed stay off.

1. Supabase → **Edge Functions** → *Deploy a new function* → *Via Editor* → name **`lifeos-push`** → paste `supabase/functions/lifeos-push/index.ts` → **Deploy**.
   Then open its *Details* and turn **Verify JWT** off (the function checks its own secret).
2. **SQL Editor** → *New query* → paste the whole file `supabase/together.sql` → **Run**.
3. The other person opens the website and creates an own account in **Settings → Account & sync**.
4. You: **Calendar → Connect someone → Make a code**. The other person: **Calendar → Connect someone**, types the code. Done.
5. On every device that should notify you: **Settings → Notifications** → switch on. On an iPhone install the app on the Home Screen first.

## Install on your devices

| Device | How |
|---|---|
| **Windows** | Download `…-setup.exe` from *Releases* and run it. If you see “Windows protected your PC” → *More info* → *Run anyway* (no paid code signature). |
| **Android** | Chrome → the website → menu ⋮ → **Install app**. |
| **iPhone** | Safari → the website → **Share** → **Add to Home Screen**. |

Then open **Settings (gear) → Account & sync** and sign in with your Listo email and password — on each device once.

## Bringing over the old dashboard

If you typed anything into the earlier single-file dashboard (`Life OS/dashboard/index.html`):
open it, click the gear → **Export my data (JSON)**, then in the new app **Settings → Your data → Import…**.

## Updates

Every change I make is committed here; in GitHub Desktop click **Push origin**.
The website updates within 1–2 minutes, and open apps (phone and Windows) reload themselves.
The Windows app always shows the live website, so you install it only once.

## How it works

- Website: GitHub Pages, built by GitHub Actions (`.github/workflows/build.yml`, `scripts/build-dist.ps1`).
- Windows: Tauri 2 window that opens the website (`src-tauri/`).
- Data: saved on the device first (works offline), then synced to one private row per account in the Supabase table `lifeos_state`.
  Every item merges separately (newest edit wins), so the phone and the PC never overwrite each other's new entries.
- Files: `js/core.js` (storage, rendering), one file per tab (`tasks`, `home`, `focus`, `goals`, `body`, `money`, `journal`, `vault`), `js/sync.js`, `js/settings.js`, `js/main.js`.
