import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ChevronDown,
  CircleHelp,
  CircleMinus,
  Copy,
  Minus,
  SearchX,
  Trash2,
} from "lucide-react";
import type { PlaylistSummary } from "@melofuse/contracts";
import { SpotifyIcon } from "@/components/brand/spotify-mark";
import type { PendingLibraryConfirm } from "@/components/playlist/library-types";
import {
  canOpenPublication,
  canRemoveFromSpotify,
  libraryGenerationKindKey,
  libraryWay,
  publicationAvailabilityNote,
} from "@/components/playlist/library-list-helpers";
import { LibraryRecipePanel } from "@/components/playlist/library-recipe-panel";
import { SpineIdentity } from "@/components/playlist/library-spine";
import { SavedPlaylistCover } from "@/components/playlist/saved-playlist-cover";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useLocaleStore } from "@/i18n/use-locale";
import { useT } from "@/i18n/use-t";
import { reusePath } from "@/lib/recipe-reuse";
import { formatSongCount } from "@/lib/song-count";
import {
  cn,
  copyToClipboard,
  focusRing,
  formatListeningTime,
  formatShortDate,
  toSpotifyUrl,
} from "@/lib/utils";

const REUSE_ON_SPINE_QUERY = "(min-width: 40rem)";

const availabilityIcon = {
  absent: CircleMinus,
  not_found: SearchX,
  unknown: CircleHelp,
} as const;

