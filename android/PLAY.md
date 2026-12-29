# Ready for Google Play

Nobody has put Patchbay there. This is what the version for it does about the rules, as they were on 29 December 2026, and what somebody would still have to do.

`bash android/build.sh play` makes `patchbay-<version>-play.aab`. GitHub makes it too, with every run of the Android workflow, and tries it on a pretend phone.

| Google wants | Here |
|---|---|
| New apps as an app bundle | `.aab`, checked with Google's own bundletool |
| Made for Android 16 (API 36), since 31 August 2026 | `targetSdk` 36, runs on Android 8 and newer |
| 64 bit, and 16 kB memory pages | There's no machine code in it, so it fits everywhere |
| An app may not update itself, or install other apps | All of that is left out: `src-play/` instead of `src-github/` |
| No more permissions than needed | None at all, not even internet |
| No code from elsewhere | Everything is inside, and the page can't load anything from outside |
| A privacy policy, in the shop and in the app | [PRIVACY.md](../PRIVACY.md), and a link to it in Settings |
| Not debuggable, no open doors | A release build, and only the start screen can be opened from outside |
| Back works the way Android 16 wants | It closes what's open, and then leaves the app |

## The forms

- **Data safety:** collects no data, shares no data. Deleting: people take the app off or start over, there are no accounts.
- **Adverts:** none. **Purchases:** none. **Account needed to look around:** no.
- **Content rating:** no violence, sex, bad language, drugs or gambling with real money, and people can't talk to each other. The coins in the game are made up, and can't be bought or cashed in. The Range is a number game about testing defences.
- **Who it's for:** 13 and older. Choosing younger brings Google's Families rules along.
- **Category:** game, simulation.

## Still open

- **A fan-made game may be refused.** Google has rules against copying other apps and using other people's names. The app doesn't use Upload Labs' name, logo or pictures as its own, but it says itself that it's based on that game, and no build setting changes that. Asking EnigmaDev Studios first would be the right thing to do. Keep their name out of the title and the pictures in the shop.
- A developer account, with a one-off fee and a check of who you are. New personal accounts also have to test with a group of people first.
- The texts and pictures for the shop: a short and a long description, an icon of 512 × 512 (`site/icon-512.png`), a banner of 1024 × 500, and at least two pictures of the game.
- Google signs apps with a key it keeps for you. Unless you give it the one GitHub uses, somebody with the app from GitHub has to take that off first before the one from the shop goes on. Save your game to a file before that.
- Google's rules change every year. Check them again before sending anything in.
