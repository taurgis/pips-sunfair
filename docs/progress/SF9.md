# SF9: the parts of the start screen and the style sheets from the engine

## 1. Status: done

Sunfair takes from [pips-engine](https://github.com/taurgis/pips-engine) 0.36.0 the parts of its start screen (`ui/home/parts.js`: language, sound with its question, settings, name, Play), the words that are the same, and what the games share of `variables.css`, `base.css`, `settings.css`, `corner.css` and the top row of `home.css`. `docs/architecture.md` section 9 says what stays here. No new ride, park or screen.

## 2. "Done when"

The plan asks that nothing looks or works differently.

| Line | How it was checked | Result |
| --- | --- | --- |
| The screens | `compare:screens` of the engine, in eight languages at three sizes | 0 of 508 screens differ |
| The words | Every key of the start screen, before and after | The same in Dutch and English |
| Checks | `npm run verify` and `npm run e2e` | Green |

Of the shared words only Dutch and English are taken, the two that the start screen has. All sixteen would change what the other languages show; package TR adds them.

## 3. Lessons

No line of `docs/lessons.md` names this package.

## 4. What I did not check

A real iPad or iPhone. WebKit runs on GitHub only.

## 5. Changes needed in files of others

None.

## 6. What would also suit the other games

Nothing new: the parts already come from the games.

## After it: H1b (engine 0.38.1)

A change of look, chosen by the owner for every game: the title, Back and the close button of the settings stay in sight while a page scrolls, and an arrow says that there is more below. Both are the engine's; the rules of its own for the head of the settings are gone from `ui/settings/settings.css` and `corner.css`.
Checked: `npm run verify` green; `compare:screens` shows differences on settings screens only. In `npm run e2e` on the build machine two tests of `fingers.e2e.mjs` at 1024x768 failed, and failed the same way without this change; the run on GitHub decides.
