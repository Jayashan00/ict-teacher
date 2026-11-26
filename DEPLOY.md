# Putting the site on Vercel

Vercel cannot keep files on disk, so online the site keeps its data in a Redis
database and its uploaded files (PDFs, audio, the 3D character) in Vercel Blob.
Both are added from the Vercel dashboard. The code switches by itself when it
sees their settings; on your computer it keeps using local files.

## 1. Put the project on GitHub

Create a new repository and push the whole `ict-portfolio` folder to it.
`node_modules`, `.env` and local data are already ignored.

## 2. Import it into Vercel

In Vercel choose Add New, Project, and pick the repository. Leave the Root
Directory as it is (the top of the project). The build settings come from
`vercel.json`, so do not change them. Before you press Deploy, add these under
Environment Variables:

| Name | Value |
| --- | --- |
| `JWT_SECRET` | a long random string, 30 characters or more |
| `ADMIN_EMAIL` | the email you will sign in with |
| `ADMIN_PASSWORD` | the admin password |

Press Deploy. The first deployment builds, but the pages will say the site
could not load, because there is no database yet. That is expected.

## 3. Add the database

In the project, open Storage, Create Database, choose Upstash for Redis (from
the Marketplace), keep the free plan, and connect it to this project. Vercel
adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` (or the `UPSTASH_REDIS_REST_`
versions) to the project for you.

## 4. Add file storage

Open Storage, Create, Blob. Set the access to **Public**, and tick
**Add a read-write token env var to this connection**. Connect it to this
project. Vercel adds `BLOB_READ_WRITE_TOKEN`.

Public is needed because students open the notes, audio and 3D character
directly. Do not upload anything private to the lessons.

## 5. Redeploy

Open Deployments, choose the latest one, and Redeploy, so the site picks up the
new settings.

## 6. Check it

- Open `https://your-site.vercel.app/api/health`. It should show
  `"data":"redis"` and `"uploads":"blob"`. If it shows `file` or `local`, the
  database or Blob store is not connected to the project, or you have not
  redeployed.
- Open `/admin` and sign in with the email and password from step 2.
- In Profile, upload the 3D character again. In Lessons and Lesson voice, add
  the lessons, PDFs and recordings. Nothing from your computer is copied up
  automatically: the online site starts with the same starting content the
  local one did.

## What is different online

- The AI talking greeting (D-ID) cannot be generated on Vercel, because it runs
  for several minutes. Everything else works the same.
- To change the admin password later, change `ADMIN_PASSWORD` in Vercel and
  redeploy.
- To wipe the online data and start again, delete the key
  `ict-portfolio:data` in the Upstash console.

## What has and has not been tested

The Redis storage was tested against a stand-in database, and the site was
re-tested running locally. The Vercel Blob uploads and the Vercel deployment
itself were written from Vercel's documentation and have not been run on a real
Vercel account yet. If a step fails, `/api/health` and the deployment's Logs
tab show what the server sees.
