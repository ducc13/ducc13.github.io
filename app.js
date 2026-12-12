const GITHUB_USER = "ducc13";

// Curated fallback descriptions used only when a repository has no GitHub description yet.
const FALLBACK_DESCRIPTIONS = {
  Seegnal:
    "Client-side interactive Signals & Systems learning lab with live expression plotting, parameter sliders, and Dirac impulse rendering.",
  "debris-sim":
    "Real-time physics-based orbital debris and satellite collision simulator built in Unity (C#) and compiled for WebGL.",
  mcp:
    "ECE 201 Microcontroller Programming lecture slides, ATmega328 architecture notes, and problem solutions.",
  "github-slideshow":
    "A robot-powered GitHub Learning Lab training repository.",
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
  public_repos: 4,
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
    name: "mcp",
    html_url: "https://github.com/ducc13/mcp",
    homepage: "",
    description: null,
    language: null,
    stargazers_count: 0,
    forks_count: 0,
    pushed_at: "2026-12-03T06:43:05Z",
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
  {
    name: "github-slideshow",
    html_url: "https://github.com/ducc13/github-slideshow",
    homepage: "https://lab.github.com/githubtraining/introduction-to-github",
    description: "A robot powered training repository :robot:",
    language: "HTML",
    stargazers_count: 0,
    forks_count: 0,
    pushed_at: "2026-09-01T05:42:58Z",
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

  const visibleRepos = repos.filter((r) => r.name.toLowerCase() !== "ducc13.github.io");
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
    .filter((repo) => repo.name.toLowerCase() !== "ducc13.github.io")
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
}

initTheme();
bindEvents();
renderProfile(SNAPSHOT_PROFILE, SNAPSHOT_REPOS);
renderRepos();
syncWithGitHub();
