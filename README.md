# The Museum of Terrible UI

A fake, very serious-looking museum where every exhibit is a working form control that is deliberately awful to use. The museum itself is polished and elegant (dark gallery walls, gold frames, serif plaques, spotlights), but each control inside it is horrible on purpose: you launch your phone number digit by digit with a slingshot, chase a terrified "I agree" button around the screen, set the volume by blowing into your microphone, and so on. As you move through the exhibits you fill in a "Visitor Registration Form", and at the end you receive a Certificate of Survival showing how much you suffered.

## Live demo

**https://fawadhakimi.github.io/museum-of-terrible-ui/**

## Features

### Exhibits

1. **Phone Number Catapult** (matter-js physics). Tap a digit in the pile to load it (or pull the empty slingshot for a random one), drag the slingshot back and release. Digits that fly through the "PHONE INPUT" box are added; a wandering backspace target deletes the last digit if you hit it. Valid at 10 digits. Works with mouse and touch.
2. **The Runaway "I Agree" Button**. On desktop it dodges the cursor (distance check on every mouse move), stays inside the screen and leaves a taunting message each time. It gives up after 15 dodges. On touch screens it teleports when touched and gives up after 5 tries ("Fine. You win."). "No" opens a 64-section fake Terms and Conditions modal that must be scrolled to the bottom.
3. **Volume by Blowing** (Web Audio API). The microphone's loudness (RMS) pushes the volume up; it slowly drains back down. Hold it between 70 and 75 for 2 seconds. If the mic is blocked or missing, a "Blow manually" button appears that you tap very fast instead. Missing mic permission never crashes or blocks the exhibit.
4. **Password Rules From Hell**. Seven rules appear one at a time as earlier ones pass: length, a number, digits summing to 15, a month name, an UPPERCASE colour, a word rhyming with "potato" (built-in word list), and today's day of the week. Passed rules are green, failed ones red, updated live.
5. **Birthday Slot Machine**. Day, month and year reels. Press Spin, then Stop each reel (with a little "mechanical lag"). Impossible or future dates are rejected; valid ones must be confirmed with "Yes, that's my birthday".
6. **Name by Alphabet Wheel**. A spinning SVG wheel of letters (plus SPACE and DEL). Pressing the button adds whatever is under the pointer right now, and the wheel speeds up after every press.

### Global features

- **Frustration Meter**: fixed bar on every page that rises on rage clicks (3+ clicks within 1 second), failed attempts and dodges. Labels: Calm, Mildly annoyed, Breathing heavily, Fist on desk.
- **"I give up" button** on every exhibit: never skips, shows a random sarcastic message, adds +10 frustration.
- **"Next Exhibit" button** that unlocks only when the exhibit has a valid value.
- **Progress saved in localStorage** (answers, completed exhibits, frustration, start time), so refreshing never loses progress.
- **Lobby** with the exhibit grid showing which exhibits are done, "Begin/Continue Tour" and a two-step "Reset tour" button.
- **Certificate of Survival**: every answer, total time, rage clicks, dodges, failed attempts, give-ups, a Frustration Score with a rank, "Copy result" and "Try again".
- **Hall of Fame**: top 10 fastest finishes saved in localStorage.
- Smooth page transitions and small animations, all disabled under `prefers-reduced-motion`.
- Responsive from 360px phones to 1440px desktops, touch targets of at least 44px, inline SVG icons (no emoji).

## Tech stack

