# recipe-box

A personal recipe app for the kitchen, built mobile-first. Single user, no backend, no accounts.
Recipes, photos, categories and checklist state live in the browser's **IndexedDB**.

**Stack:** Vite 8 · React 19 · TypeScript 7 · [`idb`](https://github.com/jakearchibald/idb) 8 · plain CSS · `react-router-dom`. The optional AI features add two Vercel serverless functions (`api/extract.ts`, `api/generate.ts`) that call an AI provider: Google Gemini (has a free tier) or Anthropic Claude (paid).

## Features

- Recipes with ordered steps, ingredients (name + optional quantity), prep/cook time, servings, notes.
- Photos: upload or camera capture; resized to max 1600 px and re-encoded as JPEG 0.8 before storing.
- Per-recipe ingredient checklist; state persists, with a "Reset checklist" button.
- Custom colored categories (create, rename, recolor, delete). Deleting a category never deletes recipes.
- Home grid with multi-select category filter (matches **any** selected), search (title + ingredients), sort (newest / A-Z).
- **Ask AI for a recipe:** describe what you want ("gluten-free banana bread for 8"); the AI writes a full recipe, you can ask for changes ("make it vegan"), then open it in the editor to review and save. AI recipes are labeled as untested.
- **Share to the app (Android):** in Instagram, TikTok or a browser tap Share and choose recipe-box. Import opens with the link filled in: TikTok's description is fetched automatically, a recipe web page is read, and for Instagram (which does not allow automatic reading) you add the video, a screenshot of the caption or the caption text. Then tap Extract recipe. The share menu only lists the app after installing this version.
- **Share a video or screenshot to the app (Android):** share a video (or a screenshot) from the gallery, a file manager or TikTok/Instagram's own save-and-share options straight to recipe-box. It is copied into the app and added to Import as a source, ready for Extract recipe. Up to 2 videos and 6 screenshots, same limits as adding them by hand.
- **Change the servings (this visit only):** on a recipe, the − / + buttons next to Ingredients change the number of servings and every amount follows (cups, grams, counts, ranges and the converted measures). Nothing is saved: leaving the recipe or reloading starts from what the recipe says, and each recipe starts on its own. Free text such as "a pinch" is left alone, and the steps keep their original amounts. A recipe without servings gets a batch multiplier (½, 1, 2, 3, 4) instead.
- **Accounts and cloud sync (optional):** sign in with Google and your recipes, categories and photos are kept in your own account, on every phone you sign in on. Each person has their own; the database rules stop anyone reading another account. The phone keeps its own copy, so the app still works offline and changes upload when there is a connection (the later edit wins if two phones changed the same recipe; deleting also syncs). Checklist ticks stay on each phone. The recipes already on a phone can be added to the account the first time. Signed out, the app works exactly as before. Setup is in *Cloud accounts* below.
- **Ingredients and Instructions windows:** a recipe opens on its ingredients; the two tabs under the description switch between the checklist and the steps without losing ticks or the scaled amounts. The tab bar stays under the top bar while a long list scrolls.
- **Ingredient sections:** when a recipe divides its ingredients ("For the crust" / "For the filling"), the app keeps that. Imports from a caption, screenshots or video, and recipes written by the AI, come back with each ingredient assigned to its part; the recipe page shows a heading for each part with its own checklist, and "copy ingredients" and the plain-text share keep the headings. In the editor, **Group into sections** shows a Section box on every ingredient (new ones join the last part) and **Remove sections** goes back to one list. An existing recipe can be divided by asking the AI editor ("divide the ingredients into crust and filling"). Web pages whose ingredient list is a single flat list stay flat.
- **Import from a web page link:** paste the link of a recipe page and the app reads it for you (it uses the structured recipe most food sites embed, or else the page's text) and puts it in the text box to review before the AI turns it into a recipe. No AI is used for reading the page. Some sites block automatic reading or need a login or JavaScript; then the app says so and you paste the recipe text instead. The server refuses private and internal addresses.
- **Import from a video, screenshots and text:** add a video you saved from TikTok/Instagram (or a screen recording), screenshots (for example of the caption or an ingredient list) and/or pasted text, in any mix: up to 2 videos and 6 screenshots, read together in one request. The AI watches and listens to the videos and reads the pictures, so no caption is needed. Either way the AI turns it into a recipe (ingredients with quantities, steps, times, categories) that you review before saving. Imported ingredients become the interactive checklist.
- Quick actions: press and hold a recipe (or right-click, or the Menu key / Shift+F10) for Open, Edit, Duplicate (photos are copied too),
  Share, Copy ingredients and Delete. The recipe page has the same menu behind "More". Delete always asks first.
- Edit with AI: describe a change ("make it vegan", "double it for 8", "swap the butter") on a saved recipe. You get a
  **review of exactly what would change** (New / Changed / Removed lines, with the old value) and then choose Replace,
  Save as a copy, or Discard. You can keep refining the proposal. Photos, categories and the source link are never sent to the
  AI and never changed by it; unchanged ingredients keep their ticked state.
- Measurements: a switch on the recipe page shows amounts Original / Metric / US / Cups / Both. Same-kind conversions (cups to ml,
  ounces to grams) are computed on the device. **Cups** shows everything as US measuring cups and spoons: what is already in
  cups or spoons stays, millilitres are converted on the device, and grams (also a bare number such as "175", which the AI reads as
  grams for flour, sugar, butter and the like) need the AI, because a cup of flour and a cup of sugar weigh differently. The AI
  estimates it once; the result is saved on the recipe, works offline afterwards and is marked "≈". Eggs, meat and other things
  that are not measured in cups keep what was written (and are not asked about again). Editing an ingredient's amount drops its
  saved conversion. Kitchen values are used (1 cup = 240 ml, 1 lb = 450 g).
- Find a photo (more results): a long title ("Double chocolate brownies with a hint of coffee") finds nothing on Pixabay, so the
  search tries the title as typed, then just the dish name before "with" and with its leading words dropped ("chocolate brownies",
  "brownies"), and the panel says which words it used. Results come 24 at a time with a "More photos" button. Pixabay stays the
  only source: Pexels has paused new keys, Unsplash requires showing photos from its own servers, and Openverse and Wikimedia
  could not be tested from the build environment.
- Find a photo: on the recipe editor, "Find a photo" searches free stock photos on Pixabay (starting from the recipe title),
  and the chosen photo is downloaded and stored like any other, so it works offline (Pixabay forbids hotlinking, so the app keeps
  its own copy). Every stock photo is credited on the recipe page ("Stock photo by … on Pixabay"). These are real photos, not
  pictures of your dish; AI image generation was left out because Google's image models have no free tier. Needs
  `PIXABAY_API_KEY` (free account at pixabay.com, key shown on pixabay.com/api/docs) on the server; the limit is 100 requests
  per minute. Pexels was tried first but has paused new API keys.
- Page transitions: navigation cross-fades and a recipe photo grows from its card into its page (View Transitions API; skipped
  when the phone asks for reduced motion or the WebView lacks support).
- Light/dark: a sun/moon button in the top bar switches the theme (cross-fade). Until you press it the app follows the phone's
  setting; after that your choice is remembered on this device.
- Back button (Android): closes an open sheet or dialog first, then goes back one screen, and only leaves the app from the home
  screen. Needs the `@capacitor/app` plugin, so it arrives with a rebuilt APK, not with a web deploy.
- Updates (Android app): the installed app is a copy, so it checks the site's `/version.json` and shows "Version X is available"
  on the home screen and the Backup page, with a download button. Installing the new APK over the old one keeps the recipes. The
  check is silent when offline.
- iPhone: there is no iPhone app. In Safari, Share, "Add to Home Screen" installs the site as a full-screen app (it has a web app
  manifest and an Apple touch icon). Recipes stay on that iPhone. Not tested on a real iPhone, and Apple may erase website data
  after a while, so the Backup page asks iPhone users to export regularly. There is no offline cache, so it needs internet to open.
- Backup page: export everything to one JSON file (photos embedded as base64); import with **merge** or **replace**.
- Three clearly labeled **SAMPLE** recipes on first run. Delete them from the home page; they will not come back.

## Local development

```bash
cd recipe-box
npm install
cp .env.example .env.local   # only needed for "Import from link"; see below
npm run dev        # http://localhost:5173 (also serves /api/extract)
npm run build      # type-check (tsc -b) + production build into dist/
npm run preview    # serve dist/ locally
```

Testing on a phone over your LAN works (`npm run dev -- --host`), but over plain `http://` the browser treats the page as
an insecure context: `navigator.storage` (persistent storage) is unavailable there. IDs fall back to `getRandomValues`
because `crypto.randomUUID()` is also secure-context only. Deploy a preview to Vercel (HTTPS) for realistic phone testing.

## Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel: **Add New → Project**, import the repo.
3. Set **Root Directory** to `recipe-box` (this repo is a monorepo).
4. Framework preset is detected as Vite (`vercel.json` also pins `npm run build` and `dist`). Deploy.

`vercel.json` rewrites every path to `index.html` so deep links such as `/recipes/<id>` work on refresh.

## AI features: setup, cost and limits

Both AI features (**Ask AI** and **Import link**) use the same server setup and passcode.

### Setup (required for both features; otherwise the page shows a "not configured" error)

Choose a provider. Both features work the same with either.

| | **Gemini (free tier)** | **Claude (Anthropic, paid)** |
|---|---|---|
| Cost | Free-of-charge tier for the models listed on [Google's pricing page](https://ai.google.dev/gemini-api/docs/pricing); free-tier limits are not published there (see them in AI Studio) and are not guaranteed | Pay per use, no free tier confirmed |
| Privacy | On the free tier Google states the content is **used to improve its products** | Per Anthropic's terms |
| Quality | Not tested with a real key. The server validates every response against the schema and retries once if it is malformed | Schema-constrained structured outputs |
| Key | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | [Anthropic Console](https://platform.claude.com/) |
| Env var | `GEMINI_API_KEY` | `ANTHROPIC_API_KEY` |

**Free backup (optional):** set `OPENROUTER_API_KEY` (free at [openrouter.ai/keys](https://openrouter.ai/keys)) and, when Gemini is overloaded or over its quota, text-only requests (a caption, a web page, Ask AI, measurement conversion) are retried on OpenRouter's free models (`OPENROUTER_MODELS`, default `google/gemma-4-31b-it:free,openrouter/free`). Video and screenshots always stay on Gemini. Third-party write-ups put the free limit at about 50 requests a day (more after buying credits); check [OpenRouter's docs](https://openrouter.ai/docs/api-reference/limits). Free models share capacity, may log prompts and change often, and recipe quality has not been tested with a real key.

A Google AI Pro subscription does **not** give API quota: the API is billed and limited separately from the Gemini app.

1. Create the API key for your provider.
2. Pick a long random string as `RECIPE_IMPORT_PASSCODE`.
3. Locally: put them in `.env.local` (see `.env.example`). On Vercel: add the same names under
   *Project → Settings → Environment Variables*, then **redeploy** (variables only apply to new deployments).
4. The first time you use an AI page on a device, the app asks for the passcode and remembers it on that device.

Which provider runs: `AI_PROVIDER=gemini|anthropic` if set; otherwise Anthropic when `ANTHROPIC_API_KEY` exists, else Gemini.
Models: Gemini tries `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, then `gemini-2.5-flash` and
`gemini-2.5-flash-lite` (all listed as free on Google's pricing table; Google says the 2.5 models may be limited to keys that used
them before, in which case they are skipped). When a model is overloaded (503) it is retried once, and when it is overloaded, over quota (429) or unknown to your key
(404) the next one is tried. Set `GEMINI_MODEL` to one ID or a comma-separated list to change this. Claude uses
`claude-opus-5-5` (override with `RECIPE_IMPORT_MODEL`).

**"Gemini is overloaded right now" (HTTP 503):** the free tier has no capacity guarantee, so this happens at busy times. The app
already retries and falls back across models; if all of them are busy, wait a minute and try again.

**Why a passcode:** the function is a public URL that spends your quota or credits. Without the passcode, anyone who finds the
URL could use it up. The passcode is compared in constant time and is never sent to the AI provider.

**Quota and cost:** on Gemini's free tier, when you hit the limit the app shows "free-tier quota reached" (HTTP 429); wait and
retry. On Claude, Ask AI costs more per use than an import (medium vs low effort, and every "ask for changes" is another
request); check Anthropic's pricing page and set a spend limit in the Console.

### Endpoints

`/api/extract` (caption to recipe), `/api/generate` (new recipe; with `mode: "edit"` it changes a saved recipe and offers no
categories), `/api/convert` (metric and US amounts for a list of ingredients), `/api/photos` (Pixabay stock-photo search; uses no AI key),
and the three video endpoints (`/api/video-extract` reads the videos, screenshots and text of one recipe together). All need the
passcode header; all answer CORS preflights for the Android app only.

### Ask AI: what to know

- The model writes recipes from general knowledge. They are **not tested**, and the app labels them so. Check quantities, times
  and especially food-safety temperatures. The model is told to respect allergies you state, but verify ingredient labels yourself.
- "Ask for changes" resends the current recipe plus your instruction; there is no long chat memory.
- Requests that are not about cooking return a friendly "not a cooking request" message.

### Import from a video, screenshots and text (no caption needed)

**Fast mode** (a switch on the import page, on by default). A phone's upload is the slow part of importing a video (50 MB over mobile
data takes a minute or more), and Gemini then has to process the video. In fast mode the browser takes the video's sound (16 kHz mono
WAV, about 2 MB per minute) and still pictures at regular moments (one every ~2 s, at most 36, longest side 768 px, JPEG), uploads
only the sound to Google and sends the pictures inline, each introduced by a line such as "Frame at 0:12". Gemini reads the audio
and the pictures as one video. Anything that goes wrong on the phone (the browser cannot decode the video or its sound, a silent
video, taking pictures is slow) quietly falls back to uploading the whole video as before. Not tested on a real Android phone: the
tests use WebM videos made in Chromium, and mp4/H.264 on Android WebView is the part that could not be checked here.

The import page is one panel: add videos, screenshots and/or text, check the list, then press **Extract recipe**. Videos are uploaded to
Google first (below); screenshots are shrunk in the browser (longest side 1400 px, JPEG, further if needed so that all of them stay
under about 3.6 MB of base64) and sent inline in the same `/api/video-extract` request, together with the pasted text and the
link. Gemini then reads everything as one source. Limits: 2 videos (100 MB and 5 minutes each, 150 MB together because they are
held in the phone's memory), 6 screenshots. Only text goes to `/api/extract` as before (works with either AI provider);
anything with a video or a screenshot needs Gemini. As with videos alone, a "no recipe" answer for screenshots is only
believed after a second model agrees, and the "lite" models are only tried last (when the full ones are busy), and a "no recipe"
verdict never rests on lite models alone. When every model fails, the error that is shown is the most useful one: "overloaded" wins
over "this old model is no longer available" (Google retired `gemini-2.5-flash` for new keys on its own). Requests ask for LOW
thinking, which makes answers faster; a model that rejects that setting is asked again without it.

On `/import`, choose a video file. The AI (Gemini) watches the video and listens to the audio, so ingredients that are only
said out loud are picked up. You then review the recipe in the editor before saving.

**Getting the video:** TikTok and Instagram do not let apps download a video from a link (Instagram requires login; TikTok's
public embed endpoint does not expose the video), and automated downloading is against their terms, so this app does not try.
Save it yourself first: on TikTok use *Share → Save video*; on Instagram or anywhere else, screen-record it **with sound**.

**How it works:** `/api/video-start` (which holds your Gemini key) opens a resumable upload at Google and returns the session URL
and the chunk size Google requires. The browser then uploads **straight to Google** in chunks of that size (8 MiB multiples,
as the official SDK does). It cannot go through a Vercel function: request bodies are limited to 4.5 MB there. Google's upload
endpoint answers CORS preflights for browser origins (checked), and the session URL carries an upload id, not your API key (the
server strips any `key=` parameter and refuses to continue if the key were still visible). A dropped connection is retried up to
4 times, a Google 4xx is not retried, and a failure shows which part failed and why. Google's reply to the **final** chunk may
not be readable from a browser (a device test failed exactly on the last part), even though the upload succeeded, so each upload
gets a unique display name and `/api/video-find` lets the server (no CORS there) look the file up by it before the app decides
the last chunk was lost. `/api/video-extract` then waits for Google to
process the video, asks Gemini to extract the recipe with the same model fallback as the text features, and **deletes the file**
afterwards (Google also removes uploads after 48 hours). `video-extract` is allowed to run up to **300 s** (`vercel.json`; Vercel's
Hobby plan allows that with Fluid compute) because an overloaded model can take 10 to 40 s just to answer 503: it tries each model
once, then walks the chain a second time. If every model is busy the video is **kept** on Google, the page offers *Try again*
(no second upload) and *Discard upload*, and choosing another video discards the kept one.

**Android picker quirk:** the page has two buttons. *Choose video* opens your Files app; *From Photos* opens Android's photo
picker. Chrome only opens the photo picker when every accepted type is an image or video, and that picker's temporary file
permission can lapse, which shows up as `NotReadableError` ("the requested file could not be read"). *Choose video* therefore
also accepts `application/octet-stream` to get the normal file chooser. In either case the whole file is read into memory the
moment it is chosen and the upload works from that copy (so the browser needs about as much free memory as the video size).

**Limits:** up to 100 MB and 5 minutes per video; formats MP4, MOV, WebM, 3GP, MPEG, AVI. Video always uses **Gemini**, even if
`AI_PROVIDER=anthropic`, so `GEMINI_API_KEY` is required (Claude has no video input here). A minute of video is roughly 6,000 to
18,000 tokens according to Google's docs, so it uses free-tier quota much faster than text. On the free tier Google may use
submitted content to improve its products: do not upload videos you would not want to share.

### Import from a caption

Paste the caption text on `/import`. The browser posts it to `/api/extract`, a Vercel function that asks the AI for a structured
recipe, then opens the normal editor pre-filled so you can **review and fix it before saving**. The link, if you add one, is
stored on the recipe as its source. The app tries TikTok's public oEmbed endpoint to prefill the caption; it can return nothing
(private, removed, or short links).

Limits:

- **Instagram:** no automatic reading of a post. Instagram's oEmbed needs a Meta app token and the public page requires login.
- **A caption alone can miss the recipe** when the ingredients are only spoken in the video. Upload the video instead.
- **AI can be wrong.** It is told not to invent quantities, but always compare against the video.
- Importing needs an internet connection. Everything else still works offline.
- Captions and videos are untrusted input: captions are wrapped in delimiters and the model is told to treat everything as data.
  The output is only structured fields that you review, and saved links must be `http(s)`.

## Look and feel

Minimal frosted-glass design: translucent surfaces with a blurred, lit edge over a soft amber and slate backdrop, one amber
accent, rounded shapes (containers 22px, controls 14px, buttons and chips fully round). It follows the system light or dark
setting. Everything is plain CSS driven by tokens in `src/styles/tokens.css`; there is a solid-fill fallback for
`prefers-reduced-transparency`, and animations stop under `prefers-reduced-motion`. Text and control-border contrast was
measured on the rendered pixels (glass over the backdrop) in both themes, not just computed from the tokens.

## Where the data lives, and its limits

**Your data exists only in the browser profile you used to create it.** There is no sync and no server copy.

- Clearing site data, uninstalling the browser, a private window, or a different browser/device means an **empty** app.
- The app calls `navigator.storage.persist()` at startup to make eviction less likely, but browsers may refuse
  (the Backup page shows whether it was granted). It is a mitigation, not a guarantee.
- Different origins do not share data: `localhost`, a Vercel preview URL and your production URL are separate databases.
- **Back up regularly** from the Backup page. Backup files embed photos, so they can be several MB.
- The font (Geist) is bundled with the app, so the interface looks the same offline.

Merge semantics on import: items with the same ID are overwritten by the backup (an imported recipe also replaces its
photos); everything else is kept. Replace erases all current data first.

## Android app

The same code also ships as an installable Android app (Capacitor 8: the web bundle runs inside the system WebView, with
its own icon, full-screen, no browser bar). It is **not** a Play Store app: you install the `.apk` yourself.

- **Install:** open the site in Chrome on the phone, Backup page → "Download Android app", open the file and allow the
  install. The file lives at `/downloads/recipe-box.apk`.
- **Data is separate from the browser.** The app has its own storage. To move recipes: Export in the browser, Import in the app.
  Uninstalling the app or clearing its storage deletes its recipes, so keep exporting backups. In the app, Export opens
  Android's share sheet (save to Drive/Files, email) because a WebView cannot download blob files.
- **The AI features still need the internet.** The app has no server of its own: it calls the deployed site's `/api/*`
  endpoints (address in `.env.android`, `VITE_API_BASE`). The server allows those calls from the app's origin
  (`https://localhost`) and nothing else (`CORS_ALLOWED_ORIGINS` adds more, for tests). If you move the site to another
  domain, edit `.env.android` and rebuild the APK.
- **Updating:** the app does not update itself. Build a new APK and install it over the old one (recipes are kept).

### Building the APK

Needs JDK 17+, the Android SDK (`ANDROID_HOME`, platform `android-36` and build-tools) and network access for Gradle.

```bash
ANDROID_HOME=/path/to/sdk npm run apk     # -> public/downloads/recipe-box.apk, then commit and deploy
```

The first run creates a signing key in `android/keystore/` (+ `android/keystore.properties`). Both are git-ignored on
purpose, because this repository is public. **Back them up.** Android only installs an update over an existing install
when the signing key is the same; with a new key you must uninstall first, and uninstalling deletes the app's recipes
(export a backup first).

## Architecture

```
src/
  types.ts                 data model
  storage/
    recipeStore.ts         RecipeStore interface + the exported singleton the UI uses
    idbRecipeStore.ts      IndexedDB implementation (stores: recipes, categories, images, meta)
    seed.ts, backup.ts     sample data; JSON export/import + validation
api/*.ts                   Vercel function entries (extract, generate, video-start, video-find, video-extract)
server/                    shared auth + provider selection, Gemini/Anthropic providers, prompts for extract and generate
  hooks/                   data context, object-URL helpers
  components/, pages/      small typed React components and routes
  styles/                  tokens.css, base.css, components.css (plain CSS)
```

Photos are stored as Blobs in their own store, so listing recipes never loads image data.
Checklist state is stored on the recipe (`checked` = ingredient IDs).

**Swapping to Supabase later:** implement the `RecipeStore` interface (`src/storage/recipeStore.ts`) and change the one
assignment at the bottom of that file. The UI imports nothing else from the storage layer except the backup helpers,
which use `exportSnapshot()` / `importSnapshot()` from the same interface.

## Cloud accounts (Supabase + Google sign-in)

Without these steps the app keeps working as before (recipes only on the phone); the Account card just says accounts are not set up.
The Supabase free plan is enough for a family, but check its current limits: free projects pause after a week without use and have no automatic backups, so keep exporting a backup file now and then.

1. **Supabase project:** create a free project at [supabase.com](https://supabase.com).
2. **Tables and rules:** in the project open *SQL Editor*, paste the whole of [`supabase/schema.sql`](supabase/schema.sql) and run it. It creates the recipe and category tables, the private `photos` bucket and the rules that keep each user's rows apart.
3. **Google sign-in:** in [Google Cloud Console](https://console.cloud.google.com/) create an OAuth client of type *Web application*. Its *Authorized redirect URI* is `https://<your-project-ref>.supabase.co/auth/v1/callback`. On the OAuth consent screen choose *External* and publish it (the app only asks for name and email); in *Testing* mode only listed test users can sign in. In Supabase go to *Authentication → Sign In / Providers → Google*, switch it on and paste the client ID and secret.
4. **Redirect addresses:** in Supabase *Authentication → URL Configuration* set *Site URL* to your site (for example `https://recipe-box-wine-two.vercel.app`) and add these *Redirect URLs*: `https://recipe-box-wine-two.vercel.app/**` and `app.recipebox.personal://auth` (the Android app).
5. **Tell the server where it is:** in Vercel add `SUPABASE_URL` (the *Project URL*) and `SUPABASE_ANON_KEY` (the *anon public* key; it is meant to be public, the rules in step 2 protect the data) under *Settings → Environment Variables*, then redeploy. The app asks `/api/config` for them, so the Android app needs no rebuild.
6. **Use it:** open the app → *Account & backup* → *Sign in with Google*. On a phone that already has recipes, the app offers to add them to the account.

7. **AI without the passcode (optional):** add `AI_ALLOWED_EMAILS` in Vercel (comma-separated Google emails, for example `me@gmail.com, mom@gmail.com`) and redeploy. A signed-in person whose email is on the list uses the AI with no passcode: the app sends their sign-in token and the server checks it with Supabase (a made-up or unconfirmed one is refused). Anyone else, and anyone signed out, still needs `RECIPE_IMPORT_PASSCODE`. Without the list, nothing changes. Keep the list: Google sign-in is open to any Google account, and the list is what keeps strangers from spending your AI quota. With a list set, `RECIPE_IMPORT_PASSCODE` becomes optional.

Menu names in the Supabase and Google consoles change from time to time; follow their current wording if it differs.

Tests: `npm run test:sync` (sync rules, no browser); `tests/ai-auth.test.mjs` and `tests/ui-ai-account.test.mjs` cover AI access through the account, and `tests/groups-api.test.mjs`, `tests/lib-groups.test.mjs` and `tests/ui-groups.test.mjs` cover ingredient sections, `tests/ui-tabs.test.mjs` the two windows of a recipe and the trimmed texts (their headers say which servers to start). `tests/ui-cloud.test.mjs` runs the real app against `tests/mock-supabase.mjs`, a stand-in for Supabase (see the header of that file); it has not been run against a real Supabase project.
