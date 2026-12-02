// Top tabs (Discover, Tonight, This weekend, Following, Map), the Dice-style
// event lists and the Vibe News section.
(function () {
  const app = window.VibeApp;
  if (!app) return;
  const { safeText, safeUrl, colorFor, native } = app;

  const TABS = ["discover", "tonight", "weekend", "lounges", "following", "map", "search"];
  // Pages reached from the menu rather than a tab.
  const PAGES = ["saved"];
  const VIEWS = [...TABS, ...PAGES];
  const NEWS_LABELS = { hot: "Hot topics", events: "Event news", concerts: "Concert news", latest: "Latest" };
  const DISCOVER_LIMIT = 30;

  const ui = {
    tabs: document.querySelector("#topTabs"),
    views: Object.fromEntries(VIEWS.map((tab) => [tab, document.querySelector(`#view-${tab}`)])),
    savedFeed: document.querySelector("#savedFeed"),
    searchInput: document.querySelector("#searchInput"),
    searchResults: document.querySelector("#searchResults"),
    discoverFeed: document.querySelector("#discoverFeed"),
    tonightFeed: document.querySelector("#tonightFeed"),
    weekendFeed: document.querySelector("#weekendFeed"),
    loungesFeed: document.querySelector("#loungesFeed"),
    loungeRail: document.querySelector("#loungeRail"),
    following: document.querySelector("#followingView"),
    newsSection: document.querySelector("#newsSection"),
    newsFilters: document.querySelector("#newsFilters"),
    newsRail: document.querySelector("#newsRail"),
  };

  let current = "discover";
  let news = [];
  let newsFilter = "all";

  // ---------- dates ----------

  function isoDate(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function addDays(date, days) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
  }

  // Friday to Sunday. From Friday onwards it starts today.
  function weekendRange() {
    const now = new Date();
    const day = now.getDay(); // 0 Sun ... 5 Fri, 6 Sat
    const start = day === 0 || day >= 5 ? now : addDays(now, 5 - day);
    const end = day === 0 ? now : addDays(now, 7 - day);
    return [isoDate(start), isoDate(end)];
  }

  function dayHeading(date) {
    const today = app.todayString();
    if (date === today) return "Tonight";
    if (date === isoDate(addDays(new Date(), 1))) return "Tomorrow";
    const [year, month, day] = date.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  }

  function upcoming() {
    const today = app.todayString();
    return app.state.events
      .filter((event) => event.date >= today)
      .sort((first, second) => first.date.localeCompare(second.date) || Number(second.vibeApproved) - Number(first.vibeApproved));
  }

  // ---------- event lists ----------

  function feedCard(event) {
    const flyer = safeUrl(event.flyerUrl);
    const saved = app.isSaved(event);
    return `<article class="feed-card" style="--event-color:${colorFor(event.type[0])}">
      <button type="button" class="feed-open" data-event-id="${safeText(event.id)}" aria-label="${safeText(event.title)}, details and tickets">
        <span class="feed-media">${flyer ? `<img src="${flyer}" alt="" loading="lazy" />` : app.placeholderFlyer(event, "is-small")}
          ${event.vibeApproved ? '<img class="feed-approved" src="assets/vibe-approved.png" alt="Vibe approved" />' : ""}</span>
        <span class="feed-info">
          <span class="feed-date">${safeText(app.formatFilterDate(event.date))} / ${safeText(event.type[0])}</span>
          <strong>${safeText(event.title)}</strong>
          <span class="feed-venue">${safeText(app.placeLine(event))}</span>
          <span class="feed-price">${safeText(app.priceLabel(event))}</span>
        </span>
      </button>
      <button type="button" class="feed-save ${saved ? "is-saved" : ""}" data-save-id="${safeText(event.id)}" aria-pressed="${saved}" aria-label="${saved ? "Remove from saved" : "Save event"}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" /></svg>
      </button>
    </article>`;
  }

  function groupedFeed(events, { grouped = true } = {}) {
    if (!grouped) return `<div class="feed-grid">${events.map(feedCard).join("")}</div>`;
    const days = new Map();
    events.forEach((event) => {
      if (!days.has(event.date)) days.set(event.date, []);
      days.get(event.date).push(event);
    });
    return [...days.entries()].map(([date, items]) => `
      <section class="feed-day">
        <h3 class="feed-day-title">${safeText(dayHeading(date))} <span>${items.length}</span></h3>
        <div class="feed-grid">${items.map(feedCard).join("")}</div>
      </section>`).join("");
  }

  function emptyFeed(title, text, button) {
    return `<div class="feed-empty">
      <h3>${safeText(title)}</h3>
      <p>${safeText(text)}</p>
      ${button ? `<a class="drawer-primary" href="${button[1]}"><span>${safeText(button[0])}</span><span>&rarr;</span></a>` : ""}
    </div>`;
  }

  function sectionHead(title, count, extra = "") {
    return `<div class="section-head"><h2>${safeText(title)} ${count !== undefined ? `<span>${count}</span>` : ""}</h2>${extra}</div>`;
  }

  function renderDiscover() {
    const events = upcoming();
    const shown = events.slice(0, DISCOVER_LIMIT);
    ui.discoverFeed.innerHTML = events.length
      ? `${sectionHead("Coming up", events.length, '<a class="section-link" href="#map">See all on the map &rarr;</a>')}${groupedFeed(shown)}
         ${events.length > shown.length ? `<a class="drawer-secondary feed-more" href="#map">See all ${events.length} events on the map</a>` : ""}`
      : app.state.events.length ? emptyFeed("Nothing coming up", "New events are added every week.") : "";
  }

  function renderTonight() {
    const today = app.todayString();
    const events = upcoming().filter((event) => event.date === today);
    ui.tonightFeed.innerHTML = `${sectionHead("Tonight", events.length)}${events.length
      ? groupedFeed(events, { grouped: false })
      : emptyFeed("Nothing listed for tonight", "Check what's on this weekend instead.", ["This weekend", "#weekend"])}`;
  }

  function renderWeekend() {
    const [start, end] = weekendRange();
    const events = upcoming().filter((event) => event.date >= start && event.date <= end);
    ui.weekendFeed.innerHTML = `${sectionHead("This weekend", events.length)}${events.length
      ? groupedFeed(events)
      : emptyFeed("Nothing listed this weekend yet", "New events land every week. Have a look at the map.", ["Open the map", "#map"])}`;
  }

  function renderSaved() {
    if (!window.VibeAccount?.signedIn?.()) {
      ui.savedFeed.innerHTML = `${sectionHead("Saved")}<div class="feed-empty">
        <h3>Sign in to save events</h3>
        <p>Save events to keep them in one place and get a reminder before they start.</p>
        <button type="button" class="drawer-primary" data-signin><span>Sign in or create account</span><span>&rarr;</span></button>
      </div>`;
      return;
    }
    const events = app.savedEvents();
    ui.savedFeed.innerHTML = `${sectionHead("Saved", events.length)}${events.length
      ? groupedFeed(events)
      : emptyFeed("No saved events yet", "Tap the heart on any event to save it. You'll get a reminder before it starts.", ["Find something", "#discover"])}`;
  }

  // ---------- search ----------

  function searchText(event) {
    return [event.title, event.location, event.postcode, event.region, event.city, event.description, event.lineup, event.music, ...(event.type || []), ...(event.tags || []), ...(event.instagram || [])]
      .join(" ").toLowerCase();
  }

  function renderSearch() {
    const query = (ui.searchInput.value || "").trim().toLowerCase();
    if (!query) {
      const types = [...new Set(upcoming().flatMap((event) => event.type))].sort();
      ui.searchResults.innerHTML = `<p class="search-hint">Search events, venues, postcodes, music, brands and DJs.</p>
        <div class="search-chips">${types.map((type) => `<button type="button" class="chip-button" data-search="${safeText(type)}" style="--event-color:${colorFor(type)}"><i></i>${safeText(type)}</button>`).join("")}</div>`;
      return;
    }
    const words = query.split(/\s+/).filter(Boolean);
    const events = upcoming().filter((event) => {
      const text = searchText(event);
      return words.every((word) => text.includes(word));
    });
    const social = window.VibeSocial?.state;
    const creators = social ? [...social.creators.values()].filter((creator) => !social.blocks.has(creator.id)
      && words.every((word) => `${creator.name} ${creator.username} ${creator.instagram} ${creator.bio || ""}`.toLowerCase().includes(word))) : [];
    ui.searchResults.innerHTML = `
      ${creators.length ? `${sectionHead("Brands and DJs", creators.length)}<div class="creator-list">${creators.slice(0, 8).map((creator) => `
        <div class="creator-card"><button type="button" class="creator-open" data-profile="${safeText(creator.id)}">
          <span class="avatar avatar-md">${safeText((creator.name || "?").slice(0, 1).toUpperCase())}</span>
          <span><strong>${safeText(creator.name)}</strong><small>${creator.account_type === "dj" ? "DJ" : "Brand"} / @${safeText(creator.username)}</small></span>
        </button></div>`).join("")}</div>` : ""}
      ${sectionHead("Events", events.length)}
      ${events.length ? groupedFeed(events) : emptyFeed("No events match", "Try a venue, a postcode like SE15, or a sound like Amapiano.")}`;
  }

  let searchTimer = null;
  ui.searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderSearch, 120);
  });
  ui.searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") ui.searchInput.blur();
  });

  // ---------- Lounges ----------

  let loungeCuisine = "all";

  // Cover photo, or a swipeable gallery when the lounge has more than one.
  function loungeGallery(lounge, coverOnly) {
    const photos = (Array.isArray(lounge.photos) ? lounge.photos : []).filter((url) => /^https:\/\//.test(url));
    if (!photos.length) return "";
    const shown = coverOnly ? photos.slice(0, 1) : photos;
    const label = safeText(lounge.name);
    return `<div class="lounge-gallery" data-lounge-gallery>
      <div class="lounge-gallery-track">${shown.map((url, index) =>
        `<img src="${safeText(url)}" alt="${label}${shown.length > 1 ? ` photo ${index + 1}` : ""}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-lounge-photo>`).join("")}</div>
      ${shown.length > 1 ? `<button type="button" class="lounge-gallery-step is-prev" data-gallery-step="-1" aria-label="Previous photo">&lsaquo;</button>
      <button type="button" class="lounge-gallery-step is-next" data-gallery-step="1" aria-label="Next photo">&rsaquo;</button>
      <span class="lounge-gallery-count" aria-live="polite">1 / ${shown.length}</span>` : ""}
      ${coverOnly && photos.length > 1 ? `<span class="lounge-gallery-count">${photos.length} photos</span>` : ""}
    </div>`;
  }

  function loungeCard(lounge, coverOnly = false) {
    const onMap = lounge.latitude != null && app.state.loungeMarkers.has(lounge.id);
    const gallery = loungeGallery(lounge, coverOnly === true);
    return `<article class="lounge-card${gallery ? " has-photos" : ""}">
      ${gallery}
      <p class="lounge-kicker">${safeText(lounge.city || "Lounge")}</p>
      <h3>${safeText(lounge.name)}</h3>
      <div class="lounge-facts">${app.loungeFacts({ ...lounge, city: "" })}</div>
      ${lounge.location ? `<p class="lounge-location">${safeText(lounge.location)}</p>` : ""}
      <div class="lounge-actions">
        ${app.loungeLinks(lounge)}
        ${onMap ? `<button type="button" class="lounge-link" data-lounge-map="${safeText(lounge.id)}">Map</button>` : ""}
      </div>
    </article>`;
  }

  function cuisinesOf(lounges) {
    return [...new Set(lounges.flatMap((lounge) => String(lounge.cuisine || "").split(/,|\/|&| and /i).map((item) => item.trim()).filter(Boolean)))]
      .sort((first, second) => first.localeCompare(second));
  }

  function renderLounges() {
    const lounges = app.state.lounges || [];
    const cuisines = cuisinesOf(lounges);
    if (loungeCuisine !== "all" && !cuisines.includes(loungeCuisine)) loungeCuisine = "all";
    const shown = loungeCuisine === "all" ? lounges : lounges.filter((lounge) => String(lounge.cuisine || "").toLowerCase().includes(loungeCuisine.toLowerCase()));
    const region = app.state.hub || "London";
    ui.loungesFeed.innerHTML = lounges.length
      ? `${sectionHead(`Lounges in ${region}`, lounges.length)}
         ${cuisines.length > 1 ? `<div class="lounge-filters" role="tablist" aria-label="Cuisine">${["all", ...cuisines].map((cuisine) =>
           `<button type="button" role="tab" class="${loungeCuisine === cuisine ? "is-active" : ""}" aria-selected="${loungeCuisine === cuisine}" data-lounge-cuisine="${safeText(cuisine)}">${cuisine === "all" ? "All" : safeText(cuisine)}</button>`).join("")}</div>` : ""}
         <div class="lounge-grid">${shown.map((lounge) => loungeCard(lounge)).join("")}</div>`
      : emptyFeed(`Lounges in ${region}`, "Lounges for this region are coming soon.");
  }

  // A short rail of lounges on Discover, linking to the Lounges tab.
  function renderLoungeRail() {
    const lounges = app.state.lounges || [];
    ui.loungeRail.hidden = !lounges.length;
    if (!lounges.length) return;
    ui.loungeRail.innerHTML = `${sectionHead("Lounges", lounges.length, '<a class="section-link" href="#lounges">See all &rarr;</a>')}
      <div class="lounge-rail">${lounges.slice(0, 10).map((lounge) => loungeCard(lounge, true)).join("")}</div>`;
  }

  document.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-lounge-cuisine]");
    if (chip) {
      loungeCuisine = chip.dataset.loungeCuisine;
      return renderLounges();
    }
    const step = event.target.closest("[data-gallery-step]");
    if (step) {
      const track = step.closest("[data-lounge-gallery]").querySelector(".lounge-gallery-track");
      track.scrollBy({ left: track.clientWidth * Number(step.dataset.galleryStep), behavior: "smooth" });
      return;
    }
    const mapButton = event.target.closest("[data-lounge-map]");
    if (mapButton) app.showLoungeOnMap(mapButton.dataset.loungeMap);
  });

  // Photo counter follows the swipe.
  document.addEventListener("scroll", (event) => {
    const track = event.target;
    if (!(track instanceof Element) || !track.classList.contains("lounge-gallery-track")) return;
    const count = track.parentElement.querySelector(".lounge-gallery-count");
    const total = track.querySelectorAll("img").length;
    if (count && total > 1) count.textContent = `${Math.min(total, Math.round(track.scrollLeft / Math.max(1, track.clientWidth)) + 1)} / ${total}`;
  }, true);

  // A photo that fails to load is dropped; an empty gallery is removed.
  document.addEventListener("error", (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.hasAttribute("data-lounge-photo")) return;
    const gallery = image.closest("[data-lounge-gallery]");
    image.remove();
    if (!gallery) return;
    const left = gallery.querySelectorAll("img").length;
    if (!left) {
      gallery.closest(".lounge-card")?.classList.remove("has-photos");
      gallery.remove();
    } else if (left === 1) {
      gallery.querySelectorAll(".lounge-gallery-step, .lounge-gallery-count").forEach((item) => item.remove());
    } else {
      const count = gallery.querySelector(".lounge-gallery-count");
      if (count && count.textContent.includes("/")) count.textContent = `1 / ${left}`;
    }
  }, true);

  function renderFollowing() {
    if (window.VibeSocial) window.VibeSocial.renderFollowing(ui.following);
    else ui.following.innerHTML = emptyFeed("Following", "Loading...");
  }

  function renderCurrent() {
    if (current === "discover") {
      renderDiscover();
      renderLoungeRail();
    }
    if (current === "lounges") renderLounges();
    if (current === "tonight") renderTonight();
    if (current === "weekend") renderWeekend();
    if (current === "following") renderFollowing();
    if (current === "saved") renderSaved();
    if (current === "search") renderSearch();
  }

  // ---------- Vibe News ----------

  function timeAgo(timestamp) {
    const then = new Date(timestamp).getTime();
    if (!then) return "";
    const minutes = Math.round((Date.now() - then) / 60000);
    if (minutes < 60) return `${Math.max(1, minutes)} min ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    const days = Math.round(hours / 24);
    return days < 7 ? `${days} ${days === 1 ? "day" : "days"} ago` : new Date(then).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }

  function renderNews() {
    if (!news.length) {
      ui.newsSection.hidden = true;
      return;
    }
    const categories = [...new Set(news.map((item) => item.category))];
    if (newsFilter !== "all" && !categories.includes(newsFilter)) newsFilter = "all";
    ui.newsFilters.innerHTML = categories.length > 1
      ? ["all", ...categories].map((category) => `<button type="button" role="tab" class="chip-button ${newsFilter === category ? "is-active" : ""}" aria-selected="${newsFilter === category}" data-news="${category}">${category === "all" ? "All" : NEWS_LABELS[category]}</button>`).join("")
      : "";
    const items = news.filter((item) => newsFilter === "all" || item.category === newsFilter);
    ui.newsRail.innerHTML = items.map((item) => `
      <a class="news-card" href="${safeText(item.permalink)}" target="_blank" rel="noopener noreferrer">
        <span class="news-media">${safeUrl(item.image)
          ? `<img src="${safeText(item.image)}" alt="" loading="lazy" />`
          : `<span class="news-text-card"><span>${safeText(NEWS_LABELS[item.category] || "Vibe News")}</span><strong>${safeText(item.title || "")}</strong></span>`}${item.type === "VIDEO" ? `<span class="news-play">${app.iconSvg("play")}</span>` : ""}</span>
        <span class="news-label">${safeText(NEWS_LABELS[item.category] || "News")} / ${safeText(timeAgo(item.timestamp))}</span>
        <strong>${safeText(item.title || "View on Instagram")}</strong>
      </a>`).join("");
    ui.newsSection.hidden = false;
    app.setupRailDragScroll(ui.newsRail);
  }

  let lastNewsLoad = 0;
  async function loadNews() {
    lastNewsLoad = Date.now();
    try {
      const response = await fetch(`${native.apiBase}/api/news`, { headers: { Accept: "application/json" } });
      const body = await response.json();
      news = Array.isArray(body.items) ? body.items.filter((item) => safeUrl(item.permalink)) : [];
    } catch {
      news = [];
    }
    renderNews();
  }

  // ---------- tabs ----------

  function showTab(tab, { scroll = true } = {}) {
    if (!VIEWS.includes(tab)) tab = "discover";
    current = tab;
    VIEWS.forEach((name) => {
      ui.views[name].hidden = name !== tab;
      document.querySelectorAll(`[data-tab="${name}"]`).forEach((link) => {
        link.classList.toggle("is-active", name === tab);
        if (name === tab) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    });
    document.body.dataset.tab = tab;
    if (tab === "map") {
      requestAnimationFrame(() => {
        app.map.invalidateSize();
        app.render();
      });
    }
    renderCurrent();
    const active = ui.tabs.querySelector(".is-active");
    if (active) ui.tabs.scrollTo({ left: active.offsetLeft - (ui.tabs.clientWidth - active.offsetWidth) / 2, behavior: scroll ? "smooth" : "auto" });
    if (scroll) window.scrollTo({ top: 0 });
    if (tab === "search") setTimeout(() => ui.searchInput.focus({ preventScroll: true }), 150);
  }

  function tabFromHash() {
    const tab = location.hash.replace(/^#\/?/, "");
    return VIEWS.includes(tab) ? tab : null;
  }

  // Pick up new posts when the refresh button is pressed or the app is reopened.
  document.querySelector("#refreshButton")?.addEventListener("click", loadNews);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - lastNewsLoad > 5 * 60000) loadNews();
  });

  window.addEventListener("hashchange", () => {
    const tab = tabFromHash();
    if (tab) {
      native.haptic();
      // Highlight the tab straight away, then draw it, so there's no dead tap.
      document.querySelectorAll(`[data-tab="${tab}"]`).forEach((link) => link.classList.add("is-active"));
      app.afterPaint(() => showTab(tab));
    }
  });

  ui.tabs.addEventListener("click", (event) => {
    const link = event.target.closest("[data-tab]");
    if (link && link.dataset.tab === current) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  document.querySelector(".wordmark")?.setAttribute("href", "#discover");

  document.querySelector("main").addEventListener("click", (event) => {
    const open = event.target.closest(".feed-open");
    if (open) return app.openEventDetail(open.dataset.eventId);
    const save = event.target.closest(".feed-save");
    if (save) {
      app.toggleSaved(save.dataset.saveId).then(() => {
        if (current === "saved") return renderSaved();
        const event = app.findEvent(save.dataset.saveId);
        const saved = Boolean(event && app.isSaved(event));
        save.classList.toggle("is-saved", saved);
        save.setAttribute("aria-pressed", String(saved));
      });
      return;
    }
    const searchChip = event.target.closest("[data-search]");
    if (searchChip) {
      ui.searchInput.value = searchChip.dataset.search;
      renderSearch();
      return;
    }
    const chip = event.target.closest("[data-news]");
    if (chip) {
      newsFilter = chip.dataset.news;
      renderNews();
    }
  });

  // Re-draw lists when events reload or someone signs in or out.
  const previousLoaded = app.hooks.eventsLoaded;
  app.hooks.eventsLoaded = () => {
    previousLoaded();
    renderCurrent();
  };
  // Keep every heart for an event in step, wherever it was saved from.
  document.addEventListener("vibe:saved", (event) => {
    if (current === "saved") return renderSaved();
    const found = app.findEvent(event.detail.id);
    const saved = Boolean(found && app.isSaved(found));
    document.querySelectorAll(`.feed-save[data-save-id="${CSS.escape(event.detail.id)}"]`).forEach((button) => {
      button.classList.toggle("is-saved", saved);
      button.setAttribute("aria-pressed", String(saved));
      button.setAttribute("aria-label", saved ? "Remove from saved" : "Save event");
    });
  });
  document.addEventListener("vibe:auth", () => { if (current === "following" || current === "saved") renderCurrent(); });
  document.addEventListener("vibe:following-changed", () => { if (current === "following") renderFollowing(); });

  window.VibeViews = { showTab, current: () => current, feedCard, groupedFeed, emptyFeed, sectionHead, upcoming };

  showTab(tabFromHash() || "discover", { scroll: false });
  // A #map link would otherwise jump to the map element under the tab bar.
  window.scrollTo(0, 0);
  loadNews();
})();
