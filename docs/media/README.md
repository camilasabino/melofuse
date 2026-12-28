# Melofuse product media

Screenshots used in the root `README.md`. Keep this set small, current, and
free of private account data. The social preview card lives in
[`docs/brand/`](../brand/) and is described at the end of this file.

```text
docs/media/
├── landing.webp                # landing, desktop viewport, 1280×800
├── mobile-landing.webp         # landing, mobile viewport, 390×844
├── mobile-mix.webp             # Genre Mix, mobile viewport, 390×844
├── mobile-fuselist.webp        # Fuselist, mobile viewport, 390×844
├── create-home.webp            # Create home with Recently saved (Spotify Mode)
├── creating.webp               # generation in progress
├── create-with-ai-review.webp  # Create with AI: interpreted request to confirm
├── create-with-ai-result.webp  # Create with AI: Fuselist (Spotify Mode)
├── mix-console.webp            # Genre Mix form: channels and fader, 1280×1100
├── mix-artists.webp            # Mix Fuselist — artists
├── discover-artist.webp        # Discover Fuselist — artist seeds
├── discover-track.webp         # Discover Fuselist — song seed
├── library.webp                # Library
└── stats.webp                  # Stats
```

Product Tour images in this folder are the README assets, and they are real
captures of the hosted app: no mockups, generated images or synthetic data. The
two landing images are taken signed out. The rest show Spotify Mode (create a
Fuselist → listen and edit → Save to Spotify), with real catalog examples from an allowlisted
account, provided or authorized by the owner. Public Guest access and Soundiiz transfer are
implemented but disabled in production, so there is no Guest or transfer
screenshot; `guest-transfer.webp` was removed. Add one back only when that
capability is enabled again, or label it clearly as temporarily restricted.

## Conventions

Real captures may be taken and reviewed by an agent as described in
[`docs/engineering/ai-development.md`](../engineering/ai-development.md).

- Capture at 1280×800 (desktop) or 390×844 (mobile), in English, with browser
  chrome/devtools hidden. Mix and Discover Fuselists use 1280×1100, from the
  top of the page, so the track list and explicit-content badges are visible.
- In the real Product Tour, `mix-console.webp` also uses 1280×1100, and
  `create-with-ai-result.webp` uses 1280×800 so it matches the review capture
  beside it in the root README. Images that share a README row share a height.
- The Spotify player follows the browser language, not the app's `?lang=`.
  Capture with `Accept-Language: en-US`.
- Keep the display's real device pixel ratio and downscale afterwards. Forcing
  DPR 1 on a high-density screen makes the Spotify iframe render clipped.
- Product Tour screenshots are plain, uncropped viewport or top-of-page
  captures, with no decorative frame.
- Keep every screenshot under ~100 KB when practical; the whole set should stay
  well under 1 MB. Real catalog artwork may need a lower `cwebp` quality.

Replacing a file does not remove earlier versions from Git history: previous
images remain retrievable from past commits, and rewriting history is an owner
decision.

## Converting to WebP

`sips -s format webp` does **not** work on this machine (fails with
`Error 13: an unknown error occurred`). Use `cwebp` instead (Homebrew:
`brew install webp`):

```bash
cwebp -q 80 screenshot.png -o docs/media/screenshot.webp
```

## Social preview

`docs/brand/social-preview.svg` is the vector source and
`docs/brand/social-preview.png` (1280×640, the size GitHub recommends; PNG,
under 1 MB) is the exported card. It uses the stacked Melofuse logo in color and
the approved tagline over the night blue background, lit by one blue and one
pink beam, with no UI screenshot and no third-party logos. All text is outlined,
so the SVG renders the same without fonts. `apps/web/public/social-preview.png`
is an identical copy, the one link previews load.

Both files come from the approved Melofuse identity kit, which also owns the
export; do not redraw or re-export them by hand. The symbol, lockup and app icon
SVGs next to them are copies from the same kit.

GitHub does not read the
file from the repository: upload it under Settings → General → Social preview.
