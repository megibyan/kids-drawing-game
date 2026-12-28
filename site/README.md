# Website: wakeydoodle.com

Static pages in English and German: home, privacy, help, legal notice. No cookies, no analytics, no embeds, nothing loaded from another host, no dependencies.
One small script, `site.js`, turns the home page's exhibit towards a mouse pointer; every page works without it.

## Build

```
node site/build.mjs             # preview, into site/out (not in git)
node site/build.mjs --release   # for publishing
python3 -I -m http.server 8000 --directory site/out   # look at it
```

The pages use addresses from the root (`/privacy/`), so look at them through a server, not as files.

## Pictures, tools and checks

| File | What it is | Needs |
|---|---|---|
| `img/` | tracked web-sized pictures, made from `docs/store/` and `docs/images/icon.png` | |
| `tools/make-images.sh` | makes `img/` again; run when a render changes | `cwebp`, Xcode |
| `tools/cutout.swift` | used by it: the dinosaur as a cut-out, and the render with the dinosaur filled in by meadow | Xcode |
| `qr.mjs` | the QR encoder of the build (byte mode, level M, versions 1 to 10) | |
| `tools/check-qr.sh` | run after a build: decodes every QR code on the home pages and compares it with its link | Chrome, Xcode |

The build itself needs only Node.

`FILMS_UP` near the top of `build.mjs` is `false` until the first film is public on YouTube and Instagram. While it is `false`, the buttons and tiles name the channel and the profile and promise no films; set it to `true` with the first upload, build and publish again.

Looked at on the Mac in Chrome only (1440, 3840, 768 and 390 wide). Safari, an iPhone and an iPad have not been tried.

## The owner's values

```
cp site/impressum.example.json site/impressum.local.json
```

Fill in your own values. The file is ignored by git and must stay so: it holds personal details. The built pages in `site/out` contain these values too.

| Key | Meaning | § 5 (1) DDG |
|---|---|---|
| `name`, `street`, `city`, `country` | name and address of establishment (required) | no. 1 |
| `legalForm`, `representative`, `capital` | companies only | no. 1 |
| `email` (required), `phone` (optional) | fast electronic contact and direct communication | no. 2 |
| `supervisoryAuthority` | only if the activity needs an official permit | no. 3 |
| `register`, `registerNumber` | only if entered in a register | no. 4 |
| `vatId`, `businessId` | only if you hold one | no. 6 |
| `liquidationNote` | AG, KGaA or GmbH being wound up | no. 7 |
| `host` | hosting provider, named in the privacy pages (required) | |
| `appStoreUrl` | the public store page; may stay empty | |

No. 5 (regulated professions) and no. 8 (audiovisual media services) have no field. Source, read on 2026-12-28: <https://www.gesetze-im-internet.de/ddg/__5.html>. **No lawyer has looked at any of this.** Whether an e-mail address alone meets no. 2 is not checked.

## What `--release` checks

It stops with exit code 1, writes nothing and removes `site/out` if: the local file is missing or not valid JSON; a required value is empty; a value is the example value or looks like a placeholder; a company lacks `representative`; only one of `register` and `registerNumber` is set; `appStoreUrl` is not an `https://apps.apple.com/` address. It does not check that the values are true.

Without `--release` the same points are warnings and the legal pages show a notice.

## Still a placeholder

- **App Store link** (`appStoreUrl`): while empty, a preview shows a marked placeholder; a release build says only that the game is not on the App Store yet, and the main button leads to YouTube. With a value, the main button is the App Store and its QR code appears beside it on wide screens.
- **Host name** (`host`, shown as `__HOST__`): hosting is not chosen.

## E-mail addresses on Cloudflare

Every page body stands between `<!--email_off-->` and `<!--/email_off-->`. Without them Cloudflare replaces each address with a script, which the pages' `Content-Security-Policy` blocks, so visitors read "[email protected]". After an upload, look at the legal notice and the help page.

## Where the texts come from

Privacy and help pages are made from `PRIVACY.md` and `SUPPORT.md` at build time. Their text is taken as it is, one `## ` section per language; the build stops if a section is missing or holds a relative link. The section "This website" on the privacy pages and the home page text are in `build.mjs`. The YouTube and Instagram addresses are in `build.mjs`.

Deployment, the hosting account and the domain settings are the owner's decisions. Nothing here deploys.
