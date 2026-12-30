# Working on Pip's Sunfair

Read this, then your package in `docs/plan.md`, then the sections it links to, the lines for your package in `docs/lessons.md`, and the reports in `docs/progress/` of the packages it needs. You do not need any other conversation.

## Set up and commands
Node 22. Plain JavaScript with JSDoc types, built with Vite, for Safari/iOS 15.

| Command | What it does |
| --- | --- |
| `npm ci` | install; this also turns on the pre-commit hook (`npm run quick`) |
| `npm run dev` | the game on this machine |
| `npm run quick` | lint, types, dead code and the tests of what changed |
| `npm run verify` | all checks and the production build |
| `npm test` | the unit tests alone |
| `node --import pips-engine/testing/register.mjs --test tests/<folder>/<file>.test.js` | one test file |
| `npm run e2e` | the game in a real browser (`npx playwright install chromium` once) |
| `npm run screens` | the screens on a phone and a tablet |
| `npm run clip` | nobody walks through anybody, measured for hundreds of parks |
| `npm run bake` | the baked pictures; `npm run bake -- --check` is part of `verify` |

## The game in five lines
- A child runs a fun fair on an island: rides, stalls, paths, trees. Animals come to visit, each with a small book of what it wants that day.
- Who misses something hangs a balloon in the air. A tap turns the sun back to just before that moment. Put something down, and the rest of the day goes another way.
- The whole day is worked out ahead from the park. What was, stays: nothing before a change ever moves.
- Hearts in the evening blow away the clouds over a new area, where a giant animal sleeps. No money, no losing, no levels.
- The park is drawn in pixels with real light; on your own coaster you ride along in 3D. The rules are in `docs/design.md`.

## Rules that are never negotiable
1. No ads, tracking, accounts, or runtime requests to other servers. The only exception is crash reports, which are off until an adult turns them on.
2. No timers, lives, streaks, "come back tomorrow", or anything that punishes trying. A lasting reward comes only for a real achievement.
3. Colour is never the only signal. Needs, stalls, paths, shade and what is chosen are also readable from shape.
4. Runs on Safari/iOS 15 and an iPad Air 2. See the budgets in `docs/architecture.md`.
5. **Nobody walks through anybody or anything, and nobody pushes in.** It is measured (`npm run clip`), for hundreds of parks. Never weaken that test or its limits.
6. **What was, stays.** Something put down at tick t changes nothing up to t, and the same park gives the same day on every device. Also measured, also never weakened.
7. **Every animal moves like the real one,** never like a statue that slides. Look up how it moves before you make it. With a calm version. The owner asked for this in so many words.
8. **Every ride starts from a real one:** its sheet in `docs/rides/`. The owner asked for this too. We take the type of a ride, never the design, name or figure of one park or maker.
9. `src/core/`, `src/shared/` and `src/worker/` import no DOM, no WebGL and no `Math.random()`. `src/core/` uses no function that differs between devices, such as `Math.sin` or `**`. Nothing in `src/` imports Three.js.
10. Only `src/platform/store.js` touches `localStorage`, only `src/platform/pictures.js` IndexedDB. Never clear either: the other Pip games live on the same origin.
11. Every text on screen is a message key. No loose strings. Every page says `translate="no"` and has `<meta name="google" content="notranslate">`: the game has its own languages, and a browser that translates it garbles them.
12. A finger never has to aim, no park is ever lost, and what lights up before letting go is what letting go does.

## This repository is public
- No names or addresses of people, no links to conversations, projects or private files, in code, documents, commits or comments. The only names are the author in `LICENSE` and the attribution lines of a commit.
- **A commit message ends with its `Co-Authored-By:` line and nothing after it.** No `Claude-Session:` line, also when your tools propose one. Look at `git log -1` before you push.
- No doubts about names or brands. Put such a question to the owner.
- The tunes come from AI-made tracks. README and `THIRD_PARTY_NOTICES.txt` say so, and must keep saying so.
- No recordings, downloaded models or pictures of others: photos of real rides are linked, never copied. No screenshots or measurements, except the few pictures that the documents show and what `npm run bake`, `npm run images` and `npm run beginnings` make.

## How we work in parallel
- Edit only the files your package owns (`docs/plan.md`). If you need a change elsewhere, describe it in your report instead of making it.
- Files that change hands are in `docs/plan.md`, "Shared files": one owner at a time.
- `src/contracts.js` leads. If the contract is wrong, change it in a small commit of its own, before the code that uses it, and say which packages it affects.
- A ride, thing, animal or giant is a set of files with its name and one line in each index (`docs/architecture.md` section 2). Nothing else knows it.
- How visitors choose is known in `src/core/day/` and nowhere else.
- Each feature keeps its own CSS file and its own messages file. There is no shared stylesheet to append to.
- Keep files under 400 lines and lines under 160 characters. Split by responsibility before you pass that.
- There are no pull requests while the game is being made. Everyone pushes finished, green work straight to `develop`. Leave `main` alone: it follows when the game is finished, and from then on changes go through pull requests.

