import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLibraryList } from "./use-library-list";
import { api } from "@/lib/api";
import {
  activePlaylist,
  cleanAvailabilityResult,
  emptyLibraryPage,
} from "@/test/playlist-fixtures";

vi.mock("@/lib/api");

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient();
  return (
    <QueryClientProvider client={client}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("useLibraryList refreshLibrary", () => {
  beforeEach(() => {
    vi.mocked(api.listPlaylists).mockResolvedValue({
      ...emptyLibraryPage,
      playlists: [activePlaylist],
      total: 1,
    });
    vi.mocked(api.checkAvailability).mockResolvedValue(cleanAvailabilityResult);
  });

  it("issues exactly one sync request per Sync interaction, independent of loaded pages", async () => {
    const { result } = renderHook(() => useLibraryList(), { wrapper });
    await waitFor(() =>
      expect(result.current.libraryQuery.isSuccess).toBe(true),
    );

    await act(async () => {
      await result.current.refreshLibrary();
    });

    expect(api.checkAvailability).toHaveBeenCalledTimes(1);
    expect(api.checkAvailability).toHaveBeenCalledWith();
  });

  it("reports the plain success message on a finished check", async () => {
    const { result } = renderHook(() => useLibraryList(), { wrapper });
    await waitFor(() =>
      expect(result.current.libraryQuery.isSuccess).toBe(true),
    );

    await act(async () => {
      await result.current.refreshLibrary();
    });

    expect(result.current.refreshSummary).toBe(
      "Checked. 1 still in your Spotify library.",
    );
    expect(result.current.refreshError).toBeNull();
  });

  it("reports absent and not-found counts from the availability result", async () => {
    vi.mocked(api.checkAvailability).mockResolvedValueOnce({
      completed: true,
      checkedCount: 4,
      availableCount: 2,
      absentCount: 1,
      notFoundCount: 1,
      unchangedCount: 0,
      error: null,
    });
    const { result } = renderHook(() => useLibraryList(), { wrapper });
    await waitFor(() =>
      expect(result.current.libraryQuery.isSuccess).toBe(true),
    );

    await act(async () => {
      await result.current.refreshLibrary();
    });

    expect(result.current.refreshSummary).toBe(
      "Checked. 2 still in your Spotify library, 1 not in your Spotify library, 1 not reachable on Spotify.",
    );
  });

  it("refetches Library data after a successful sync", async () => {
    const { result } = renderHook(() => useLibraryList(), { wrapper });
    await waitFor(() =>
      expect(result.current.libraryQuery.isSuccess).toBe(true),
    );
    vi.mocked(api.listPlaylists).mockClear();

    await act(async () => {
      await result.current.refreshLibrary();
    });

    expect(api.listPlaylists).toHaveBeenCalled();
  });

  it("does not claim a finished check when the request fails", async () => {
    const { result } = renderHook(() => useLibraryList(), { wrapper });
    await waitFor(() =>
      expect(result.current.libraryQuery.isSuccess).toBe(true),
    );

    vi.mocked(api.checkAvailability).mockRejectedValueOnce(
      new Error("network down"),
    );

    await act(async () => {
      await result.current.refreshLibrary();
    });

    expect(result.current.refreshSummary).toBeNull();
    expect(result.current.refreshError).not.toBeNull();
  });

  it("drops the current selection to only ids still visible after sync removes rows", async () => {
    const other = { ...activePlaylist, id: "playlist-2" };
    vi.mocked(api.listPlaylists).mockResolvedValue({
      ...emptyLibraryPage,
      playlists: [activePlaylist, other],
      total: 2,
    });
    const { result } = renderHook(() => useLibraryList(), { wrapper });
    await waitFor(() =>
      expect(result.current.libraryQuery.isSuccess).toBe(true),
    );

    act(() => result.current.toggleSelection(activePlaylist.id));
    act(() => result.current.toggleSelection(other.id));
    expect(result.current.selectedIds.size).toBe(2);

    vi.mocked(api.listPlaylists).mockResolvedValueOnce({
      ...emptyLibraryPage,
      playlists: [activePlaylist],
      total: 1,
    });
    await act(async () => {
      await result.current.refreshLibrary();
    });

    expect(result.current.selectedIds.has(activePlaylist.id)).toBe(true);
    expect(result.current.selectedIds.has(other.id)).toBe(false);
  });
});

describe("useLibraryList removal", () => {
  beforeEach(() => {
    vi.mocked(api.listPlaylists).mockReset();
    vi.mocked(api.deletePlaylist).mockReset();
    vi.mocked(api.removePublication).mockReset();
    vi.mocked(api.listPlaylists).mockResolvedValue({
      ...emptyLibraryPage,
      playlists: [activePlaylist],
      total: 1,
    });
    vi.mocked(api.deletePlaylist).mockResolvedValue({ ok: true });
    vi.mocked(api.removePublication).mockResolvedValue({
      state: "absent",
      spotifyUrl: activePlaylist.publication.spotifyUrl,
      checkedAt: activePlaylist.publication.checkedAt,
    });
  });

  async function confirmRemoval(kind: "delete" | "spotify") {
    const { result } = renderHook(() => useLibraryList(), { wrapper });
    await waitFor(() =>
      expect(result.current.libraryQuery.isSuccess).toBe(true),
    );
    act(() => {
      result.current.setPending({ kind, playlist: activePlaylist });
    });
    act(() => {
      result.current.confirmPending();
    });
    await waitFor(() => expect(result.current.pending).toBeNull());
    return result;
  }

  it("deletes the local creation and does not call Spotify removal", async () => {
    await confirmRemoval("delete");

    expect(api.deletePlaylist).toHaveBeenCalledWith(activePlaylist.id);
    expect(api.removePublication).not.toHaveBeenCalled();
  });

  it("records the Spotify publication result and leaves the local creation in place", async () => {
    await confirmRemoval("spotify");

    expect(api.removePublication).toHaveBeenCalledWith(activePlaylist.id);
    expect(api.deletePlaylist).not.toHaveBeenCalled();
    expect(api.listPlaylists).toHaveBeenCalledTimes(2);
  });
});
