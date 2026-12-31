# Melofuse product media

Screenshots used in the root `README.md` and `README.es.md`. Keep this set small, current, and
free of private account data. The social preview card lives in
[`docs/brand/`](../brand/) and is described at the end of this file.

Each screen has one file per README language, `<name>.en.webp` and
`<name>.es.webp`, unless noted.

```text
docs/media/
├── landing.*.webp                 # signed-out landing
├── create-hub.*.webp              # Create home with Recently saved
├── mix-genres.*.webp              # Genre Mix form: genres, mood picker and mixing desk
├── mix-artists.*.webp             # Artist Mix form: mixing desk and suggestions
├── discover-artists.*.webp        # Discover form from artists, advanced options open
├── generation-progress.*.webp     # generation in progress
├── playlist-playback.*.webp       # Fuselist with the Spotify player and Save to Spotify
├── create-with-ai-review.*.webp   # Create with AI: interpreted request to confirm
├── library.*.webp                 # Library
├── stats.*.webp                   # Stats
├── mix-genres.mobile.en.webp      # Genre Mix, phone (English only)
├── create-hub.mobile.es.webp      # Create home, phone (Spanish only)
└── playlist-playback.mobile.*.webp # Fuselist, phone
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

- Desktop images are 1896×1090 crops of the browser window, without browser
  chrome. Phone images come from a Galaxy S24 Plus emulation (384×854 CSS
  pixels), without the emulator frame.
- Capture each language with the app and the browser set to it: the Spotify
  player follows the browser language, not the app's `?lang=`.
- Keep the display's real device pixel ratio. Forcing DPR 1 on a high-density
  screen makes the Spotify iframe render clipped.
- Screenshots are plain captures with no decorative frame. Images that share a
  README row share a shape.
- Aim for about 100 KB per file. Catalog artwork makes some desktop captures
  heavier; the current ones were delivered already optimized and are kept
  without re-encoding.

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
