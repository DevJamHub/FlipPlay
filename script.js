// ===== Konfigurasi API =====
// Endpoint AniList GraphQL API (data diambil dengan request POST berisi query)
const API_URL = "https://graphql.anilist.co";

// ===== Elemen DOM =====
const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const auraList = document.querySelector("#aura-list");
const auraHint = document.querySelector("#aura-hint");
const resultInfo = document.querySelector("#result-info");
const mediaGrid = document.querySelector("#media-grid");
const errorBox = document.querySelector("#error-box");
const errorText = document.querySelector("#error-text");
const retryButton = document.querySelector("#retry-button");
const emptyState = document.querySelector("#empty-state");
const resetButton = document.querySelector("#reset-button");

// ===== State =====
let allAnime = []; // semua data dari API (tidak pernah diubah oleh filter)
let keyword = ""; // kata kunci Unified Search
let activeAuraId = "all"; // aura yang sedang dipilih
let status = "loading"; // "loading" | "error" | "success"

// Cek apakah anime punya salah satu genre/tema yang dicari
const hasGenre = (anime, genreNames) => {
  const animeGenres = [...anime.genres, ...anime.themes].map((genre) => genre.name);
  return genreNames.some((name) => animeGenres.includes(name));
};

// ===== Daftar Aura =====
// Setiap aura punya fungsi "match" untuk menentukan anime mana yang masuk subset aura tersebut
const auras = [
  {
    id: "all",
    icon: "✦",
    label: "Semua Vibe",
    description: "Menampilkan semua anime populer tanpa filter aura.",
    match: () => true,
  },
  {
    id: "high-energy",
    icon: "⚡",
    label: "High Energy",
    description: "Penuh aksi dan adrenalin: genre Action, Adventure, atau Sports.",
    match: (anime) => hasGenre(anime, ["Action", "Adventure", "Sports"]),
  },
  {
    id: "melancholy",
    icon: "🌧️",
    label: "Melancholy",
    description: "Cerita yang menyentuh hati: genre Drama, Romance, atau tema Psychological.",
    match: (anime) => hasGenre(anime, ["Drama", "Romance", "Psychological"]),
  },
  {
    id: "binge-mode",
    icon: "🍿",
    label: "Binge Mode",
    description: "Seri panjang untuk maraton: 24 episode atau lebih.",
    match: (anime) => anime.episodes >= 24,
  },
  {
    id: "cozy-night",
    icon: "☕",
    label: "Cozy Night",
    description: "Santai dan ringan: genre Comedy atau Slice of Life.",
    match: (anime) => hasGenre(anime, ["Comedy", "Slice of Life"]),
  },
];

// Mengamankan teks sebelum dimasukkan ke innerHTML (misalnya judul yang mengandung tanda kutip)
const escapeHTML = (text) =>
  String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// ===== Render Tombol Aura =====
const renderAuraButtons = () => {
  auraList.innerHTML = auras
    .map((aura) => {
      const isActive = aura.id === activeAuraId;
      const activeClass = isActive
        ? "border-ink bg-ink text-white"
        : "border-slate-300 bg-white text-slate-700 hover:border-coral hover:text-coral";

      return `
        <button type="button" data-aura="${aura.id}" aria-pressed="${isActive}"
          class="rounded-lg border px-4 py-2 text-sm font-bold transition ${activeClass}">
          <span aria-hidden="true">${aura.icon}</span> ${aura.label}
        </button>
      `;
    })
    .join("");

  const activeAura = auras.find((aura) => aura.id === activeAuraId);
  auraHint.textContent = activeAura.description;
};

// ===== Template Card =====
const createAnimeCard = (anime) => {
  const title = escapeHTML(anime.title_english ?? anime.title);
  const image = anime.images.jpg.large_image_url ?? anime.images.jpg.image_url;
  const score = anime.score ? anime.score.toFixed(2) : "N/A";
  const year = anime.year ?? anime.aired?.prop?.from?.year ?? "-";
  const episodes = anime.episodes ? `${anime.episodes} eps` : "Ongoing";

  const genreTags = anime.genres
    .slice(0, 2)
    .map((genre) => `<span class="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">${genre.name}</span>`)
    .join("");

  return `
    <article class="group overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-panel">
      <a href="${anime.url}" target="_blank" rel="noopener noreferrer" class="block h-full">
        <div class="relative aspect-[3/4] overflow-hidden bg-slate-200">
          <img src="${image}" alt="Poster ${title}" loading="lazy"
            class="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
          <span class="absolute left-2 top-2 rounded-md bg-ink/85 px-2 py-1 text-xs font-bold text-amberglow">★ ${score}</span>
          <span class="absolute right-2 top-2 rounded-md bg-white/90 px-2 py-1 text-xs font-bold text-ink">${anime.type ?? "Anime"}</span>
        </div>
        <div class="p-3 sm:p-4">
          <h3 class="line-clamp-2 font-black leading-snug">${title}</h3>
          <p class="mt-1 text-xs text-slate-500">${year} · ${episodes}</p>
          <div class="mt-3 flex flex-wrap gap-1.5">${genreTags}</div>
        </div>
      </a>
    </article>
  `;
};

