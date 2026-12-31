import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LibraryList } from "@/components/playlist/library-list";
import { jsonResponse, renderWithProviders, stubApi } from "@/test/app-harness";
import {
  activePlaylist,
  cleanAvailabilityResult,
} from "@/test/playlist-fixtures";

function stubLibrary(size: number) {
  const world = {
    playlists: Array.from({ length: size }, (_, index) => ({
      ...activePlaylist,
      id: `playlist-${index + 1}`,
      name: `Recipe ${index + 1}.`,
    })),
  };
  const api = stubApi({
    "GET /api/playlists": ({ url }) => {
      const params = new URL(url, "http://api.test").searchParams;
      const q = params.get("q") ?? "";
      const offset = Number(params.get("offset") ?? 0);
      const limit = Number(params.get("limit"));
      const matching = world.playlists.filter(({ name }) => name.includes(q));
      return jsonResponse({
        playlists: matching.slice(offset, offset + limit),
        total: matching.length,
        limit,
        offset,
      });
    },
    "POST /api/playlists/availability": () =>
      jsonResponse(cleanAvailabilityResult),
    "POST /api/playlists/bulk": () => {
      world.playlists = world.playlists.slice(0, 20);
      return jsonResponse({
        action: "remove_from_melofuse",
        affected: 1,
        failed: 0,
      });
    },
  });
  const listed = () =>
    api.calls
      .filter((call) => call.url.startsWith("/api/playlists?"))
      .map((call) => call.url.split("?")[1]);

  return { listed };
}

const rows = () => within(screen.getAllByRole("list")[0]).getAllByRole("listitem");
const pager = () => within(screen.getByRole("navigation", { name: "Library pages" }));

describe("Library pagination", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows ten recipes a page, with the visible range and the current page", async () => {
    const { listed } = stubLibrary(23);
    const user = userEvent.setup();
    const { router } = renderWithProviders(<LibraryList />, {
      route: "/library",
    });

    expect(await screen.findByText("Showing 1–10 of 23 recipes")).toBeVisible();
    expect(rows()).toHaveLength(10);
    expect(pager().getByRole("button", { name: "Previous" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );

    await user.click(pager().getByRole("button", { name: "Page 3" }));

    expect(await screen.findByText("Showing 21–23 of 23 recipes")).toBeVisible();
    expect(rows()).toHaveLength(3);
    expect(router.state.location.search).toBe("?page=3");
    expect(pager().getByRole("button", { name: "Page 3" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const next = pager().getByRole("button", { name: "Next" });
    expect(next).toHaveAttribute("aria-disabled", "true");
    await user.click(next);
    expect(listed()).toEqual(["limit=10&offset=0", "limit=10&offset=20"]);
  });

  it("opens on the page and search kept in the address", async () => {
    stubLibrary(23);
    renderWithProviders(<LibraryList />, {
      route: "/library?q=Recipe+2&page=1",
    });

    expect(await screen.findByText("Showing 1–5 of 5 recipes")).toBeVisible();
    expect(screen.getByRole("textbox")).toHaveValue("Recipe 2");
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("starts a new search on the first page, and clears it back to the whole Library", async () => {
    const { listed } = stubLibrary(23);
    const user = userEvent.setup();
    const { router } = renderWithProviders(<LibraryList />, {
      route: "/library?page=3",
    });
    await screen.findByText("Showing 21–23 of 23 recipes");

    await user.type(screen.getByRole("textbox"), "Recipe 2");

    expect(await screen.findByText("Showing 1–5 of 5 recipes")).toBeVisible();
    expect(router.state.location.search).toBe("?q=Recipe+2");
    expect(listed().at(-1)).toBe("limit=10&offset=0&q=Recipe+2");

    await user.type(screen.getByRole("textbox"), "99");
    expect(await screen.findByText("No recipes match that title")).toBeVisible();

    await user.clear(screen.getByRole("textbox"));
    expect(await screen.findByText("Showing 1–10 of 23 recipes")).toBeVisible();
    expect(router.state.location.search).toBe("");
  });

  it("keeps a selection to the page on screen", async () => {
    stubLibrary(23);
    const user = userEvent.setup();
    renderWithProviders(<LibraryList />, { route: "/library" });
    await screen.findByText("Showing 1–10 of 23 recipes");

    await user.click(screen.getByRole("button", { name: "Select" }));
    await user.click(screen.getByRole("checkbox", { name: "Select all" }));
    expect(screen.getByText("10 selected")).toBeVisible();

    await user.click(pager().getByRole("button", { name: "Next" }));

    await screen.findByText("Showing 11–20 of 23 recipes");
    expect(screen.queryByText("10 selected")).toBeNull();
    expect(
      screen.getByRole("checkbox", { name: "Select all" }),
    ).not.toBeChecked();
  });

  it("falls back to the last page when removing empties the one on screen", async () => {
    stubLibrary(21);
    const user = userEvent.setup();
    const { router } = renderWithProviders(<LibraryList />, {
      route: "/library?page=3",
    });
    await screen.findByText("Showing 21 of 21 recipes");

    await user.click(screen.getByRole("button", { name: "Select" }));
    await user.click(screen.getByRole("checkbox", { name: "Select all" }));
    await user.click(
      screen.getByRole("button", { name: "Remove 1 from Melofuse" }),
    );
    await user.click(screen.getByRole("button", { name: "Remove" }));

    expect(await screen.findByText("Showing 11–20 of 20 recipes")).toBeVisible();
    expect(router.state.location.search).toBe("?page=2");
  });

  it("checks Spotify availability without leaving the page", async () => {
    const { listed } = stubLibrary(23);
    const user = userEvent.setup();
    renderWithProviders(<LibraryList />, { route: "/library?page=2" });
    await screen.findByText("Showing 11–20 of 23 recipes");

    await user.click(
      screen.getByRole("button", { name: "Check Spotify availability" }),
    );

    await waitFor(() =>
      expect(listed()).toEqual(["limit=10&offset=10", "limit=10&offset=10"]),
    );
    expect(screen.getByText("Showing 11–20 of 23 recipes")).toBeVisible();
  });
});
