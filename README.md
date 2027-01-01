<div align="center">

# Patchbay

**A desk full of plugs and cables, in a browser window.**

Files come in over an internet line, get better on the way, and go out again for money.<br>
It starts with four modules and ends with restarting the universe.

![A desk halfway through the game, with files moving along the cables](docs/desk.webp)

[What it is](#what-it-is) · [Run it yourself](#run-it-yourself) · [New in 0.4](#new-in-04) · [How it's made](#how-its-made)

</div>

> [!IMPORTANT]
> **This is a fan-made game, based on [Upload Labs](https://store.steampowered.com/app/3606890/Upload_Labs/) by EnigmaDev Studios.** The idea, and the way it plays, come from them. All credit for that is theirs. Theirs is the original, it's free on Steam, and you should play it.
>
> Patchbay is an unofficial hobby project. It isn't made, approved or supported by EnigmaDev Studios, and there's nothing for sale in it. [More about that](#where-it-comes-from)

## What it is

You have a desk and a lot of modules. Each one does one thing: grab a text, check it for viruses, send it out. You decide what goes where, with cables. A plug on the right gives, a plug on the left takes, and the shape and colour tell you what fits.

Then it grows. Images, sound, video and whole games. A lab, a research tree, a factory, a market for coins, a machine that learns. And somewhere far along, the question why the universe is so slow.

- **192 modules** in twelve kinds, and **six sorts of files** with 44 marks that change what they're worth
- **102 things to find out**, 36 skills, 58 awards, 54 orders, and 13 rules for the next universe
- **It leads the way:** a next step in the corner, a ring round what to press, and a short guide the first time
- **Mouse, keyboard or fingers.** The same game on your PC and your phone
- **No adverts, nothing for sale**, and it asks the internet for nothing

| | |
|---|---|
| ![Selecting the network switch greys out every other cable](docs/selected.jpg) **Follow one cable.** Select a module and everything it isn't connected to goes grey. | ![What's holding you back](docs/advice.jpg) **What's holding me back?** A copy of your game tries every upgrade and says which one earns the most. |
| ![A desk of 363 modules from far away](docs/whole-desk.jpg) **It gets big.** 363 modules, and it still moves smoothly. | ![The research tree](docs/research.jpg) **Something to find out.** The research tree, once you have a lab. |

![Three phone screens: the whole desk, close up, and the upgrades](docs/phone.jpg)

## Run it yourself

You need Python 3.10 or newer. There's nothing to install.

```
git clone https://github.com/vve1sh/patchbay
cd patchbay
python server.py
```

Then open http://localhost:8101. Your saved games go in the folder `data`, and in your browser.

Or with Docker: `docker compose up -d`.

### On an Android phone, without internet

There's an app with the whole game inside: [the newest `…-android` release](https://github.com/vve1sh/patchbay/releases). Open the `.apk` on your phone, and allow the install when Android asks. Android 8 or newer.

**On a Samsung phone, Auto Blocker stops every `.apk`,** whoever made it: it only lets app stores install something. Either play [the web version, installed from the browser](#on-any-phone-without-an-apk), or switch Auto Blocker off for a moment (Settings, Security and privacy, Auto Blocker), install, and switch it on again. Updates need the same.

- **It works without internet.** The game itself never goes online.
- **It tells you about a new version** and puts it on from inside the game. For that, and only that, it asks GitHub now and then. Settings, This app, switches it off. Android always asks you first, and refuses anything that isn't signed with the same key.
- **The game is saved in the app.** Settings, Save to a file, now and then: that's also how you move it to a new phone or to the browser. Taking the app off the phone takes the saved games along.

It's a small shell of our own around `site/`, in `android/`, without other people's libraries. GitHub builds it and tries it on a pretend phone, in flight mode and updating itself, and only then makes the release.

[Privacy](PRIVACY.md): the app collects nothing. There's also a build that follows [Google Play's rules](android/PLAY.md), although it isn't in the shop.

### On any phone, without an .apk

Open the game in a browser over https, wait a few seconds, and choose Settings, On this device, Install (or Add to home screen in the browser's menu). It gets an icon of its own, opens without internet, and is always the newest version when there is internet. Browsers only do this over https or on `localhost`, not on a plain `http://` address in your network.

### Let other people in, with an invite code

On its own, anybody who can reach the server can play, which is meant for at home. Want to share it over the internet? Put it behind something that gives it https (a tunnel or a reverse proxy) and tell it its address:

```
PUBLIC=https://game.example.com OWNER=Sam python server.py
python server.py admin        # choose the admin password
```

- Whoever comes in that way needs a **code**, and picks a first name. Everybody gets saved games of their own.
- Log in as admin under the cog for the **dashboard**: make codes, see how far people get, where they stop, which modules they use, and what they wrote to you.
- It's all in one SQLite file. Codes, keys and the password are only kept as fingerprints. No addresses, no e-mail, no trackers, and the welcome page tells people what you can see.
- One button removes a player and everything about them.

The server decides who's outside by the address and by the headers a tunnel or proxy adds (`X-Forwarded-For`, `CF-Connecting-IP` and so on). Use a proxy that sets them.

## New in 0.4

**0.4.6.2:** the what's new message opens in the middle of the screen, with the game slightly blurred behind it. Escape puts it away until next time, "Got it" for good.

**0.4.6.1:** the art styles, refined.

- **8-bit:** every icon is drawn on an even grid and shown pixel for pixel. Plugs are drawn by hand, and an empty one is hollow. Charts, sliders and research lines go in steps too.
- **Cartoon:** calmer. No more dots behind the words, two flat tones, lines that aren't quite straight, and a desk of dots.
- **Modules keep their own colour** in both, also the red and orange ones, which looked grey.
- **Original:** what floats over the desk no longer lets modules shine through, and every header has a hint of its own colour.
- **Bricks is gone.** Did you use it? You're back on Original.

**0.4.6:** pick an art style.

- **More ways to draw the same desk.** Original, 8-bit or cartoon, at the top of Settings. Modules, cables, icons, letters and the desk itself all change.
- **They go with every colour.** Pick any background and accent on top, and it stays easy to read.
- **It's in your saved game,** so your other devices look the same.
- **The 8-bit letters are our own,** drawn for this. No downloads, no other game's artwork.

**0.4.5:** better tunnels, and a flash on the Range.

- **Junctions.** Press a tunnel where you want one, or let go of a cable on it. More cables go in and out there, and dragged away it gets a branch.
- **Press a tunnel for everything about it:** what's waiting, what runs through, a junction, or taking it away. Every opening works both ways now.
- **Tunnels are part of the grid.** Squares of the desk cut out, with glass on top, and cables slip under the edge where the glass is missing.
- **Green when you get in, red when you don't.** A target on the Range flashes, close by and from far away.

**0.4.4:** a cable tunnel, blueprints with grey boxes, and cables that stay exact.

- **Cable tunnel.** A glass tube under the desk, as long as you make it, round a corner if you want. Any cable fits in it. Press the way out and it lists the ones waiting to be plugged in. Modules stand on top of it as usual.
- **Turn a module round** (R), so it takes on the right and gives on the left.
- **Blueprints leave grey boxes** for what you can't place yet, with the reason. Press one once you can, and its cables come too.
- **Cables stay exact while you move things.** What you see while dragging is what you get when you let go.
- **Copy and paste brings the arrangement, not the cables.** A blueprint still keeps them.
- **The Range no longer gets stuck.** Climb goes to the highest level you can win, drops back after a loss, and tells you what's missing. Weak spots fit in any socket.
- **Research pays by the kind of file.** Images, sound and later files teach a lab much more than text, and the research tree says how long something will take.
- **Folders grow** to ten sockets, one upgrade at a time.
- **The next step only asks for what's in reach.** Is it still far off, then it names something you can find out in the meantime.
- **Completed awards at the top**, newest first.
- **Your own colours from the first moment.** The page no longer opens in green first.

**0.4.3:** your own colours, a server light and a faster night shift.

- **Pick your colours.** Settings has eight backgrounds and eight accents, and one of your own for both. Everything follows, and it stays easy to read whatever you choose.
- **Plain module names.** The white labels behind them are gone.
- **Is the server there?** The dot on the cog says so: green for online, red for offline. Settings tells you when your game was last saved there, and has a button to save it to a file. When the server comes back, your game goes there by itself.
- **Night shift at 2x, 5x, 10x or 25x.** Press it to go round. The faster it goes, the sooner it's used up, so an hour earns the same at every speed.

**0.4.2:** cables that belong together run together.

- **Streams.** Cables of one kind to the same module join into one line and split at the plugs. Other cables to that module run right beside it, through the same gap.
- **The more cables in a stream, the thicker the line.** Point at it and you see how much goes through.
- **Press a stream** and choose which cable you mean, or pull them all out.
- **See the way before you let go.** Pull a cable to a plug, and you see where it will run and which stream it joins.
- **Show one kind only.** Press C and pick money, for example: all other cables go grey.
- **Fixed:** the cable in your hand was invisible.

**0.4.1.1:** a very dark forest green desk with soft white, and names on white labels. Rings on empty plugs breathe softly instead of jumping, and a plug without a cable gets its ring after a second and a half instead of twenty.

**0.4.1:** the web version keeps a copy on your device, so it opens without internet and installs without an `.apk`. The Android app says what to do when Samsung's Auto Blocker stops an update.

- **An Android app** that works without internet, and updates itself from inside the game when you say yes.
- **The next step never asks for something you can't get yet.** Whatever it names is always in Upgrades with its price, and until you can afford it, it says "Save up for…" with how far you are.
- **Forgotten a cable?** Pull cables out to put a switch in between, and the plugs that still need one get an orange ring. At the top left you see how many there are, and a press takes you to them one by one.
- **Patch panel**, a new upgrade after the Network switch: a switch takes over all the cables in one press, and forgotten plugs get theirs back. Undo works on it.
- **Questions fit on a phone.** "Start this game over?" and the others used to run off the right side.
- **Turn your phone, or unfold it,** and you keep looking at the same modules.

## New in 0.3

**0.3.1:** nothing on a module is ever cut off any more. A line that doesn't fit gets a touch smaller, then a shorter name, and then the least important number steps aside. A test tries it on every module with the longest numbers there are.

- **Cables turn at the first point,** go round modules instead of under them, and get a lane each.
- **Select something** and all other cables go grey.
- **Half tiles.** Modules fit closer together, without empty strips.
- **Vaccine lab:** finally something to do with viruses. It turns them into money, and into immunity: a bit more income for good.
- **Network switch and Processor switch** join all your lines, or all your processors, into one fast stream.
- **Very soft sounds** for sales and for files on their way.
- **A new phone version.** One line of money, one bar at the bottom, and the desk in between.
- **A short guide** the first time, and again whenever you want it from Settings.
- **Invite codes, a dashboard and a feedback box.**
- Tools that fold away, and calmer buttons everywhere.

<details><summary>New in 0.2</summary>

Modules that tile, a Tidy that follows the cables, What's holding me back, boxes that fold modules into one, a Buyer that upgrades for you, three modules that run on real numbers from home, ambient sound, and friendlier prices from the lab on.

</details>

## How it's made

Plain JavaScript and plain Python. No framework, no build step, no packages.

| | |
|---|---|
| `site/js/engine.js` | Modules, plugs, cables, and how everything flows, ten times a second. Knows nothing about the screen |
| `site/js/m/*.js` | The modules themselves. `content.js`: everything you can buy or find out. `awards.js`: awards and next steps. `rules.js`: what it all does |
| `site/js/ui/*.js` | The screen. Modules close by are real elements, far away they're painted on a canvas. Cables are always painted |
| `site/js/ui/ways.js` | Which way a cable goes. It lists the sensible ways, joins cables into streams, and takes the cheapest one. `stream.js`: what's in a stream |
| `site/js/ui/art.js`, `site/art.css` | The art styles. `make_font.py` draws the 8-bit letters |
| `site/js/ui/theme.js` | Your colours: every shade follows from one background and one accent |
| `site/js/ui/link.js` | Is the server there, and does it keep your game? |
| `site/js/weigh.js` | Tries every upgrade on a copy of the game, in a worker of its own |
| `server.py`, `people.py` | The files and the saved games. Invite codes, the database and the admin |

**How cables find their way.** Every way has a price: length, bends, crossings, and how far it runs from its own stream. Going under a module costs more than anything else. A cable takes the cheapest way, and then every stream that's still spread out tries a few ways as a whole. Up to v0.4.1.1 a small network picked the way, but it chose for one cable at a time, and that's exactly what kept them apart.

**Your own homelab in the game.** Three modules run on real numbers, if you give it some. Write `home/home.json` every minute or so: `{"at": 1798570000, "pps": 240, "day": "2026-12-29", "turned": 31, "got": 1204, "new": 3}`: the time, packets a second, visitors turned away today, and files that arrived (altogether, and in the last day). Without it those modules never show up. Guests never see them.

## Tests

- `python test/server_test.py` and `python test/people_test.py`: the server, and every door as a stranger, a guest and the admin
- `python test/page/all.py`: the page in a hidden Chrome. Beginners that only press what has a ring, every trick on the desk, fingers, all the panels, both endings, two devices, the guide, and the whole way in with an invite. Needs Chrome, `pip install websocket-client`, and a few minutes
- `python test/page/firefox_speed.py 9601`: how smoothly the biggest desk moves in Firefox
- `python test/pace.py now`: a robot plays the whole game by itself, for the prices

## Where it comes from

Patchbay started because we enjoyed [Upload Labs](https://store.steampowered.com/app/3606890/Upload_Labs/) by EnigmaDev Studios so much that we wanted one of our own at home. The idea is theirs: a desk full of nodes, files that come in, get better and go out again, and a long climb from there. Patchbay follows it closely in places.

What's in this repository was made for Patchbay: the code, the texts, the numbers, the drawings and the sounds. There are no files from Upload Labs in it. "Upload Labs" is their name, and it's only used here to say where the idea comes from.

It's a hobby: free, no adverts, no donations. **Are you from EnigmaDev Studios, and is there something here you'd rather not see?** Open an issue and it gets sorted out.

Icons: Material Design Icons by Pictogrammers (Apache 2.0). Letters: Figtree and Bricolage Grotesque (OFL), and Patchbay Pixel, our own. The licences are in `site/f/`.

Made at home, together with Claude. Found something broken, or got an idea? Open an issue.