// ===== Render Grid & Info Hasil =====
const renderAnime = (animeList) => {
  if (animeList.length === 0) {
    mediaGrid.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  mediaGrid.innerHTML = animeList.map(createAnimeCard).join("");
};

const renderResultInfo = (animeList, activeAura) => {
  // Hitung rata-rata skor dari anime yang sedang tampil
  const scoredAnime = animeList.filter((anime) => anime.score);
  const totalScore = scoredAnime.reduce((total, anime) => total + anime.score, 0);
  const averageScore = scoredAnime.length > 0 ? (totalScore / scoredAnime.length).toFixed(2) : "-";

  const keywordText = keyword ? ` untuk "<strong>${escapeHTML(keyword)}</strong>"` : "";

  resultInfo.innerHTML = `
    <span>Menampilkan <strong>${animeList.length}</strong> dari ${allAnime.length} judul${keywordText}</span>
    <span class="rounded-md bg-white px-2 py-1 text-xs font-bold">${activeAura.icon} ${activeAura.label}</span>
    <span class="rounded-md bg-white px-2 py-1 text-xs font-bold">★ Rata-rata ${averageScore}</span>
  `;
};

// ===== Filter: Unified Search + Aura =====
// Selalu memfilter dari allAnime, sehingga data asli tidak hilang saat filter diganti
const applyFilters = () => {
  if (status !== "success") return; // jangan render saat masih loading / error

  const activeAura = auras.find((aura) => aura.id === activeAuraId);

  const filteredAnime = allAnime
    .filter((anime) => activeAura.match(anime))
    .filter((anime) => {
      const titles = `${anime.title} ${anime.title_english ?? ""}`.toLowerCase();
      return titles.includes(keyword);
    });

  renderAnime(filteredAnime);
  renderResultInfo(filteredAnime, activeAura);
};

// ===== Loading State =====
const showLoading = () => {
  errorBox.classList.add("hidden");
  emptyState.classList.add("hidden");

  resultInfo.innerHTML = `
    <span class="h-4 w-4 animate-spin rounded-full border-2 border-coral border-t-transparent"></span>
    <span>Memuat data anime dari AniList...</span>
  `;

  // Skeleton card sebagai placeholder selama data diambil
  mediaGrid.innerHTML = Array.from({ length: 10 })
    .map(
      () => `
        <div class="animate-pulse overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div class="aspect-[3/4] bg-slate-200"></div>
          <div class="space-y-2 p-4">
            <div class="h-4 w-4/5 rounded bg-slate-200"></div>
            <div class="h-3 w-1/2 rounded bg-slate-200"></div>
          </div>
        </div>
      `
    )
    .join("");
};

// ===== Error Message =====
const showError = (message) => {
  mediaGrid.innerHTML = "";
  resultInfo.innerHTML = "";
  errorText.textContent = message;
  errorBox.classList.remove("hidden");
};

// ===== Fetch Data dari AniList GraphQL API =====

const getAnime = async () => {
  status = "loading";
  showLoading();

  const query = `
    query {
      Page(page: 1, perPage: 25) {
        media(
          type: ANIME
          sort: POPULARITY_DESC
          isAdult: false
        ) {
          id
          title {
            romaji
            english
          }
          coverImage {
            large
            medium
          }
          averageScore
          episodes
          seasonYear
          format
          genres
          siteUrl
        }
      }
    }
  `;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      throw new Error(
        `API merespons dengan status ${response.status}`
      );
    }

    const result = await response.json();

    if (result.errors?.length) {
      throw new Error(result.errors[0].message);
    }

    allAnime = result.data.Page.media.map((item) => ({
      title: item.title.romaji || item.title.english || "Unknown",
      title_english: item.title.english,
      images: {
        jpg: {
          large_image_url: item.coverImage.large,
          image_url: item.coverImage.medium,
        },
      },
      score: item.averageScore
        ? item.averageScore / 10
        : null,
      year: item.seasonYear,
      episodes: item.episodes,
      genres: item.genres.map((name) => ({ name })),
      themes: [],
      type: item.format,
      url: item.siteUrl,
    }));

    status = "success";
    applyFilters();
  } catch (error) {
    status = "error";
    console.error("Gagal mengambil data AniList:", error);

    showError(
      `Gagal memuat anime: ${error.message}. Periksa koneksi atau coba lagi.`
    );
  }
};

// ===== Event Handling =====

// 1. input: filter card secara real-time setiap user mengetik
searchInput.addEventListener("input", (event) => {
  keyword = event.target.value.trim().toLowerCase();
  applyFilters();
});

// 2. submit: cegah halaman reload saat user menekan Enter di kolom pencarian
searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
});

// 3. click: pilih aura (event delegation pada container tombol aura)
auraList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-aura]");
  if (!button) return;

  activeAuraId = button.dataset.aura;
  renderAuraButtons();
  applyFilters();
});

// 4. click: ambil ulang data saat terjadi error
retryButton.addEventListener("click", getAnime);

// 5. click: reset pencarian dan aura saat hasil kosong
resetButton.addEventListener("click", () => {
  keyword = "";
  searchInput.value = "";
  activeAuraId = "all";
  renderAuraButtons();
  applyFilters();
});

// ===== Jalankan saat halaman dibuka =====
renderAuraButtons();
getAnime();
