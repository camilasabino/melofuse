import { useId, useRef } from "react";
import { ListChecks, Minus, RefreshCw, Trash2, X } from "lucide-react";
import type { PlaylistSummary } from "@melofuse/contracts";
import { Checkbox } from "@/components/ui/checkbox";
import { LibraryItem } from "@/components/playlist/library-item";
import {
  spotifySelectionNote,
  toBulkPending,
  type ConfirmCopy,
} from "@/components/playlist/library-list-helpers";
import type { PendingLibraryConfirm } from "@/components/playlist/library-types";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { panelVariants } from "@/components/ui/panel-styles";
import { SearchField } from "@/components/ui/search-field";
import { useLibraryList } from "@/hooks/use-library-list";
import { useOpenedFromHome } from "@/hooks/use-opened-from-home";
import { useT } from "@/i18n/use-t";
import { appHeaderHeight } from "@/lib/app-header";
import { MIX_PATH } from "@/lib/app-routes";
import { cn } from "@/lib/utils";

const LOADING_SPINES = 5;

function LibraryToolbar({
  search,
  onSearchChange,
  showSelectionToggle,
  selecting,
  onToggleSelecting,
  refreshing,
  busy,
  onRefresh,
}: Readonly<{
  search: string;
  onSearchChange: (value: string) => void;
  showSelectionToggle: boolean;
  selecting: boolean;
  onToggleSelecting: () => void;
  refreshing: boolean;
  busy: boolean;
  onRefresh: () => void;
}>) {
  const t = useT();
  const hintId = useId();
  return (
    <div className="flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-start sm:justify-between">
        <SearchField
          value={search}
          onChange={onSearchChange}
          placeholder={t("library.searchPlaceholder")}
          clearLabel={t("library.clearSearch")}
          className="min-w-0 sm:max-w-md sm:flex-1 lg:max-w-lg"
        />
      <div className="sm:shrink-0">
        <div className="flex flex-wrap gap-x-2 max-sm:-ml-3.5">
          {showSelectionToggle ? (
            <Button size="sm" variant="ghost" onClick={onToggleSelecting}>
              {selecting ? (
                <X aria-hidden className="size-3.5" />
              ) : (
                <ListChecks aria-hidden className="size-3.5" />
              )}
              {selecting
                ? t("library.doneSelecting")
                : t("library.editSelection")}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            loading={refreshing}
            disabled={busy || selecting}
            aria-describedby={hintId}
            onClick={onRefresh}
          >
            {!refreshing ? (
              <RefreshCw aria-hidden className="size-3.5" />
            ) : null}
            {t("library.refresh")}
          </Button>
        </div>
        <p
          id={hintId}
          className="type-caption text-pretty text-ink-secondary sm:w-0 sm:min-w-full sm:px-3.5 sm:text-right"
        >
          {t("library.refreshHint")}
        </p>
      </div>
    </div>
  );
}

function LibrarySelectionBar({
  selectedPlaylists,
  selectedRemovable,
  allVisibleSelected,
  onToggleAllVisible,
  onAskConfirm,
}: Readonly<{
  selectedPlaylists: PlaylistSummary[];
  selectedRemovable: PlaylistSummary[];
  allVisibleSelected: boolean;
  onToggleAllVisible: (selectAll: boolean) => void;
  onAskConfirm: (confirm: PendingLibraryConfirm) => void;
}>) {
  const t = useT();
  const hasSelection = selectedPlaylists.length > 0;
  const eligibility = spotifySelectionNote(
    selectedPlaylists.length,
    selectedRemovable.length,
    t,
  );

  return (
    <div
      className={panelVariants({
        material: "card",
        className: "flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between",
      })}
    >
      <div className="min-w-0 space-y-2">
        {hasSelection ? (
          <p className="type-label text-ink">
            {selectedPlaylists.length === 1
              ? t("library.selectedCountOne")
              : t("library.selectedCountMany", {
                  count: selectedPlaylists.length,
                })}
          </p>
        ) : (
          <p className="text-support text-ink-secondary">{t("library.selectHint")}</p>
        )}
        {eligibility ? (
          <p className="type-caption max-w-[48ch] text-pretty text-ink-secondary">
            {eligibility}
          </p>
        ) : null}
        <label className="inline-flex min-h-11 items-center gap-2 text-support text-ink-secondary">
          <Checkbox
            checked={allVisibleSelected}
            onChange={() => onToggleAllVisible(!allVisibleSelected)}
          />
          {allVisibleSelected
            ? t("library.deselectAll")
            : t("library.selectAllVisible")}
        </label>
      </div>
      {hasSelection ? (
        <div className="key-row flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="max-sm:-ml-3.5"
            onClick={() =>
              onAskConfirm(
                toBulkPending({
                  action: "remove_from_melofuse",
                  playlists: selectedPlaylists,
                }),
              )
            }
          >
            <Minus aria-hidden className="size-3.5" />
            {t("library.bulkRemoveSelected", {
              count: selectedPlaylists.length,
            })}
          </Button>
          {selectedRemovable.length ? (
            <Button
              size="sm"
              variant="danger"
              onClick={() =>
                onAskConfirm(
                  toBulkPending({
                    action: "remove_from_spotify",
                    playlists: selectedRemovable,
                  }),
                )
              }
            >
              <Trash2 aria-hidden className="size-3.5" />
              {t("library.bulkPurgeSelected", {
                count: selectedRemovable.length,
              })}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function LibraryConfirmDialog({
  pending,
  confirmCopy,
  busy,
  onCancel,
  onConfirm,
}: Readonly<{
  pending: PendingLibraryConfirm | null;
  confirmCopy: ConfirmCopy;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}>) {
  const t = useT();
  const isAlert = pending?.kind === "alert";
  return (
    <ConfirmDialog
      open
      title={confirmCopy.title}
      description={confirmCopy.description}
      confirmLabel={isAlert ? t("library.dismiss") : t("library.confirmAction")}
      cancelLabel={isAlert ? undefined : t("common.cancel")}
      workingLabel={t("library.working")}
      danger={confirmCopy.danger}
      busy={busy}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  );
}

function LibraryPlaylistList({
  playlists,
  total,
  firstShown,
  page,
  pageCount,
  stale,
  selecting,
  selectedIds,
  onToggleSelect,
  onAskConfirm,
  onPageChange,
}: Readonly<{
  playlists: PlaylistSummary[];
  total: number;
  firstShown: number;
  page: number;
  pageCount: number;
  stale: boolean;
  selecting: boolean;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onAskConfirm: (confirm: PendingLibraryConfirm) => void;
  onPageChange: (page: number) => void;
}>) {
  const t = useT();
  const arrivalId = useOpenedFromHome();
  const topRef = useRef<HTMLDivElement>(null);
  const lastShown = firstShown + playlists.length - 1;

  function changePage(target: number) {
    onPageChange(target);
    const top = topRef.current;
    if (top && top.getBoundingClientRect().top < appHeaderHeight()) {
      top.scrollIntoView({ block: "start" });
    }
  }

  return (
    <div ref={topRef} className="scroll-below-header-[1rem] space-y-2.5">
      <p aria-live="polite" className="type-caption tabular-nums text-ink-secondary">
        {rangeText(t, firstShown, lastShown, total)}
      </p>
      <ul
        className={cn("shelf", stale && "opacity-60")}
        aria-busy={stale}
        inert={stale}
      >
        {playlists.map((playlist) => (
          <LibraryItem
            key={playlist.id}
            playlist={playlist}
            selecting={selecting}
            selected={selectedIds.has(playlist.id)}
            openOnArrival={playlist.id === arrivalId}
            onToggleSelect={onToggleSelect}
            onAskConfirm={onAskConfirm}
          />
        ))}
      </ul>
      {pageCount > 1 ? (
        <Pagination
          page={page}
          pageCount={pageCount}
          onChange={changePage}
          labels={{
            navigation: t("library.pagination"),
            previous: t("library.previousPage"),
            next: t("library.nextPage"),
            page: (number) => t("library.pageNumber", { page: number }),
          }}
        />
      ) : null}
    </div>
  );
}

function rangeText(
  t: ReturnType<typeof useT>,
  from: number,
  to: number,
  total: number,
): string {
  if (total === 1) {
    return t("library.rangeOnly");
  }
  if (from === to) {
    return t("library.rangeLast", { from, total });
  }
  return t("library.range", { from, to, total });
}

function ShelfLoading({
  label,
  withToolbar = false,
}: Readonly<{ label: string; withToolbar?: boolean }>) {
  return (
    <div className="space-y-2.5">
      <output className="sr-only">{label}</output>
      {withToolbar ? <div aria-hidden className="toolbar-loading" /> : null}
      <div aria-hidden className="range-loading" />
      <ul aria-hidden className="shelf shelf-loading">
        {Array.from({ length: LOADING_SPINES }, (_, index) => (
          <li key={index} />
        ))}
      </ul>
    </div>
  );
}

export function LibraryList() {
  const list = useLibraryList();
  const t = list.t;

  if (list.libraryQuery.isLoading) {
    return <ShelfLoading withToolbar label={t("library.loading")} />;
  }
  if (list.libraryQuery.isError) {
    return (
      <ErrorState
        message={t("library.loadError")}
        retryLabel={t("common.retry")}
        onRetry={() => void list.libraryQuery.refetch()}
      />
    );
  }

  const emptyTitle = list.debouncedSearch
    ? "library.searchEmptyTitle"
    : "library.emptyTitle";
  const emptyBody = list.debouncedSearch
    ? "library.searchEmptyBody"
    : "library.emptyBody";

  return (
    <div className="space-y-6">
      {!list.isLibraryEmpty ? (
        <LibraryToolbar
          search={list.search}
          onSearchChange={list.setSearch}
          showSelectionToggle={list.playlists.length > 0}
          selecting={list.selecting}
          onToggleSelecting={list.toggleSelecting}
          refreshing={list.refreshing}
          busy={list.busy}
          onRefresh={() => void list.refreshLibrary()}
        />
      ) : null}

      {list.refreshError ? (
        <ErrorState
          message={list.refreshError}
          retryLabel={t("common.retry")}
          onRetry={() => void list.refreshLibrary()}
        />
      ) : null}

      {!list.refreshError && list.refreshSummary ? (
        <p
          role="status"
          aria-live="polite"
          className={panelVariants({
            material: "card",
            className: "px-4 py-3 text-support text-pretty text-ink-secondary",
          })}
        >
          {list.refreshSummary}
        </p>
      ) : null}

      {list.selecting && list.playlists.length ? (
        <LibrarySelectionBar
          selectedPlaylists={list.selectedPlaylists}
          selectedRemovable={list.selectedRemovable}
          allVisibleSelected={list.allVisibleSelected}
          onToggleAllVisible={list.setAllVisibleSelected}
          onAskConfirm={list.setPending}
        />
      ) : null}

      {list.playlists.length === 0 && list.isStale ? (
        <ShelfLoading label={t("library.loading")} />
      ) : list.playlists.length === 0 ? (
        <EmptyState
          illustrated={!list.debouncedSearch}
          title={t(emptyTitle)}
          body={t(emptyBody)}
          action={
            list.debouncedSearch
              ? undefined
              : { to: MIX_PATH, label: t("library.emptyCta") }
          }
        />
      ) : (
        <LibraryPlaylistList
          playlists={list.playlists}
          total={list.total}
          firstShown={list.firstShown}
          page={list.page}
          pageCount={list.pageCount}
          stale={list.isStale}
          selecting={list.selecting}
          selectedIds={list.selectedIds}
          onToggleSelect={list.toggleSelection}
          onAskConfirm={list.setPending}
          onPageChange={list.goToPage}
        />
      )}
      {list.confirmCopy ? (
        <LibraryConfirmDialog
          pending={list.pending}
          confirmCopy={list.confirmCopy}
          busy={list.busy}
          onCancel={() => !list.busy && list.setPending(null)}
          onConfirm={list.confirmPending}
        />
      ) : null}
    </div>
  );
}
