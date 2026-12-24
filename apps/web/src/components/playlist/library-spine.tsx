import type { ReactNode } from "react";
import type { PlaylistSummary } from "@melofuse/contracts";
import { Handwritten } from "@/components/brand/handwritten";
import { SavedPlaylistCover } from "@/components/playlist/saved-playlist-cover";

export function SpineIdentity({
  playlist,
  heading: Heading = "h2",
  children,
}: Readonly<{
  playlist: PlaylistSummary;
  heading?: "h2" | "h3";
  children: ReactNode;
}>) {
  return (
    <>
      <SavedPlaylistCover
        id={playlist.id}
        hasCover={playlist.hasCover}
        className="size-12"
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        <Heading className="spine-title text-ink" title={playlist.name}>
          <Handwritten>{playlist.name}</Handwritten>
        </Heading>
        {children}
      </div>
    </>
  );
}
