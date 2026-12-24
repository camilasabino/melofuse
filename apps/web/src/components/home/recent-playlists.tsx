import { useId } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import {
  libraryKindKey,
  libraryWay,
} from "@/components/playlist/library-list-helpers";
import { SpineIdentity } from "@/components/playlist/library-spine";
import type { OpenedFromHomeState } from "@/hooks/use-opened-from-home";
import { useRecentPlaylists } from "@/hooks/use-recent-playlists";
import { useT } from "@/i18n/use-t";
import { LIBRARY_PATH } from "@/lib/app-routes";
import { formatSongCount } from "@/lib/song-count";
import { cn, focusRing } from "@/lib/utils";

export function RecentPlaylists() {
  const t = useT();
  const headingId = useId();
  const { data } = useRecentPlaylists();

  if (!data || data.playlists.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="@container space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id={headingId} className="type-title text-ink">
          {t("home.recentTitle")}
        </h2>
        <Link
          to={LIBRARY_PATH}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control type-control font-medium text-link hover:underline",
            focusRing,
          )}
        >
          {t("home.recentViewAll")}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
      <ul className="shelf shelf-pair">
        {data.playlists.map((playlist) => (
          <li key={playlist.id} data-way={libraryWay(playlist.kind)}>
            <Link
              to={LIBRARY_PATH}
              state={{ openPlaylistId: playlist.id } satisfies OpenedFromHomeState}
              className={cn("tape-spine", focusRing)}
            >
              <SpineIdentity playlist={playlist} heading="h3">
                <p className="type-caption tabular-nums text-ink-secondary">
                  {t(libraryKindKey(playlist.kind))} ·{" "}
                  {formatSongCount(playlist.trackCount, t)}
                </p>
              </SpineIdentity>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
