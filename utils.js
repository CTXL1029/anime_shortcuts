function stripHtml(html) {
  if (!html) return "";
  return String(html)
    .replace(/<[^>]*>?/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getCopyNameAfterPipe(copyText, fallbackTitle = "") {
  const source = copyText ? String(copyText) : String(fallbackTitle || "");
  const pipeIndex = source.indexOf("|");
  if (pipeIndex !== -1) {
    return source.slice(pipeIndex + 1).trim();
  }
  return source.trim();
}

function slugify(text) {
  if (!text) return "";
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getAnimeSlug(anime) {
  if (!anime) return "";
  const afterPipe = getCopyNameAfterPipe(anime.copyText, stripHtml(anime.title));
  const slug = slugify(afterPipe);
  return slug || String(anime.id || "");
}

function findAnimeByParam(animes, param) {
  if (!param || !Array.isArray(animes)) return null;
  const trimmed = String(param).trim();
  const normalizedSlug = slugify(trimmed);

  return (
    animes.find((a) => getAnimeSlug(a) === trimmed) ||
    animes.find((a) => normalizedSlug && getAnimeSlug(a) === normalizedSlug) ||
    animes.find((a) => String(a.id) === trimmed) ||
    null
  );
}

function extractVideoId(input) {
  if (!input) return "";
  const trimmed = String(input).trim();
  try {
    if (trimmed.includes("?") || trimmed.startsWith("http")) {
      const parsed = new URL(trimmed, window.location.origin);
      const v = parsed.searchParams.get("v");
      if (v) return v.trim();
    }
  } catch (e) {
    const match = trimmed.match(/[?&]v=([^&#]+)/);
    if (match && match[1]) return decodeURIComponent(match[1]).trim();
  }
  return trimmed;
}

function formatEpisodeNumber(ep) {
  const raw = String(ep ?? "").trim();
  if (!raw) return "";
  if (/^\d+(\.\d+)?$/.test(raw)) return `Tập ${raw}`;
  return raw;
}

function formatEpisodeLabel(epObj) {
  if (!epObj) return "";
  const numPart = formatEpisodeNumber(epObj.ep);
  const titlePart = String(epObj.title || "").trim();
  if (numPart && titlePart) return `${numPart} - ${titlePart}`;
  return numPart || titlePart || "";
}

function compareEpisodes(a, b) {
  const aStr = String(a?.ep ?? "").trim();
  const bStr = String(b?.ep ?? "").trim();
  const aIsNum = /^\d+(\.\d+)?$/.test(aStr);
  const bIsNum = /^\d+(\.\d+)?$/.test(bStr);

  if (aIsNum && bIsNum) {
    return parseFloat(aStr) - parseFloat(bStr);
  }
  if (aIsNum) return -1;
  if (bIsNum) return 1;
  return aStr.localeCompare(bStr, "vi", { numeric: true });
}

function getEpisodesEntryForAnime(episodesData, anime) {
  if (!episodesData || typeof episodesData !== "object" || !anime) {
    return { key: getAnimeSlug(anime), episodes: [] };
  }
  const slug = getAnimeSlug(anime);
  if (episodesData[slug]) {
    const entry = episodesData[slug];
    return {
      key: slug,
      episodes: Array.isArray(entry)
        ? entry
        : Array.isArray(entry.episodes)
          ? entry.episodes
          : [],
    };
  }
  for (const [key, entry] of Object.entries(episodesData)) {
    if (
      entry &&
      !Array.isArray(entry) &&
      anime.id !== undefined &&
      String(entry.animeId) === String(anime.id)
    ) {
      return {
        key,
        episodes: Array.isArray(entry.episodes) ? entry.episodes : [],
      };
    }
  }
  return { key: slug, episodes: [] };
}

function findEpisodeByVideoId(episodesData, animes, videoId) {
  if (!videoId || !episodesData || typeof episodesData !== "object") return null;
  const targetId = String(videoId).trim();

  for (const [slug, entry] of Object.entries(episodesData)) {
    const epList = Array.isArray(entry)
      ? entry
      : Array.isArray(entry?.episodes)
        ? entry.episodes
        : [];
    const foundEp = epList.find(
      (item) => String(item?.videoId || "").trim() === targetId,
    );
    if (foundEp) {
      let anime = null;
      if (Array.isArray(animes)) {
        anime =
          animes.find((a) => getAnimeSlug(a) === slug) ||
          (entry && !Array.isArray(entry) && entry.animeId !== undefined
            ? animes.find((a) => String(a.id) === String(entry.animeId))
            : null);
      }
      const animeTitle = anime
        ? stripHtml(anime.title)
        : stripHtml(entry?.title || slug);
      return {
        slug: anime ? getAnimeSlug(anime) : slug,
        animeTitle,
        episode: foundEp,
      };
    }
  }
  return null;
}
