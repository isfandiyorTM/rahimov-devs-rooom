# Before the bell / Qo‘ng‘iroqdan oldin

**Play it:** https://isfandiyortm.github.io/rahimov-devs-rooom/

A first-person 3D game set in the Rahimov Devs computer room. The lesson starts
soon: turn on the lights and computers, push in the chairs, throw the paper
balls into the bin and return lost things before the bell rings. Or just walk
around and sit at any desk. It works with keyboard and mouse or touch, in Uzbek
and English.

## Run it

Upload the whole folder to any static host (GitHub Pages, Vercel, Netlify) and
open `index.html` through its web address. There is nothing to build or install.
Double-clicking `index.html` on a computer does not work: browsers block the
game's JavaScript modules in files opened that way.

## Poster links

Every student poster in the room can open that student's website. The player
is always asked first ("Bu veb-saytni ochaymi?") and the site opens in a new tab.
The big Rahimov Devs sign opens https://rahimovdevs.tech.

To add a link:

1. Open [docs/poster-numbers.jpg](docs/poster-numbers.jpg) and find the poster's
   number (1 to 60 on the poster wall, 61 to 71 on the right wall).
2. Add a line to [sites.js](sites.js), for example
   `5: {url: 'https://example.com', name: 'Coffee Uzbelas'},`
3. Push the change. Posters without a link tell the player it is not added yet.

## Without internet

After the first visit the browser keeps a copy of the game (`sw.js`), so it opens even
without internet. Each visit also fetches a fresh copy in the background, so a change you
push, including new poster links, shows on a player's next visit after that. The shared
leaderboard needs internet; without it the game shows the device's own top 10.

## Slow computers

On built-in graphics (Intel, basic Radeon, phones) the game bakes the light while it loads:
the four ceiling lamps and their shadows are drawn once into the floor and the walls, and
everything else is lit by a cheap shader, so no light is worked out per pixel while playing.
It looks nearly the same and draws a frame about twice as fast as before. Settings →
Graphics: Low always bakes the light, High always uses live lights and soft shadows.

## Shared leaderboard

Wins can be saved to a top 10 that every player sees, one for each level and one for
each day's daily challenge. It runs on a small Vercel server; see
[server/README.md](server/README.md), which also explains how to remove a score.
Without internet the game shows the top 10 of the device instead.

## Translations

All texts are in `js/lang.js`. [docs/TRANSLATIONS.md](docs/TRANSLATIONS.md) lists
every one in English and Uzbek for a native speaker to check, with notes on the
wordings we are least sure about.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | The page: menus, dialogs and the on-screen buttons |
| `css/style.css` | All styles |
| `js/lang.js` | Every text in Uzbek and English. Add a key to both languages |
| `js/game.js` | The game: the room, jobs, throwing, sound, leaderboard, typing game |
| `sw.js` | Keeps a copy of the game so it opens without internet |
| `sites.js` | Links for the student posters |
| `assets.js` | The poster photos, as pictures packed into one file |
| `vendor/` | three.js, the 3D engine |
| `server/` | The shared leaderboard server, deployed on Vercel |
| `docs/` | The numbered poster map and the translation sheet |

## Credits

3D engine: [three.js](https://threejs.org) (MIT licence, see
`vendor/three-LICENSE.txt`).
