# ICT teacher portfolio

A portfolio and class site for one ICT teacher, in English, Sinhala and Tamil.

- Home, Our classes, About us, Contact us
- Our classes: Ordinary Level (Grade 6 to 11) and Advanced Level (2028 A/L,
  2029 A/L, one-year fast track). Each class lists its lessons, and each lesson
  has notes (PDF), a tute (PDF) and a video.
- A 3D hero: the teacher's photo, cut out and given real depth, on a pedestal
  with topic cards orbiting around him. It turns as the pointer moves.
- An admin panel to manage lessons, the profile text in all three languages,
  and messages from the contact form.

`apps/api` is the Node.js + Express backend. `apps/web` is the React + Vite
website (three.js for the 3D).

## Run it locally

You need Node.js 20 or newer and pnpm (`npm install -g pnpm`).

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173. Admin is at http://localhost:5173/admin:
`admin@example.lk` with password `ict-admin`.

To change the admin email or password, copy `apps/api/.env.example` to
`apps/api/.env`, edit it, run `pnpm reset`, and start again. `pnpm reset` clears
all saved data and brings back the starting content.

## First things to change (Admin, Profile tab)

- The teacher's name and site name (they start as "Yasiru Rathnayaka" and "ICT Class")
- The About text and qualifications (placeholders)
- Phone, WhatsApp number, email, location

Then, in the Lessons tab, pick a class and add its lessons. For each lesson:
type the title (in one or more languages), paste a YouTube link, save, then
choose Edit to upload the notes and tute PDFs.

The Sinhala and Tamil wording of the fixed site text is in
`apps/web/src/i18n.js`. Have a fluent speaker read it before launch.

## The 3D teacher at the smart board

The home page has a 3D classroom: a full-body character stands beside a smart
board and gives a short lesson. He turns to the board, points at each part as
it appears, turns back and explains it, with captions in the chosen language.

- **The character.** The project ships with a plain stand-in figure
  (`apps/web/public/models/teacher-default.glb`). To use the teacher's own
  lookalike, create a rigged avatar from his photos at https://avaturn.me,
  export it as GLB, and upload it in Admin, Profile, "3D teacher". Any humanoid
  GLB with standard bone names (Hips, Spine, Head, LeftArm, LeftForeArm,
  LeftHand ...) works; if the file includes an idle animation it is used. If
  the avatar has mouth blendshapes (jawOpen or visemes) the mouth moves while
  he talks. This was tested with the stand-in figure, with and without its
  idle animation, but not yet with a real Avaturn file.
- **The lesson.** A 13-step lesson, "How a computer works", written in Sinhala,
  English and Tamil in `apps/web/src/three/lesson.js`. The site opens in
  Sinhala. The board drawing is in `apps/web/src/three/smartboard.js`.
- **The voice.** In Admin, "Lesson voice", each step's words can be edited and
  recorded (press Record, read the line, press Stop) or uploaded as an audio
  file, for each language. The lesson plays the recording when there is one.
  Without a recording it uses the browser's own voice, choosing a male voice:
  Microsoft Edge has a Sinhala one, most other browsers and phones do not, and
  then the lesson shows captions only. Recording every step is what makes the
  voice clear and correct for every student.

## The 3D hero and the photos

- `apps/web/public/teacher-cutout.webp`: the photo with the background removed
- `apps/web/public/teacher-depth.jpg`: its depth map (brighter = closer)
- `apps/web/public/teacher-about.jpg`: the photo on the About page

To use a different photo in the hero, replace the first two files with a new
cutout (transparent background, 2:3 portrait) and its depth map. Without a
depth map the figure is flat but still works: remove `depthImage` from the
profile in `apps/api/src/seed.js`.

## Optional: AI talking greeting

With a D-ID API key in `apps/api/.env` (`DID_API_KEY=`), the Profile tab can
generate a lip-synced greeting video of the teacher in each language, shown as
a "Play greeting" button on the home page. Each clip uses D-ID credits. The
Sinhala and Tamil voice names in `.env.example` are Microsoft voice ids and
have not been tested with D-ID.

## Putting it on Vercel

See `DEPLOY.md` for the steps. Online, data is kept in Upstash Redis and uploads
in Vercel Blob; `apps/api/src/db.js` and `apps/api/src/app.js` switch by
themselves.

## Run as one server

```bash
pnpm build
pnpm start
```

The API then serves the built website too, on http://localhost:4000. Run this
way, data lives in `apps/api/data/db.json` and uploads in `apps/api/uploads/`.
