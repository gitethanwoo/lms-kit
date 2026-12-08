# Sandbox

`pnpm sandbox` runs Folio with local stand-ins for every AWS service it uses. The app code is the same as on AWS: only the environment differs, so what works here exercises the real upload, job, event and playback paths.

```bash
pnpm sandbox:setup   # once
pnpm sandbox
pnpm sandbox --reset # a fresh database, demo and stored files
```

It needs Docker, ffmpeg (`brew install ffmpeg`) and `LMS_DEMO_PASSWORD` in `.env`. Captions need `pnpm sandbox:setup`, which uses [uv](https://docs.astral.sh/uv/) to install Cohere Transcribe 2 Nano and download the model (about 1.7 GB, into the Hugging Face cache). It runs on MLX, so Apple silicon only; elsewhere the sandbox runs without captions.

## What runs where

|            |                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| App        | `http://localhost:3000`. One `next dev` process that is also the worker (`LMS_ROLE=worker`): it runs jobs and reads media events.      |
| Postgres   | The compose service, database `lms_kit_sandbox`. Migrated and seeded the first time.                                                   |
| Email      | Mailpit, inbox at `http://localhost:8025`.                                                                                             |
| S3 and SQS | emulate, at `http://localhost:4007`. Buckets `lms-uploads` and `lms-video`, queue `lms-media-events` ([`emulate.yaml`](emulate.yaml)). |

## How each AWS service is stood in for

**S3.** emulate keeps objects in memory and takes single-request uploads only. [`s3-mirror.ts`](s3-mirror.ts) sits in front of it and copies every stored object to `sandbox/.data/s3`, then puts them back on the next start, so uploads survive restarts. Payload's uploads go through the app (`S3_CLIENT_UPLOADS=false`) and videos go up in one signed PUT, which S3 allows up to 5 GB.

**SQS.** emulate. On AWS, EventBridge puts MediaConvert and Transcribe job events on the queue; here the stand-ins below post the same events themselves, and the worker reads them the same way.

**MediaConvert.** [`src/media/sandbox/ffmpeg.ts`](../src/media/sandbox/ffmpeg.ts) makes the same outputs: HLS at 360p and 720p (never upscaled) with a master playlist, and a poster frame, under `video/<id>/` in the video bucket.

**Transcribe.** [`src/media/sandbox/nano.ts`](../src/media/sandbox/nano.ts) runs [`transcribe/transcribe.py`](transcribe/transcribe.py) on the audio and writes the result where Transcribe would: the transcript JSON and WebVTT captions under `video/<id>/captions/`.

**CloudFront.** `VIDEO_DELIVERY=app`: the app serves `/video/*` from the video bucket itself, after checking the viewer teaches the course or is enrolled in it. On AWS, CloudFront serves those paths and the app sets signed cookies instead.

**SES.** SMTP to Mailpit (`SMTP_URL`).

## The demo video

The seed makes the _Finding light_ lesson's footage from the course photos, narrated with macOS's `say`, and sends it through the pipeline like an upload, so its captions come from Nano. The footage is cached in `sandbox/.cache`. Without `say`, the lesson shows its still instead.

## Not covered here

The AWS side of each service (MediaConvert job settings, Transcribe output, EventBridge rules, CloudFront signed cookies) only runs on AWS. Those adapters sit behind the same functions as the stand-ins: `startEncode`, `startCaptions` and `grantVideoAccess` in `src/media/`.
