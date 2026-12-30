# MediaMerge - Asset Management & Streaming Platform

Digital asset management with territorial licensing, encrypted streaming and royalty accounting.
React + Node.js + Express + MongoDB + FFmpeg.  Learner: Manu Kumari (2300320150036)

## 1. Install (Windows, run once, then open a new terminal)
```
winget install OpenJS.NodeJS.LTS
winget install MongoDB.Server
winget install Gyan.FFmpeg
```
MongoDB must be running (the Windows installer normally sets it up as a service).

## 2. Start the server (inside the `server` folder)
```
copy .env.example .env
npm install
npm run seed
npm start
```
On Mac or Linux use `cp` instead of `copy`. Change `JWT_SECRET` in `.env`.
`npm run seed` **erases** existing MediaMerge data and creates the demo data.

## 3. Start the website (second terminal, inside the `client` folder)
```
npm install
npm run dev
```
Open http://localhost:3000

## Demo logins (password `Demo@1234`, local demo only)
| Email | Shows |
|---|---|
| subscriber@mediamerge.io (India) | plays Cyber Odyssey and Tech Summit |
| viewer.fr@mediamerge.io (France) | territory geo-block on Cyber Odyssey |
| admin@mediamerge.io | royalty settlement and asset upload |

Indie Music Sessions is blocked for everyone: its licence ended on 30 Nov 2026.

## Tests
`npm test` in `server` (needs MongoDB and FFmpeg; uses the `mediamerge_test` database).

## How protection works
FFmpeg writes AES-128 encrypted HLS. The content key is stored in MongoDB and released only to a
60-second stream token, issued after licence-window and territory checks.

## Differences from the submitted code document
- Encryption is **HLS AES-128**, not full EME DRM (Widevine / PlayReady / FairPlay). It does not stop a
  logged-in viewer from recording or extracting a stream.
- The user and country come from the login token, not the request body, so they cannot be typed in by the viewer.
  Country is a profile setting; there is no IP-based geolocation.
- No built-in fallback JWT secret. Mongoose 9 replaces 8 because of security advisories in the older driver.
- Cyber Odyssey and Tech Summit licences run to the end of 2027 so the demo still plays after 2026.
- Sample media are generated test patterns and tones.

## AI tools used
This code was generated with the help of Claude (Anthropic).