- [Vite](https://vite.dev/) + [React](https://react.dev/) (JavaScript)
- [React Router](https://reactrouter.com/) for pages
- [matter-js](https://brm.io/matter-js/) for the slingshot physics
- Web Audio API + `getUserMedia` for the microphone
- Plain CSS (no UI component library)
- localStorage for progress and the Hall of Fame (every access wrapped in try/catch)
- Deployed on GitHub Pages by a GitHub Actions workflow (`.github/workflows/deploy.yml`); a `404.html` copy of the app makes page refreshes work
- Also deployable to Vercel with zero config (`vercel.json` rewrites every route to `index.html`)

### Project structure

```text
src/
  components/      Layout, ExhibitFrame (plaque + stage + Next/I give up), FrustrationMeter, Icons
  context/         MuseumContext: progress, answers, frustration, start time, rage-click detection
  data/            exhibits.js: the exhibit catalogue and plaque texts
  exhibits/        one folder per exhibit
  pages/           Lobby, Certificate, HallOfFame, NotFound
  styles/          global.css
  utils/           storage, hall of fame, scoring helpers
```

## How to run locally

You need [Node.js](https://nodejs.org/) 18 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173). To make a production build, run `npm run build`.

## Deployment (GitHub Pages)

Every push to the `main` branch builds the site and publishes it automatically:

1. In the GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions** (one-time setup).
2. Push to `main`. The **Actions** tab shows the "Deploy to GitHub Pages" run; when it turns green the site is live at `https://<your-username>.github.io/museum-of-terrible-ui/`.

The build sets `GITHUB_PAGES=true`, which makes Vite and React Router use the `/museum-of-terrible-ui/` base path.

Note: browsers only allow microphone access on `https://` pages or on `localhost`. To test the microphone exhibit from a phone, use the deployed HTTPS link.

## The exact prompt used

```text
Build a complete, deployed React web app called "The Museum of Terrible UI".

## Concept
A fake, very serious-looking museum where each "exhibit" is a working form
control that is deliberately awful to use. The joke is that the museum looks
polished and professional, but every control inside it is horrible on purpose.
The user moves through the exhibits to fill in a "Visitor Registration Form".
At the end they get a "Certificate of Survival" that shows how much they suffered.

The app must be original, fun, non-basic, fully functional, interactive,
visually appealing, responsive (works on phones and desktops), and deployed.

## Tech stack
- Vite + React (JavaScript, not TypeScript)
- React Router for pages (include a vercel.json rewrite so page refreshes work)
- matter-js for the physics exhibit
- Web Audio API for the microphone exhibit
- Plain CSS or CSS modules. No UI component library.
- localStorage for the "Hall of Fame" (wrap every read/write in try/catch)
- No backend. Everything runs in the browser.

## Pages
1. **Lobby (home page)**: museum entrance with a big title, a short fake-serious
   intro ("Est. 2026. Curating the worst interfaces known to humanity."), a
   "Begin Tour" button, and a grid of exhibit cards showing which ones are done.
2. **Exhibit pages**, one per bad component (listed below). Each has: an exhibit
   number, a fake museum plaque (title, "artist", year, a funny curator's note),
   the working bad control, and a "Next Exhibit" button that only unlocks once
   the control has a valid value.
3. **Certificate page**: shows everything the user entered, total time taken,
   number of rage clicks, and a "Frustration Score". Has a "Copy result" button
   and a "Try again" button.
4. **Hall of Fame**: the top 10 fastest finishes saved in localStorage.

## Exhibits (build in this order: 1 to 4 are required, 5 and 6 only if time allows)

1. **Phone Number Catapult** (matter-js)
   Digits 0 to 9 sit in a pile. The user drags a catapult/slingshot back and
   releases it to launch one digit at a time. If a digit lands in the input box
   at the top, it gets added to the phone number. A "backspace" target sits
   somewhere awkward. Valid when 10 digits have been entered.
   Must work with mouse AND touch.

2. **The Runaway "I Agree" Button**
   "Do you accept the Terms and Conditions?" with "No" and "I agree" buttons.
   The "I agree" button runs away from the cursor (onMouseMove distance check),
   stays inside the screen, and leaves a taunting message each time it dodges.
   On phones (no hover): it teleports when touched, and gives up after 5 tries
   with a sad message: "Fine. You win."
   "No" opens a long, silly fake terms modal that scrolls for ages.

3. **Volume by Blowing** (Web Audio API, microphone)
   "Set your preferred museum volume." A volume bar that only goes up when the
   user blows into the microphone and slowly drops back down. Valid when it is
   held between 70 and 75 for 2 seconds.
   Fallback: if the mic is not allowed or not available, show a "Blow manually"
   button the user must tap very fast to raise the volume. The app must never
   crash or get stuck because of missing mic permission.

4. **Password Rules From Hell**
   A password field with rules that appear one at a time as earlier ones pass,
   e.g.: at least 8 characters, includes a number, the numbers must add up to
   15, includes the name of a month, includes a color in uppercase, must rhyme
   with "potato" (check a small built-in word list), includes today's day of
   the week. Show passed rules in green and failed ones in red, live.
   Keep it finishable: at most 7 rules.

5. **Birthday Slot Machine** (optional)
   Day, month and year are three slot-machine reels. Press "Spin" and press
   "Stop" on each reel. Valid when the result is a real date and the user
   confirms "Yes, that's my birthday."

6. **Name by Alphabet Wheel** (optional)
   A spinning wheel of letters. Clicking adds whatever letter is at the top
   right now. The wheel speeds up after every letter.

## Global features
- **Frustration Meter**: a small fixed bar on every page. It goes up on rage
  clicks (3 or more clicks within 1 second), failed attempts and dodges.
  Its label changes: "Calm", "Mildly annoyed", "Breathing heavily", "Fist on desk".
- **"I give up" button** in the corner of each exhibit. It does not skip; it
  shows a random sarcastic message and adds +10 frustration.
- Progress saved in localStorage so a page refresh does not lose progress.
- A "Reset tour" button in the lobby.

## Visual design
- The museum frame should look elegant and premium: dark gallery walls,
  gold accents, a serif display font (e.g. Playfair Display) with a clean body
  font (e.g. Inter), soft spotlight gradients on each exhibit, framed plaques.
- The contrast between classy museum and terrible controls IS the joke.
- Smooth page transitions and small animations, turned off under
  prefers-reduced-motion.
- No emoji as icons; use inline SVG.

## Responsive requirements
- Must work well at 360px (phone), 768px (tablet) and 1440px (desktop).
- No horizontal scrolling on phones.
- Every exhibit must be finishable with touch only.
- Touch targets at least 44px.

## Code quality
- One folder per exhibit under src/exhibits/, shared state in a React context
  (progress, form answers, frustration, start time).
- Clean, readable code with short comments explaining tricky parts
  (physics, microphone, rage-click detection).
- No console errors. `npm run build` must succeed with no errors.

## README.md (required by the assignment)
Write a README with these sections:
1. Project title and a one-paragraph description of the idea
2. Live demo link (leave a placeholder: LIVE_LINK_HERE)
3. Features: a list of every exhibit and global feature
4. Tech stack
5. How to run locally (npm install, npm run dev)
6. "The exact prompt used": paste this entire prompt word for word inside
   a code block

## Deployment
- Set up the project so it deploys to Vercel with zero extra config
  (vercel.json with SPA rewrites).
- Initialize git, make clean commits as you go, and push to a new public
  GitHub repository called "museum-of-terrible-ui" (use the gh CLI if it is
  available; otherwise give me the exact commands to run).
- Then give me simple, step-by-step instructions to deploy on Vercel by
  importing the GitHub repo, and to update the README live link afterwards.
- Remind me to test the microphone exhibit on the deployed HTTPS link.

## How to work
- I am a beginner, so explain each step simply as you go.
- I have a deadline in a few hours: get exhibits 1 to 4 plus the lobby and
  certificate fully working first, then deploy, and only then add 5 and 6.
- Test the app in the browser at phone and desktop sizes before saying it is done.
- At the end, give me a checklist confirming each requirement above is met.
```
