import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  BulkLibraryAction,
  PlaylistLibraryPage,
} from "@melofuse/contracts";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/api-error";
import type { PendingLibraryConfirm } from "@/components/playlist/library-types";
import {
  buildAvailabilitySummary,
  buildBulkPartialMessage,
  buildConfirmCopy,
  pendingReferencesRemovedPlaylist,
  toggleIdInSet,
  visibleSelectionState,
} from "@/components/playlist/library-list-helpers";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useT } from "@/i18n/use-t";

const PAGE_SIZE = 10;
const LIBRARY_QUERY_KEY = ["playlists", "library"] as const;

function pageFrom(params: URLSearchParams): number {
  const page = Number(params.get("page"));
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function useLibraryList() {
  const t = useT();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const urlSearch = params.get("q") ?? "";
  const [search, setSearch] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  // A new search starts on the first page, before the URL has caught up.
  const page = debouncedSearch === urlSearch ? pageFrom(params) : 1;
  const [pending, setPending] = useState<PendingLibraryConfirm | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [refreshSummary, setRefreshSummary] = useState<string | null>(null);

  const libraryQueryKey = [...LIBRARY_QUERY_KEY, debouncedSearch, page] as const;

  const libraryQuery = useQuery({
    queryKey: libraryQueryKey,
    queryFn: () =>
      api.listPlaylists({
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
        q: debouncedSearch || undefined,
      }),
    placeholderData: keepPreviousData,
  });

  const playlists = useMemo(
    () => libraryQuery.data?.playlists ?? [],
    [libraryQuery.data],
  );
  const total = libraryQuery.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // What is on screen still answers the previous page or search.
  const isStale = libraryQuery.isPlaceholderData;
  const isPastTheEnd = libraryQuery.isSuccess && !isStale && page > pageCount;
  const isLibraryEmpty =
    !debouncedSearch && !isStale && !isPastTheEnd && total === 0;
  const firstShown = (libraryQuery.data?.offset ?? 0) + 1;
  const { selectedPlaylists, selectedRemovable, allVisibleSelected } =
    visibleSelectionState(playlists, selectedIds);

  const goToPage = useCallback(
    (target: number) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (target > 1) {
            next.set("page", String(target));
          } else {
            next.delete("page");
          }
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  useEffect(() => {
    if (debouncedSearch === urlSearch) {
      return;
    }
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (debouncedSearch) {
          next.set("q", debouncedSearch);
        } else {
          next.delete("q");
        }
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }, [debouncedSearch, urlSearch, setParams]);

  useEffect(() => {
    if (isPastTheEnd) {
      goToPage(pageCount);
    }
  }, [isPastTheEnd, pageCount, goToPage]);

  useEffect(() => setSelectedIds(new Set()), [debouncedSearch, page]);

  /* Cached pages would show rows that have since moved to another page. */
  function forgetOtherPages() {
    queryClient.removeQueries({
      queryKey: LIBRARY_QUERY_KEY,
      type: "inactive",
    });
  }

  const remove = useMutation({
    mutationFn: async ({ id, spotify }: { id: string; spotify: boolean }) => {
      if (spotify) {
        return api.removePublication(id);
      }
      return api.deletePlaylist(id);
    },
    onSuccess: () => {
      setPending(null);
      forgetOtherPages();
      void queryClient.invalidateQueries({ queryKey: ["playlists"] });
    },
    onError: (_error, variables) =>
      setPending({
        kind: "alert",
        title: t("library.actionFailedTitle"),
        description: t(
          variables.spotify
            ? "library.purgeSpotifyError"
            : "library.removeError",
        ),
      }),
  });

  const bulk = useMutation({
    mutationFn: ({
      action,
      playlistIds,
    }: {
      action: BulkLibraryAction;
      playlistIds: string[];
    }) => api.bulkPlaylists(action, playlistIds),
    onSuccess: (result) => {
      setPending(null);
      setSelectedIds(new Set());
      setSelecting(false);
      forgetOtherPages();
      void queryClient.invalidateQueries({ queryKey: ["playlists"] });
      if (result.failed > 0) {
        setPending({
          kind: "alert",
          title: t(
            result.affected === 0
              ? "library.actionNoneTitle"
              : "library.actionPartialTitle",
          ),
          description: buildBulkPartialMessage(result, t),
        });
      }
    },
    onError: () =>
      setPending({
        kind: "alert",
        title: t("library.actionFailedTitle"),
        description: t("library.bulkError"),
      }),
  });

  const busy = remove.isPending || bulk.isPending;
  const confirmCopy = useMemo(() => buildConfirmCopy(pending, t), [pending, t]);

  async function refreshLibrary() {
    if (refreshing) {
      return;
    }
    setRefreshing(true);
    setRefreshError(null);
    setRefreshSummary(null);
    try {
      const result = await api.checkAvailability();
      forgetOtherPages();
      await queryClient.invalidateQueries({
        queryKey: libraryQueryKey,
        exact: true,
      });
      const visibleIds = new Set(
        queryClient
          .getQueryData<PlaylistLibraryPage>(libraryQueryKey)
          ?.playlists.map((playlist) => playlist.id) ?? [],
      );
      setSelectedIds(
        (current) => new Set([...current].filter((id) => visibleIds.has(id))),
      );
      setPending((current) =>
        pendingReferencesRemovedPlaylist(current, visibleIds) ? null : current,
      );
      void queryClient.invalidateQueries({ queryKey: ["playlists", "detail"] });
      setRefreshSummary(buildAvailabilitySummary(result, t));
    } catch (error) {
      await libraryQuery.refetch();
      setRefreshError(getApiErrorMessage(error, t, "library.refreshError"));
    } finally {
      setRefreshing(false);
    }
  }

  function toggleSelection(id: string) {
    setSelectedIds((current) => toggleIdInSet(current, id));
  }

  function toggleSelecting() {
    setSelecting((value) => !value);
    setSelectedIds(new Set());
  }

  function setAllVisibleSelected(selectAll: boolean) {
    setSelectedIds(
      selectAll ? new Set(playlists.map((playlist) => playlist.id)) : new Set(),
    );
  }

  function confirmPending() {
    if (!pending) {
      return;
    }
    if (pending.kind === "alert") {
      setPending(null);
      return;
    }
    if (pending.kind === "bulk") {
      bulk.mutate({
        action: pending.action,
        playlistIds: pending.playlistIds,
      });
      return;
    }
    remove.mutate({
      id: pending.playlist.id,
      spotify: pending.kind === "spotify",
    });
  }

  return {
    t,
    search,
    setSearch,
    debouncedSearch,
    pending,
    setPending,
    selecting,
    selectedIds,
    refreshing,
    refreshError,
    refreshSummary,
    libraryQuery,
    playlists,
    total,
    page,
    pageCount,
    goToPage,
    firstShown,
    isStale: isStale || isPastTheEnd,
    isLibraryEmpty,
    selectedPlaylists,
    selectedRemovable,
    allVisibleSelected,
    busy,
    confirmCopy,
    refreshLibrary,
    toggleSelection,
    toggleSelecting,
    setAllVisibleSelected,
    confirmPending,
  };
}