## Pushing to `develop`
Several packages push at the same time, and nobody waits in a queue. Work in your own clone:
1. Commit only files your package owns. Name them in `git add`; do not use `git add -A`. The hook runs `npm run quick`: lint, types, dead code and the tests of what you changed, in about a minute. Of a test file that takes over ten seconds it runs only a part, unless what that file measures changed (`LONG` in `tools/quick.mjs`; a new one goes in there). `npm run verify` and GitHub run all of it.
2. Before the push that finishes something: `npm run verify`, once.
3. `git fetch origin develop && git rebase origin/develop`, then `npm run quick`. Not everything again: GitHub does that.
4. `git push origin HEAD:develop`. If it is rejected, someone was first: only step 3 again.
5. Look at the checks on GitHub afterwards (a push that changes only documents starts none). One run goes at a time, and of those that wait only the newest stays: look at the first run that contains your commit, an older one shows as cancelled. Do not wait in your turn for it. Nothing is published unless all are green. If your commit turned `develop` red, mend it or `git revert` it before anything else. If someone else's did, do not repair their files; tell it in your report and go on.

- **Never `--no-verify`,** also not when a check fails on something that is not yours: then say so in your report and let the owner of that file mend it. A test that fails because the machine is busy is a fault of that test; its owner counts processor time instead.
- Push in small steps that each leave the game working. Half-finished work stays in your clone.
- Never force-push, and never rewrite a commit that is on `develop`.
- A conflict in a file you do not own means one of you edited the wrong file. Keep the version on `develop` and move your change to your report. In an index with one line for each kind: keep all lines.
- Start commit messages with the package: `R3: the floor carries the cups`.

## Your report: `docs/progress/XX.md`
Each package has its own report file, so nobody edits the same one. Write it in your last push. It holds, in this order:
1. `Status: done`, or what is missing.
2. How you checked each "Done when" line.
3. How you met your lines in `docs/lessons.md`. For a ride: yes or why not, for every point of its sheet.
4. What you did not check.
5. Changes you need in files of others, each with the name of the package.
6. What would also suit the other Pip games, in one or two lines.

A package that waits for yours looks for `Status: done` on `develop`, or for the first push that the plan names.

## Before you call a package done
- `npm run verify` is green. Never skip, weaken or delete a test to get there.
- If you changed a screen, the park or `app/` after D1, `npm run e2e` is green too.
- Look at your part in the real game (`npm run dev`), not only on a page of its own.
- For anything visible, take screenshots at 375x667 and 1024x768, and look at them, in grey too. For anything that moves, look at a row of pictures of the whole movement. For a new shape, from four sides. Show them in your conversation, not in the repository.
- **Films and pictures go in your own conversation,** as files attached to a reply, with one line on what to look at. The coordinator of the build looks at every one and is the only reviewer. Go on meanwhile, unless the plan says to wait for a yes.
- State what you did not check. A phone-sized browser is not a phone, drawings are not frames per second, and a simulated child is not a child.
- Update the document your change makes wrong, in the same push. Change only the lines that are wrong, because others edit the same documents. In `docs/research/`, keep what was found and add what changed.

## Code from the engine
The skill `using-pips-engine` (`.agents/skills/`, and `.claude/skills/` for Claude Code) explains the engine: read it before you touch anything that imports from it. It is installed with [forward-nexus](https://www.npmjs.com/package/forward-nexus): do not edit it here, `npx forward-nexus@3 update -y` takes the newest text.

What the games share comes from [pips-engine](https://github.com/taurgis/pips-engine) (`package.json` pins the commit): the building blocks of the sound, Pip's figure for the bake, the parts round the game (back, installing, updates, crash reports, play limits, the frame loop and the judge of a slow device), the save and what lies around it, the languages and the shared screens, the parts of the start screen and its style sheets, the test kit, what the build makes for the page, and the checks in `tools/`. `docs/architecture.md` section 9 says which files, and what stays Sunfair's own. **A change to them is made there,** not here; a file of one line (`export * from 'pips-engine/...'`) only keeps the old path working. When the pinned commit changes Pip, `npm run bake pip pip-low`, look at the pictures and commit them. The engine paints his face (brows, blush, mouth) in a material, which the bake cannot read: `art/models/pip/face.js` paints it into the shape, with the engine's `fox/face-flat.js`.

## Code taken from elsewhere
The game began as a copy of `https://github.com/taurgis/pips-burrow`, MIT, by the same author; `docs/architecture.md` section 9 records what came from it. What the games share has since moved into the engine, so it is not copied from another game. Never push to another game's repository. `docs/reference/` holds our own sketches: read them, do not import them, and do not copy their style.
