# Elegant Blue Wedding Invitation

A two-page animated digital wedding invitation — **HTML + CSS + vanilla JavaScript + Supabase**.
No build step, no backend server, works on **GitHub Pages**.

* **Page 1 – Opening invitation:** Bismillahirrahmanirrahim · THE WEDDING OF · Nafisah & Umair Al Atsary · Sabtu, 26 Desember 2026 · OPEN INVITATION
* **Page 2 – Wedding Wishes:** form + live list of wishes stored in Supabase (newest first)
* Background music starts only after the visitor taps **OPEN INVITATION**.

```
wedding-invitation/
├─ index.html          ← both pages + shared SVG botanical illustrations
├─ config.js           ← THE ONLY FILE YOU EDIT PER CLIENT
├─ css/style.css
├─ js/
│  ├─ app.js           ← config binding, navigation, music, wishes UI
│  ├─ supabase.js      ← Supabase client, validation, insert + fetch
│  └─ animations.js    ← page transition + scroll reveal
├─ assets/
│  ├─ audio/           ← put your licensed music here (music.mp3)
│  └─ images/          ← (optional) og.jpg for link previews
├─ supabase/schema.sql ← table + Row Level Security policies
└─ .nojekyll
```

---

## 1. What you must configure (`config.js`)

| Key | What to put |
|---|---|
| `brideName`, `groomName` | Already set to **Nafisah** / **Umair Al Atsary** |
| `weddingDate` | `"2026-12-26"` → shown automatically as *Sabtu, 26 Desember 2026* |
| `greeting` | `"Bismillahirrahmanirrahim"` (Latin letters) |
| `musicUrl` | Path/URL of your **licensed** audio, default `assets/audio/music.mp3`. `""` disables music. |
| `supabaseUrl` | **Project URL** from Supabase (step 2 below) |
| `supabaseKey` | **Publishable key** (`sb_publishable_…`) or legacy **anon** key |

> ⚠️ Only the **publishable / anon** key belongs here. **Never** paste the `service_role` or `secret` key in any frontend file.

## 2. Set up Supabase

1. Create a free project at <https://supabase.com> → **New project**.
2. Open **SQL Editor → New query**, paste the whole content of `supabase/schema.sql`, click **Run**.
   This creates the `wishes` table, enables **Row Level Security**, adds a `SELECT` policy (public read) and a restricted `INSERT` policy (name 2–60 chars, message 3–500 chars). There is no update/delete policy, so visitors cannot edit or delete wishes.
3. Go to **Project Settings → API** (or **API Keys**) and copy:
   * **Project URL** → `supabaseUrl`
   * **Publishable key** (`sb_publishable_…`, or the `anon` `public` key) → `supabaseKey`
4. Put both values in `config.js`.
5. To moderate/delete a wish: **Table Editor → wishes** in the dashboard (uses your admin login, not the public key).

## 3. Add music

Copy a track you have the **right to use** to `assets/audio/music.mp3` (or change `musicUrl`).
No music is bundled. If the file is missing the site still works and the music button is dimmed.

## 4. Test locally

Opening `index.html` by double-click works for the design, but for a faithful test use a tiny server:

```bash
cd wedding-invitation
python3 -m http.server 8000
# open http://localhost:8000
```

## 5. Deploy on GitHub Pages

1. Create a GitHub repository (e.g. `wedding-invitation`) and upload **the contents of this folder** (so `index.html` is at the repo root).
   ```bash
   git init && git add . && git commit -m "Wedding invitation"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/wedding-invitation.git
   git push -u origin main
   ```
2. Repo → **Settings → Pages** → *Build and deployment* → **Source: Deploy from a branch** → Branch **main**, folder **/ (root)** → **Save**.
3. After ~1 minute the site is live at `https://YOUR-USERNAME.github.io/wedding-invitation/`.

## 6. Sharing on WhatsApp

* Personalised link: add `?to=Guest%20Name` → the guest’s name is pre-filled in the wishes form, e.g.
  `https://YOUR-USERNAME.github.io/wedding-invitation/?to=Budi%20Santoso`
* Link preview image: add `assets/images/og.jpg` (1200×630) and uncomment the `og:image` line in `index.html` (use the full https URL).

## Notes

* Fonts (Cormorant Garamond, Jost) load from Google Fonts; the Supabase SDK loads from jsDelivr.
* Animations use only `transform`/`opacity`, pause when a page is hidden, and are disabled under `prefers-reduced-motion`.
* A hidden honeypot field and an 8-second client cooldown reduce spam; the real limits are enforced by the database constraints/RLS in `schema.sql`.
