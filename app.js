const GITHUB_USER = "ducc13";

const HIDDEN_REPOS = new Set(["ducc13.github.io", "mcp", "github-slideshow"]);

// Curated fallback descriptions used only when a repository has no GitHub description yet.
const FALLBACK_DESCRIPTIONS = {
  Seegnal:
    "Client-side interactive Signals & Systems learning lab with live expression plotting, parameter sliders, and Dirac impulse rendering.",
  "debris-sim":
    "Real-time physics-based orbital debris and satellite collision simulator built in Unity (C#) and compiled for WebGL.",
};

const LANGUAGE_COLORS = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Python: "#3572A5",
  "C#": "#178600",
  C: "#555555",
  "C++": "#f34b7d",
  Rust: "#dea584",
  Go: "#00ADD8",
  Shell: "#89e051",
};

// Initial snapshot so the page renders immediately before GitHub API responds (or if rate-limited).
const SNAPSHOT_PROFILE = {
  name: "ducc",
  login: "ducc13",
  avatar_url: "https://avatars.githubusercontent.com/u/86408627?v=4",
  bio: null,
  public_repos: 2,
  followers: 5,
};

const SNAPSHOT_REPOS = [
  {
    name: "Seegnal",
    html_url: "https://github.com/ducc13/Seegnal",
    homepage: "https://ducc13.github.io/Seegnal/",
    description: null,
    language: "JavaScript",
    stargazers_count: 0,
    forks_count: 0,
    pushed_at: "2026-12-05T06:01:48Z",
    fork: false,
  },
  {
    name: "debris-sim",
    html_url: "https://github.com/ducc13/debris-sim",
    homepage: "https://ducc13.github.io/debris-sim/",
    description: null,
    language: "HTML",
    stargazers_count: 0,
    forks_count: 0,
    pushed_at: "2026-10-27T05:53:52Z",
    fork: false,
  },
];

const state = {
  repos: SNAPSHOT_REPOS,
  filter: "all",
  query: "",
};

const els = {
  themeToggle: document.getElementById("themeToggle"),
  avatarImg: document.getElementById("avatarImg"),
  profileName: document.getElementById("profile-name"),
  profileBio: document.getElementById("profileBio"),
  repoCount: document.getElementById("repoCount"),
  demoCount: document.getElementById("demoCount"),
  followerCount: document.getElementById("followerCount"),
  syncStatus: document.getElementById("syncStatus"),
  syncText: document.getElementById("syncText"),
  repoGrid: document.getElementById("repoGrid"),
  emptyState: document.getElementById("emptyState"),
  searchInput: document.getElementById("searchInput"),
  filterPills: document.querySelectorAll(".pill[data-filter]"),
  activitySection: document.getElementById("activitySection"),
  activityCard: document.getElementById("activityCard"),
  activityRange: document.getElementById("activityRange"),
  activityCount: document.getElementById("activityCount"),
  activityNote: document.getElementById("activityNote"),
  heatmapMonths: document.getElementById("heatmapMonths"),
  heatmapGrid: document.getElementById("heatmapGrid"),
  contribTooltip: document.getElementById("contribTooltip"),
};

function initTheme() {
  const saved = localStorage.getItem("theme");
  const preferred =
    saved ||
    (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  document.documentElement.setAttribute("data-theme", preferred);

  els.themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });
}

function formatDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}

function cleanDescription(repo) {
  const raw = repo.description?.trim();
  if (raw) {
    return raw.replace(/:robot:/g, "🤖");
  }
  return FALLBACK_DESCRIPTIONS[repo.name] || "Public repository on GitHub.";
}