function LibraryItemMeta({
  playlist,
}: Readonly<{ playlist: PlaylistSummary }>) {
  const t = useT();
  const locale = useLocaleStore((state) => state.locale);
  const availability = publicationAvailabilityNote(playlist.publication.state);
  const checked =
    availability &&
    availability.state !== "unknown" &&
    playlist.publication.checkedAt
      ? formatShortDate(playlist.publication.checkedAt, locale)
      : null;
  const facts = [
    formatShortDate(playlist.createdAt, locale),
    formatSongCount(playlist.trackCount, t),
    playlist.totalDurationMs > 0
      ? formatListeningTime(playlist.totalDurationMs)
      : null,
  ]
    .filter((fact) => fact !== null)
    .map((fact) => fact.replaceAll(" ", "\u00a0"));
  const details = [t(libraryGenerationKindKey(playlist.kind)), ...facts].join(
    "\u00a0· ",
  );
  const AvailabilityIcon = availability
    ? availabilityIcon[availability.state]
    : null;

  return (
    <>
      <p className="type-caption tabular-nums text-ink-secondary">{details}</p>
      {availability && AvailabilityIcon ? (
        <div className="flex flex-wrap items-center gap-x-2 type-caption">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 font-medium",
              availability.tone === "warning"
                ? "text-warning"
                : "text-ink-secondary",
            )}
          >
            <AvailabilityIcon aria-hidden className="size-4 shrink-0" />
            {t(availability.key)}
          </span>
          {checked ? (
            <span className="text-ink-muted">
              {t("library.checkedOn", { date: checked })}
            </span>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function LibraryItemTools({
  playlist,
  onAskConfirm,
}: Readonly<{
  playlist: PlaylistSummary;
  onAskConfirm: (confirm: PendingLibraryConfirm) => void;
}>) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const spotifyUrl = canOpenPublication(playlist)
    ? playlist.publication.spotifyUrl
    : null;

  async function copyLink() {
    if (spotifyUrl && (await copyToClipboard(spotifyUrl))) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1_600);
    }
  }

  return (
    <div className="tape-case-tools">
      {spotifyUrl ? (
        <Button size="sm" variant="ghost" onClick={() => void copyLink()}>
          {copied ? (
            <Check aria-hidden className="size-4" />
          ) : (
            <Copy aria-hidden className="size-4" />
          )}
          {copied ? t("library.copied") : t("library.copy")}
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="ghost"
        onClick={() => onAskConfirm({ kind: "delete", playlist })}
      >
        <Minus aria-hidden className="size-4" />
        {t("library.removeFromLibrary")}
      </Button>
      {canRemoveFromSpotify(playlist) ? (
        <Button
          size="sm"
          variant="ghost"
          className="text-danger"
          onClick={() => onAskConfirm({ kind: "spotify", playlist })}
        >
          <Trash2 aria-hidden className="size-4" />
          {t("library.purgeSpotify")}
        </Button>
      ) : null}
    </div>
  );
}

function ReuseLink({
  playlist,
  variant,
  className,
}: Readonly<{
  playlist: PlaylistSummary;
  variant: "default" | "secondary";
  className?: string;
}>) {
  const t = useT();

  return (
    <Link
      to={reusePath(playlist.kind, playlist.id)}
      aria-label={t("library.reuseRecipeNamed", { name: playlist.name })}
      className={buttonVariants({ size: "sm", variant, className })}
    >
      {t("library.reuseRecipe")}
    </Link>
  );
}

export function LibraryItem({
  playlist,
  selecting,
  selected,
  openOnArrival = false,
  onToggleSelect,
  onAskConfirm,
}: Readonly<{
  playlist: PlaylistSummary;
  selecting: boolean;
  selected: boolean;
  openOnArrival?: boolean;
  onToggleSelect: (id: string) => void;
  onAskConfirm: (confirm: PendingLibraryConfirm) => void;
}>) {
  const t = useT();
  const itemRef = useRef<HTMLLIElement>(null);
  const [isOpen, setOpen] = useState(openOnArrival);
  const reuseOnSpine = useMediaQuery(REUSE_ON_SPINE_QUERY);
  const caseId = useId();
  const toggleId = useId();
  const expanded = isOpen && !selecting;
  const spotifyHref = canOpenPublication(playlist)
    ? toSpotifyUrl(playlist.publication.spotifyUrl)
    : null;

  useEffect(() => {
    if (selecting) {
      setOpen(false);
    }
  }, [selecting]);

  useEffect(() => {
    if (openOnArrival) {
      itemRef.current?.scrollIntoView?.({ block: "nearest" });
    }
  }, [openOnArrival]);

  const identity = (
    <SpineIdentity playlist={playlist}>
      <LibraryItemMeta playlist={playlist} />
    </SpineIdentity>
  );

  if (selecting) {
    return (
      <li data-way={libraryWay(playlist.kind)}>
        <button
          type="button"
          onClick={() => onToggleSelect(playlist.id)}
          className={cn("tape-spine", focusRing)}
          data-pulled={selected || undefined}
          aria-pressed={selected}
          aria-label={t("library.selectItem", { name: playlist.name })}
        >
          <Checkbox
            checked={selected}
            readOnly
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none"
          />
          {identity}
        </button>
      </li>
    );
  }

  return (
    <li ref={itemRef} data-way={libraryWay(playlist.kind)}>
      <div
        className="tape-spine h-auto"
        data-open={expanded || undefined}
        data-pulled={expanded || undefined}
      >
        {identity}
        {reuseOnSpine ? (
          <ReuseLink
            playlist={playlist}
            variant="secondary"
            className="relative z-1"
          />
        ) : null}
        <button
          type="button"
          id={toggleId}
          className="spine-toggle"
          aria-expanded={expanded}
          aria-controls={expanded ? caseId : undefined}
          aria-label={t(
            expanded ? "library.hideRecipeNamed" : "library.viewRecipeNamed",
            { name: playlist.name },
          )}
          onClick={() => setOpen((open) => !open)}
        >
          <ChevronDown
            aria-hidden
            className={cn("size-5", expanded && "rotate-180")}
          />
        </button>
      </div>
      {expanded ? (
        <div
          id={caseId}
          role="region"
          aria-labelledby={toggleId}
          className="tape-case"
        >
          <div className="tape-case-front">
            <SavedPlaylistCover
              id={playlist.id}
              hasCover={playlist.hasCover}
              className="size-auto aspect-square w-full"
            />
            <div className="tape-case-keys empty:hidden">
              {reuseOnSpine ? null : (
                <ReuseLink playlist={playlist} variant="default" />
              )}
              {spotifyHref ? (
                <a
                  href={spotifyHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ size: "sm", variant: "secondary" })}
                >
                  <SpotifyIcon />
                  {t("library.openSpotify")}
                </a>
              ) : null}
            </div>
          </div>
          <LibraryRecipePanel playlistId={playlist.id} />
          <LibraryItemTools playlist={playlist} onAskConfirm={onAskConfirm} />
        </div>
      ) : null}
    </li>
  );
}
