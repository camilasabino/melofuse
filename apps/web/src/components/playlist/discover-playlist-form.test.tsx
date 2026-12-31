import { useLocaleStore } from "@/i18n/use-locale";
import { act, fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DiscoverPlaylistForm } from "@/components/playlist/discover-playlist-form";
import { loadGenerationResult } from "@/components/playlist/load-generation-result";
import { renderPlaylistCoverBase64 } from "@/lib/playlist-cover";
import { usePlaylistRunStore } from "@/stores/playlist-run-store";
import {
  jsonResponse,
  ndjsonResponse,
  renderWithProviders,
  setAuthState,
  stubApi,
  testUser,
} from "@/test/app-harness";
import {
  guestJazzPlaylist,
  jazzPreview,
  PREVIEW_ID,
  previewState,
  publishedDestination,
} from "@/test/playlist-fixtures";

vi.mock("@/lib/playlist-cover", () => ({
  renderPlaylistCoverBase64: vi.fn().mockResolvedValue("cover-data"),
}));

beforeAll(async () => {
  await loadGenerationResult();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const sadeSearch = () =>
  jsonResponse({
    artists: [
      {
        id: "artist-1",
        name: "Sade",
        imageUrl: "https://i.scdn.co/image/sade",
        externalUrl: "https://open.spotify.com/artist/artist-1",
      },
    ],
  });

async function pickSade(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByRole("combobox"), "sade");
  await user.click(
    (await screen.findByRole("option", { name: "Sade" })).firstElementChild!,
  );
}

describe("DiscoverPlaylistForm Spotify preview", () => {
  beforeEach(() => {
    usePlaylistRunStore.getState().discard();
    vi.mocked(renderPlaylistCoverBase64).mockClear();
  });

  it("generates a preview without saving, then saves once with a cover that never uses the seed artwork", async () => {
    setAuthState(testUser);
    const { calls } = stubApi({
      "GET /api/artists/search": sadeSearch,
      "POST /api/previews/discover": () =>
        ndjsonResponse({ type: "result", playlist: jazzPreview() }),
      [`POST /api/previews/${PREVIEW_ID}/save`]: () =>
        jsonResponse(previewState(publishedDestination)),
      "GET /api/player/devices": () => jsonResponse({ devices: [] }),
    });
    const user = userEvent.setup();
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    expect(screen.queryByText("Add a cover image")).not.toBeInTheDocument();
    await pickSade(user);
    await user.click(screen.getByRole("button", { name: 'Create playlist' }));
    await screen.findByText('Ready to review');

    const generation = calls.find(
      (call) => call.url === "/api/previews/discover",
    );
    expect(generation?.body).toMatchObject({ kind: "discover_artist" });
    expect(generation?.body).not.toHaveProperty("coverImageBase64");
    expect(generation?.body).not.toHaveProperty("persistToLibrary");
    expect(calls.some((call) => call.url.endsWith("/save"))).toBe(false);
    expect(renderPlaylistCoverBase64).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Save to Spotify" }));
    await screen.findByRole("heading", { name: "Saved to Spotify" });

    expect(renderPlaylistCoverBase64).toHaveBeenCalledTimes(1);
    const [input] = vi.mocked(renderPlaylistCoverBase64).mock.calls[0];
    expect(input).toEqual({ title: expect.any(String), way: "discover" });
    expect(JSON.stringify(input)).not.toContain("i.scdn.co");
    const saves = calls.filter((call) => call.url.endsWith("/save"));
    expect(saves).toHaveLength(1);
    expect(saves[0].body).toMatchObject({
      coverImageBase64: "cover-data",
      persistToLibrary: true,
    });
  });

  it("keeps the seed and offers a plain retry after an interrupted generation", async () => {
    setAuthState(testUser);
    let attempts = 0;
    const { calls } = stubApi({
      "GET /api/artists/search": sadeSearch,
      "POST /api/previews/discover": () => {
        attempts += 1;
        return attempts === 1
          ? Promise.reject(new TypeError("network error"))
          : ndjsonResponse({ type: "result", playlist: jazzPreview() });
      },
      "GET /api/player/devices": () => jsonResponse({ devices: [] }),
    });
    const user = userEvent.setup();
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    await pickSade(user);
    await user.click(screen.getByRole("button", { name: 'Create playlist' }));
    await screen.findByRole("button", { name: "Try again" });

    expect(screen.getByRole("button", { name: "Remove Sade" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: 'Create playlist' }),
    ).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText('Ready to review');

    const posts = calls.filter((call) => call.method === "POST");
    expect(posts).toHaveLength(2);
    expect(posts[1].body).toEqual(posts[0].body);
  });
});

describe("DiscoverPlaylistForm region filter", () => {
  beforeEach(() => {
    usePlaylistRunStore.getState().discard();
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-10-01T12:00:00Z"),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const stay = {
    id: "stay",
    name: "Stay",
    artistId: "sade",
    artistName: "Sade",
    albumImageUrl: null,
    durationMs: 180_000,
    popularity: 40,
    uri: "spotify:track:stay",
  };

  const regionalDiscovery = {
    ...guestJazzPlaylist,
    generation: {
      version: 2,
      exclusions: { artists: [], tracks: [] },
      targetDurationMinutes: null,
      kind: "discover_artist",
      targetTrackCount: 10,
      seed: { id: "artist-1", name: "Sade" },
      filters: { region: "argentina" },
      popularity: "balanced",
      orderMode: "random",
    },
  };

  it("refines discovered results by region for both artist and song seeds", async () => {
    setAuthState(null);
    const { calls } = stubApi({
      "GET /api/artists/search": () =>
        jsonResponse({ artists: [{ id: "artist-1", name: "Sade" }] }),
      "GET /api/tracks/search": () => jsonResponse({ tracks: [stay] }),
      "POST /api/generate/discover": () =>
        ndjsonResponse({ type: "result", playlist: regionalDiscovery }),
    });
    const user = userEvent.setup();
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    const toggle = screen.getByRole("button", { name: "Advanced" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("button", { name: /Region/ })).toBeNull();
    await user.click(toggle);
    const section = screen.getByRole("heading", {
      name: 'Filters',
    }).parentElement!;
    const region = screen.getByRole("button", { name: /Region/ });
    expect(section).toContainElement(region);
    expect(region).toHaveTextContent("Any region");
    expect(region).not.toHaveAttribute("aria-describedby");
    await user.click(region);
    await user.click(await screen.findByRole("option", { name: "Argentina" }));
    expect(region).toHaveTextContent("Argentina");

    await user.type(screen.getByRole("combobox", { name: "Artists" }), "sade");
    await user.click(
      (await screen.findByRole("option", { name: /Sade/ }, { timeout: 3_000 }))
        .firstElementChild!,
    );
    await user.click(screen.getByRole("button", { name: 'Create playlist' }));
    await screen.findByRole("heading", { name: "Melofuse · Mix · Jazz" });
    expect(screen.getByText(/^Sade · Argentina · /)).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Try different settings" }),
    );
    expect(screen.getByRole("button", { name: "Advanced" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await user.click(screen.getByRole("radio", { name: "Song" }));
    expect(screen.getByRole("button", { name: /Region/ })).toHaveTextContent(
      "Argentina",
    );
    await user.type(screen.getByRole("combobox", { name: "Songs" }), "stay");
    await user.click(
      (await screen.findByRole("option", { name: /Stay/ }, { timeout: 3_000 }))
        .firstElementChild!,
    );
    await user.click(screen.getByRole("button", { name: 'Create playlist' }));

    await vi.waitFor(() => {
      expect(
        calls.filter((call) => call.url === "/api/generate/discover"),
      ).toHaveLength(2);
    });
    const posts = calls.filter((call) => call.url === "/api/generate/discover");
    expect(posts.map((call) => call.body)).toMatchObject([
      {
        kind: "discover_artist",
        artistId: "artist-1",
        filters: { region: "argentina" },
      },
      {
        kind: "discover_track",
        trackId: "stay",
        filters: { region: "argentina" },
      },
    ]);
  });

  it("offers every result filter in order and sends them canonically", async () => {
    setAuthState(null);
    const filtered = {
      ...regionalDiscovery,
      generation: {
        ...regionalDiscovery.generation,
        filters: {
          region: null,
          femaleVocals: true,
          releaseRange: { fromYear: 1990, toYear: 1999 },
          excludeLive: true,
        },
      },
    };
    const { calls } = stubApi({
      "GET /api/artists/search": () =>
        jsonResponse({ artists: [{ id: "artist-1", name: "Sade" }] }),
      "POST /api/generate/discover": () =>
        ndjsonResponse({ type: "result", playlist: filtered }),
    });
    const user = userEvent.setup();
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    await user.click(screen.getByRole("button", { name: "Advanced" }));
    const section = screen.getByRole("heading", {
      name: 'Filters',
    }).parentElement!;
    const selects = within(section)
      .getAllByRole("button")
      .filter((control) => control.getAttribute("aria-haspopup") === "listbox");
    expect(selects.map((control) => control.textContent)).toEqual([
      "Any region",
      "Any",
      "Any",
    ]);
    const vocals = within(section).getByRole("button", { name: /Vocals/ });
    expect(vocals).toHaveAccessibleDescription(
      "Optional · Filters result artists by their vocals.",
    );
    await user.click(vocals);
    expect(
      await screen.findByRole("option", { name: "Female vocals" }),
    ).toBeVisible();
    expect(screen.queryByRole("option", { name: /women/i })).toBeNull();
    await user.click(screen.getByRole("option", { name: "Female vocals" }));
    await user.click(within(section).getByRole("button", { name: /Decade/ }));
    const decades = (await screen.findAllByRole("option")).map(
      (option) => option.textContent,
    );
    expect(decades).toEqual([
      "Any",
      "2020–2026",
      "2010–2019",
      "2000–2009",
      "1990–1999",
      "1980–1989",
      "1970–1979",
      "1960–1969",
      "1950–1959",
    ]);
    await user.click(screen.getByRole("option", { name: "1990–1999" }));
    const live = within(section).getByRole("switch", {
      name: "Exclude live versions",
    });
    expect(live).toHaveAccessibleDescription(
      "Skips recordings identified as live or unplugged.",
    );
    await user.click(live);
    expect(live).toHaveAttribute("aria-checked", "true");

    await user.type(screen.getByRole("combobox", { name: "Artists" }), "sade");
    await user.click(
      (await screen.findByRole("option", { name: /Sade/ }, { timeout: 3_000 }))
        .firstElementChild!,
    );
    await user.click(screen.getByRole("button", { name: 'Create playlist' }));
    await screen.findByRole("heading", { name: "Melofuse · Mix · Jazz" });

    const [post] = calls.filter(
      (call) => call.url === "/api/generate/discover",
    );
    expect(post.body).toMatchObject({
      kind: "discover_artist",
      filters: {
        region: null,
        femaleVocals: true,
        releaseRange: { fromYear: 1990, toYear: 1999 },
        excludeLive: true,
      },
    });
    expect(
      screen.getByText(
        /^Sade · Female vocals · 1990–1999 · No live versions · /,
      ),
    ).toBeInTheDocument();
  });
});

describe("DiscoverPlaylistForm validation errors", () => {
  it("announces a missing seed on the seed search", async () => {
    setAuthState(null);
    const { calls } = stubApi({});
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    const submit = screen.getByRole("button", { name: 'Create playlist' });
    fireEvent.submit((submit as HTMLButtonElement).form!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Choose an artist first.",
    );
    const search = screen.getByRole("combobox");
    expect(search).toHaveAttribute("aria-invalid", "true");
    expect(search).toHaveAccessibleDescription("Choose an artist first.");
    expect(calls.filter((call) => call.method === "POST")).toHaveLength(0);
  });
});

describe("DiscoverPlaylistForm seed presentation", () => {
  beforeEach(() => usePlaylistRunStore.getState().discard());

  it("shows the credited artists, the explicit mark and a Spotify link for a song seed", async () => {
    setAuthState(testUser);
    stubApi({
      "GET /api/tracks/search": () =>
        jsonResponse({
          tracks: [
            {
              id: "stay1",
              name: "Stay",
              artistId: "kid1",
              artistName: "The Kid LAROI",
              artists: [
                { id: "kid1", name: "The Kid LAROI" },
                { id: "bieber1", name: "Justin Bieber" },
              ],
              durationMs: 141_000,
              popularity: 90,
              uri: "spotify:track:stay1",
              albumImageUrl: "https://i.scdn.co/image/stay",
              explicit: true,
            },
          ],
        }),
    });
    const user = userEvent.setup();
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    await user.click(screen.getByRole("radio", { name: "Song" }));
    await user.type(screen.getByRole("combobox"), "stay");
    await user.click(
      (await screen.findByRole("option", { name: /Stay/ })).firstElementChild!,
    );

    expect(screen.getByText("The Kid LAROI, Justin Bieber")).toBeVisible();
    expect(screen.getByRole("img", { name: "Explicit content" })).toBeVisible();
    expect(
      screen.getByRole("link", {
        name: "Open Stay by The Kid LAROI, Justin Bieber in Spotify",
      }),
    ).toHaveAttribute("href", "https://open.spotify.com/track/stay1");
    const artworks = document.querySelectorAll(
      'img[src="https://i.scdn.co/image/stay"]',
    );
    expect(artworks).toHaveLength(1);
    expect(artworks[0]).toHaveClass("object-contain", "rounded-[4px]");
  });
});

describe("DiscoverPlaylistForm recipe and defaults", () => {
  function recipe() {
    return screen
      .getByRole("heading", { name: "Your recipe" })
      .closest("section") as HTMLElement;
  }

  it("places the starting point and counts it in the recipe", async () => {
    setAuthState(null);
    stubApi({ "GET /api/artists/search": sadeSearch });
    const user = userEvent.setup();
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    expect(screen.queryByRole("button", { name: /^Remove / })).toBeNull();
    expect(within(recipe()).getByText("of 50 songs")).toBeVisible();
    await pickSade(user);

    expect(screen.getByRole("button", { name: "Remove Sade" })).toBeVisible();
    expect(within(recipe()).getByText("based on Sade")).toBeVisible();
    expect(within(recipe()).getByText("≈ 10")).toBeVisible();
    expect(within(recipe()).getByText("Balanced")).toBeVisible();
  });

  it("sends the unchanged defaults for an artist seed", async () => {
    setAuthState(null);
    const { calls } = stubApi({
      "GET /api/artists/search": sadeSearch,
      "POST /api/generate/discover": () =>
        ndjsonResponse({ type: "result", playlist: guestJazzPlaylist }),
    });
    const user = userEvent.setup();
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    await pickSade(user);
    await user.click(screen.getByRole("button", { name: 'Create playlist' }));

    await vi.waitFor(() => {
      expect(calls.some((call) => call.url === "/api/generate/discover")).toBe(
        true,
      );
    });
    const request = calls.find((call) => call.url === "/api/generate/discover");
    expect(request?.body).toMatchObject({
      kind: "discover_artist",
      artistId: "artist-1",
      targetTrackCount: 10,
      popularity: "balanced",
      orderMode: "random",
      filters: {
        region: null,
        femaleVocals: false,
        releaseRange: null,
        excludeLive: false,
      },
    });
  });

  it("moves order into Advanced and keeps familiarity as a main control", async () => {
    setAuthState(null);
    const { calls } = stubApi({
      "GET /api/artists/search": sadeSearch,
      "POST /api/generate/discover": () =>
        ndjsonResponse({ type: "result", playlist: guestJazzPlaylist }),
    });
    const user = userEvent.setup();
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });

    await pickSade(user);
    expect(screen.queryByRole("radio", { name: "Artist A–Z" })).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Popular" }));
    await user.click(screen.getByRole("button", { name: "Advanced" }));
    await user.click(screen.getByRole("radio", { name: "Artist A–Z" }));
    await user.click(screen.getByRole("button", { name: 'Create playlist' }));

    await vi.waitFor(() => {
      expect(calls.some((call) => call.url === "/api/generate/discover")).toBe(
        true,
      );
    });
    expect(
      calls.find((call) => call.url === "/api/generate/discover")?.body,
    ).toMatchObject({ popularity: "popular", orderMode: "artist" });
  });
});

describe("DiscoverPlaylistForm artist limit", () => {
  beforeEach(() => {
    usePlaylistRunStore.getState().discard();
  });

  const stay = {
    id: "stay",
    name: "Stay",
    artistId: "sade",
    artistName: "Sade",
    albumImageUrl: null,
    durationMs: 180_000,
    popularity: 40,
    uri: "spotify:track:stay",
  };

  function stubDiscover() {
    setAuthState(null);
    return stubApi({
      "GET /api/artists/search": sadeSearch,
      "GET /api/tracks/search": () => jsonResponse({ tracks: [stay] }),
      "POST /api/generate/discover": () =>
        ndjsonResponse({ type: "result", playlist: guestJazzPlaylist }),
    });
  }

  function renderForm() {
    renderWithProviders(<DiscoverPlaylistForm />, { route: "/create/discover" });
  }

  const limitSlider = () =>
    screen.queryByRole("slider", { name: "Artist limit" });
  const songs = (count: number) =>
    fireEvent.change(screen.getByRole("slider", { name: "How many songs" }), {
      target: { value: String(count) },
    });
  const limit = (count: number) =>
    fireEvent.change(limitSlider()!, { target: { value: String(count) } });
  const trackOf = (input: HTMLElement) => {
    const { style } = input.closest(".fader-slot") as HTMLElement;
    return ["cells", "from", "to"].map((part) =>
      style.getPropertyValue(`--fader-${part}`),
    );
  };
  const recipe = () =>
    screen
      .getByRole("heading", { name: "Your recipe" })
      .closest("section") as HTMLElement;

  async function submittedBody(
    user: ReturnType<typeof userEvent.setup>,
    calls: ReturnType<typeof stubDiscover>["calls"],
  ) {
    await user.click(screen.getByRole("button", { name: "Create playlist" }));
    await vi.waitFor(() => {
      expect(calls.some((call) => call.url === "/api/generate/discover")).toBe(
        true,
      );
    });
    return calls.find((call) => call.url === "/api/generate/discover")!.body;
  }

  it("shows the default maximum and leaves the field out of the request", async () => {
    const { calls } = stubDiscover();
    const user = userEvent.setup();
    renderForm();
    await pickSade(user);

    expect(limitSlider()).toHaveValue("10");
    expect(limitSlider()).toHaveAccessibleDescription(
      "Maximum 10, set by the song count.",
    );
    expect(screen.queryByRole("switch")).toBeNull();
    expect(limitSlider()).toHaveAttribute("aria-valuetext", "Up to 10 artists");
    expect(limitSlider()).toHaveAttribute("max", "10");
    expect(await submittedBody(user, calls)).not.toHaveProperty("maxArtists");
  });

  it.each([
    [3, "3", "3"],
    [10, "10", "10"],
    [30, "12", "30"],
    [50, "12", "50"],
  ])("shows the default for %i songs and lets it reach the song count", (count, shown, upperBound) => {
    stubDiscover();
    renderForm();
    songs(count);

    expect(limitSlider()).toHaveValue(shown);
    expect(limitSlider()).toHaveAttribute("max", upperBound);
    expect(limitSlider()).toHaveAttribute("min", "2");
    expect(limitSlider()).toHaveAttribute(
      "aria-valuetext",
      `Up to ${shown} artists`,
    );
  });

  it("keeps both faders on one track of 50 and bounds only what can be chosen", () => {
    stubDiscover();
    renderForm();
    const songSlider = screen.getByRole("slider", { name: "How many songs" });

    for (const count of [10, 30, 50]) {
      songs(count);

      expect(trackOf(songSlider)).toEqual(["50", "0", "49"]);
      expect(trackOf(limitSlider()!)).toEqual(["50", "1", String(count - 1)]);
    }
  });

  it("steps the limit with the arrow keys inside its bounds", () => {
    stubDiscover();
    renderForm();

    fireEvent.keyDown(limitSlider()!, { key: "ArrowRight" });
    expect(limitSlider()).toHaveValue("10");
    fireEvent.keyDown(limitSlider()!, { key: "ArrowLeft" });
    expect(limitSlider()).toHaveValue("9");
  });

  it("sends as many artists as songs when asked", async () => {
    const { calls } = stubDiscover();
    const user = userEvent.setup();
    renderForm();
    await pickSade(user);
    songs(50);
    limit(50);

    expect(limitSlider()).toHaveValue("50");
    expect(await submittedBody(user, calls)).toMatchObject({
      targetTrackCount: 50,
      maxArtists: 50,
    });
  });

  it("sends the chosen limit, keeps it while valid and shows it", async () => {
    const { calls } = stubDiscover();
    const user = userEvent.setup();
    renderForm();
    await pickSade(user);
    limit(5);
    songs(30);

    expect(limitSlider()).toHaveValue("5");
    expect(limitSlider()).toHaveAttribute("aria-valuetext", "Up to 5 artists");
    expect(await submittedBody(user, calls)).toMatchObject({
      kind: "discover_artist",
      targetTrackCount: 30,
      maxArtists: 5,
    });
  });

  it("lowers the limit with the song count and announces it", async () => {
    const { calls } = stubDiscover();
    const user = userEvent.setup();
    renderForm();
    await pickSade(user);
    limit(8);

    songs(4);

    expect(limitSlider()).toHaveValue("4");
    const notice = screen.getByText(
      "Artist limit lowered to 4 to fit the song count.",
    );
    expect(notice).toHaveAttribute("role", "status");
    expect(notice).not.toHaveClass("sr-only");
    songs(30);
    expect(limitSlider()).toHaveValue("4");
    expect(await submittedBody(user, calls)).toMatchObject({
      targetTrackCount: 30,
      maxArtists: 4,
    });
  });

  it.each([
    [1, "Up to 1 artist"],
    [2, "Up to 2 artists"],
  ])(
    "locks the fader on the applicable value for %i songs",
    async (count, value) => {
      const { calls } = stubDiscover();
      const user = userEvent.setup();
      renderForm();
      await pickSade(user);
      limit(5);

      songs(count);

      expect(limitSlider()).toBeDisabled();
      expect(limitSlider()).toHaveValue(String(count));
      expect(limitSlider()).toHaveAttribute("aria-valuetext", value);
      for (const status of screen.getAllByRole("status")) {
        expect(status).toBeEmptyDOMElement();
      }
      expect(await submittedBody(user, calls)).not.toHaveProperty("maxArtists");
    },
  );

  afterEach(() => useLocaleStore.getState().setLocale("en"));

  it.each([
    ["en", "How many songs", "Artist limit", "Maximum 10, set by the song count.", "Fewer artists, more room for each one."],
    ["es", "Cuántas canciones", "Límite de artistas", "Máximo 10 por la cantidad de canciones.", "Menos artistas, más espacio para cada uno."],
    ["pt", "Quantas músicas", "Limite de artistas", "Máximo 10 pela quantidade de músicas.", "Menos artistas, mais espaço para cada um."],
  ] as const)(
    "explains in %s when the song count caps the limit",
    (locale, songsLabel, limitLabel, capped, hint) => {
      stubDiscover();
      renderForm();
      act(() => useLocaleStore.getState().setLocale(locale));
      const limitFader = screen.getByRole("slider", { name: limitLabel });
      const size = (count: number) =>
        fireEvent.change(screen.getByRole("slider", { name: songsLabel }), {
          target: { value: String(count) },
        });

      expect(limitFader).toHaveAccessibleDescription(capped);

      size(12);

      expect(limitFader).toHaveAccessibleDescription(hint);
    },
  );

  it("restores the manual choice after passing through two songs", () => {
    stubDiscover();
    renderForm();
    limit(5);

    songs(2);
    songs(30);

    expect(limitSlider()).toHaveValue("5");
  });

  it("is absent for a song seed and never sent with it", async () => {
    const { calls } = stubDiscover();
    const user = userEvent.setup();
    renderForm();
    limit(3);

    await user.click(screen.getByRole("radio", { name: "Song" }));

    expect(limitSlider()).toBeNull();
    expect(within(recipe()).queryByText("Up to 3 artists")).toBeNull();
    await user.type(screen.getByRole("combobox", { name: "Songs" }), "stay");
    await user.click(
      (await screen.findByRole("option", { name: /Stay/ }, { timeout: 3_000 }))
        .firstElementChild!,
    );
    const body = await submittedBody(user, calls);
    expect(body).toMatchObject({ kind: "discover_track" });
    expect(body).not.toHaveProperty("maxArtists");
  });
});