function hasLiveDemo(repo) {
  return Boolean(repo.homepage && repo.homepage.includes("ducc13.github.io"));
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function renderProfile(profile, repos) {
  if (profile.name) {
    els.profileName.textContent = profile.name;
  }
  if (profile.avatar_url) {
    els.avatarImg.src = profile.avatar_url;
  }
  if (profile.bio) {
    els.profileBio.textContent = profile.bio;
  }

  const visibleRepos = repos.filter((r) => !HIDDEN_REPOS.has(r.name.toLowerCase()));
  const demoTotal = visibleRepos.filter(hasLiveDemo).length;

  els.repoCount.textContent = String(visibleRepos.length);
  els.demoCount.textContent = String(demoTotal);
  if (typeof profile.followers === "number") {
    els.followerCount.textContent = String(profile.followers);
  }
}

function renderRepos() {
  const query = state.query.trim().toLowerCase();

  const filtered = state.repos
    .filter((repo) => !HIDDEN_REPOS.has(repo.name.toLowerCase()))
    .filter((repo) => {
      if (state.filter === "demos" && !hasLiveDemo(repo)) {
        return false;
      }
      if (!query) return true;
      const desc = cleanDescription(repo).toLowerCase();
      const lang = (repo.language || "").toLowerCase();
      return (
        repo.name.toLowerCase().includes(query) ||
        desc.includes(query) ||
        lang.includes(query)
      );
    });

  if (filtered.length === 0) {
    els.repoGrid.innerHTML = "";
    els.emptyState.hidden = false;
    return;
  }

  els.emptyState.hidden = true;
  els.repoGrid.innerHTML = filtered
    .map((repo) => {
      const name = escapeHtml(repo.name);
      const url = escapeHtml(repo.html_url);
      const desc = escapeHtml(cleanDescription(repo));
      const lang = repo.language ? escapeHtml(repo.language) : null;
      const langColor = LANGUAGE_COLORS[repo.language] || "#8b949e";
      const updated = formatDate(repo.pushed_at || repo.updated_at);
      const demo = hasLiveDemo(repo)
        ? `<a class="demo-btn" href="${escapeHtml(repo.homepage)}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>`
        : "";

      const stars =
        repo.stargazers_count > 0
          ? `<span class="metric" title="Stars">★ ${repo.stargazers_count}</span>`
          : "";

      const forks =
        repo.forks_count > 0
          ? `<span class="metric" title="Forks">⑂ ${repo.forks_count}</span>`
          : "";

      const langHtml = lang
        ? `<span class="lang-tag"><span class="lang-dot" style="background:${langColor}"></span>${lang}</span>`
        : `<span class="lang-tag">Docs / Notes</span>`;

      return `
        <article class="repo-card">
          <div>
            <div class="repo-head">
              <h3 class="repo-title">
                <a href="${url}" target="_blank" rel="noopener noreferrer">${name}</a>
              </h3>
              <div class="repo-badges">${demo}</div>
            </div>
            <p class="repo-desc">${desc}</p>
          </div>
          <div class="repo-footer">
            <div class="repo-meta-left">
              ${langHtml}
              ${stars}
              ${forks}
            </div>
            <span class="repo-updated">Updated ${updated}</span>
          </div>
        </article>
      `;
    })
    .join("");
}

async function syncWithGitHub() {
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USER}`),
      fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=100`),
    ]);

    if (!userRes.ok || !reposRes.ok) {
      throw new Error("GitHub API returned non-200");
    }

    const [profile, repos] = await Promise.all([userRes.json(), reposRes.json()]);
    state.repos = repos;
    renderProfile(profile, repos);
    renderRepos();

    els.syncStatus.classList.remove("offline");
    els.syncText.textContent = "Live";
  } catch {
    els.syncStatus.classList.add("offline");
    els.syncText.textContent = "Snapshot";
  }
}

const MIN_CONTRIB_WEEKS = 20;

function groupDaysIntoWeeks(days) {
  if (!days || days.length === 0) return [];
  const weeks = [];
  let currentWeek = new Array(7).fill(null);

  for (const day of days) {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (weekday === 0 && currentWeek.some(Boolean)) {
      weeks.push(currentWeek);
      currentWeek = new Array(7).fill(null);
    }
    currentWeek[weekday] = day;
  }
  if (currentWeek.some(Boolean)) {
    weeks.push(currentWeek);
  }
  return weeks;
}

function selectDynamicWeeks(weeks) {
  const firstActiveIdx = weeks.findIndex((week) =>
    week.some((day) => day && day.count > 0)
  );
  const minStartIdx = Math.max(0, weeks.length - MIN_CONTRIB_WEEKS);
  const startIdx = firstActiveIdx === -1 ? minStartIdx : Math.min(firstActiveIdx, minStartIdx);
  return weeks.slice(startIdx);
}

function formatDayLabel(day) {
  const date = new Date(`${day.date}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  if (day.count === 0) return `No contributions on ${date}`;
  return `${day.count} contribution${day.count === 1 ? "" : "s"} on ${date}`;
}

function formatRangeLabel(displayedWeeks) {
  const flat = displayedWeeks.flat().filter(Boolean);
  if (flat.length === 0) return "";
  const first = new Date(`${flat[0].date}T00:00:00Z`);
  const last = new Date(`${flat[flat.length - 1].date}T00:00:00Z`);
  const sameYear = first.getUTCFullYear() === last.getUTCFullYear();
  const startMonth = first.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  const endMonth = last.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  return sameYear
    ? `${startMonth} – ${endMonth} ${last.getUTCFullYear()}`
    : `${startMonth} ${first.getUTCFullYear()} – ${endMonth} ${last.getUTCFullYear()}`;
}

function showTooltip(cell) {
  const label = cell.dataset.tooltip;
  if (!label) return;
  const rect = cell.getBoundingClientRect();
  els.contribTooltip.textContent = label;
  els.contribTooltip.style.left = `${rect.left + rect.width / 2}px`;
  els.contribTooltip.style.top = `${rect.top - 8}px`;
  els.contribTooltip.hidden = false;

  const tipRect = els.contribTooltip.getBoundingClientRect();
  const pad = 12;
  const minCenter = pad + tipRect.width / 2;
  const maxCenter = window.innerWidth - pad - tipRect.width / 2;
  const clamped = Math.min(Math.max(rect.left + rect.width / 2, minCenter), maxCenter);
  els.contribTooltip.style.left = `${clamped}px`;
}

function hideTooltip() {
  els.contribTooltip.hidden = true;
}

function renderContributions(data) {
  const allWeeks = groupDaysIntoWeeks(data?.days);
  if (allWeeks.length === 0) return;

  const displayedWeeks = selectDynamicWeeks(allWeeks);
  const weekCount = displayedWeeks.length;
  const isWide = weekCount > 38;
  const cellSize = weekCount > 44 ? 12 : weekCount > 32 ? 13 : 14;

  els.activityCard.classList.toggle("activity-card--wide", isWide);
  els.activityCard.style.setProperty("--weeks", String(weekCount));
  els.activityCard.style.setProperty("--cell-size", `${cellSize}px`);

  const visibleTotal = displayedWeeks
    .flat()
    .reduce((sum, day) => sum + (day ? day.count : 0), 0);
  const activeDays = displayedWeeks
    .flat()
    .filter((day) => day && day.count > 0).length;

  const rangeText = formatRangeLabel(displayedWeeks);
  els.activityCount.textContent = String(visibleTotal);
  els.activityRange.textContent = `${weekCount} weeks`;
  els.activityNote.textContent =
    weekCount < allWeeks.length
      ? `${rangeText} · ${activeDays} active days`
      : `${rangeText} · full 52-week view`;

  // Render month labels aligned to week columns
  const monthCols = [];
  let prevMonth = -1;
  displayedWeeks.forEach((week, colIdx) => {
    const firstDay = week.find(Boolean);
    if (!firstDay) return;
    const month = new Date(`${firstDay.date}T00:00:00Z`).getUTCMonth();
    if (month !== prevMonth) {
      monthCols.push({
        colIdx,
        label: new Date(`${firstDay.date}T00:00:00Z`).toLocaleDateString("en-US", {
          month: "short",
          timeZone: "UTC",
        }),
      });
      prevMonth = month;
    }
  });

  // Avoid label collision if the first visible week is the end of a month
  if (monthCols.length >= 2 && monthCols[1].colIdx - monthCols[0].colIdx < 3) {
    monthCols.shift();
  }

  const labelByCol = new Map(monthCols.map((m) => [m.colIdx, m.label]));
  els.heatmapMonths.innerHTML = displayedWeeks
    .map((_, colIdx) => `<span>${labelByCol.get(colIdx) || ""}</span>`)
    .join("");

  // Render 7xN grid in column-major order (Sun..Sat)
  const cellsHtml = [];
  for (const week of displayedWeeks) {
    for (const day of week) {
      if (!day) {
        cellsHtml.push(`<span class="contrib-cell contrib-cell--empty" aria-hidden="true"></span>`);
      } else {
        const tooltip = escapeHtml(formatDayLabel(day));
        cellsHtml.push(
          `<span class="contrib-cell" tabindex="0" role="gridcell" data-level="${day.level}" data-tooltip="${tooltip}" aria-label="${tooltip}"></span>`
        );
      }
    }
  }
  els.heatmapGrid.innerHTML = cellsHtml.join("");

  els.activitySection.hidden = false;
}

async function loadContributions() {
  try {
    const res = await fetch(`contributions.json?t=${Date.now()}`);
    if (!res.ok) return;
    const data = await res.json();
    renderContributions(data);
  } catch {
    // Keep section hidden if contributions.json is unavailable.
  }
}

function bindEvents() {
  els.filterPills.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filter = btn.dataset.filter;
      els.filterPills.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      renderRepos();
    });
  });

  els.searchInput.addEventListener("input", (event) => {
    state.query = event.target.value;
    renderRepos();
  });

  document.addEventListener("keydown", (event) => {
    if (
      event.key === "/" &&
      document.activeElement !== els.searchInput &&
      !event.metaKey &&
      !event.ctrlKey
    ) {
      event.preventDefault();
      els.searchInput.focus();
    }
  });

  els.heatmapGrid.addEventListener("mouseover", (event) => {
    const cell = event.target.closest(".contrib-cell[data-tooltip]");
    if (cell) showTooltip(cell);
  });

  els.heatmapGrid.addEventListener("mouseout", (event) => {
    if (!event.relatedTarget || !els.heatmapGrid.contains(event.relatedTarget)) {
      hideTooltip();
    }
  });

  els.heatmapGrid.addEventListener("focusin", (event) => {
    const cell = event.target.closest(".contrib-cell[data-tooltip]");
    if (cell) showTooltip(cell);
  });

  els.heatmapGrid.addEventListener("focusout", hideTooltip);
  window.addEventListener("scroll", hideTooltip, { passive: true });
}

initTheme();
bindEvents();
renderProfile(SNAPSHOT_PROFILE, SNAPSHOT_REPOS);
renderRepos();
syncWithGitHub();
loadContributions();
