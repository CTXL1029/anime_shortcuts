(() => {
  const PLAYER_ORIGINS = [
    "https://abyssplayer.com",
    "https://mobomark2021.com",
  ];
  const PROBE_TIMEOUT_MS = 4000;
  const STORAGE_KEY = "player:lastWorkingOrigin";

  const isSecureContextOk = () => {
    const isHttps = location.protocol === "https:";
    const isFile = location.protocol === "file:";
    const isLocalhost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(
      location.host,
    );
    return isHttps || isFile || isLocalhost;
  };

  const getContainer = () => document.getElementById("playerContainer");

  const showMessage = (text) => {
    const container = getContainer();
    if (!container) return;
    const el = document.createElement("div");
    el.className = "player-status";
    el.textContent = text;
    container.replaceChildren(el);
  };

  const showPlayer = (origin) => {
    const container = getContainer();
    if (!container) return;
    const iframe = document.createElement("iframe");
    iframe.src = origin + "/" + location.search;
    iframe.allowFullscreen = true;
    iframe.style.cssText = "width:100%;height:100%;border:0;display:block;";
    container.replaceChildren(iframe);
  };

  const isOriginReachable = async (origin) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    try {
      await fetch(origin + "/", {
        method: "HEAD",
        mode: "no-cors",
        cache: "no-store",
        signal: controller.signal,
      });
      return true;
    } catch (error) {
      console.warn("[player-embed] origin unreachable:", origin, error.message);
      return false;
    } finally {
      clearTimeout(timer);
    }
  };

  const readLastWorkingOrigin = () => {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (_) {
      return null;
    }
  };

  const saveLastWorkingOrigin = (origin) => {
    try {
      localStorage.setItem(STORAGE_KEY, origin);
    } catch (_) {}
  };

  const getOriginsInPriorityOrder = () => {
    const last = readLastWorkingOrigin();
    if (!last || !PLAYER_ORIGINS.includes(last)) return PLAYER_ORIGINS;
    return [last, ...PLAYER_ORIGINS.filter((origin) => origin !== last)];
  };

  const findWorkingOrigin = async () => {
    for (const origin of getOriginsInPriorityOrder()) {
      if (await isOriginReachable(origin)) return origin;
    }
    return null;
  };

  const init = async () => {
    if (!isSecureContextOk()) {
      showMessage("Player chỉ hoạt động trên giao thức HTTPS (SSL).");
      return;
    }

    const slug = new URLSearchParams(location.search).get("v");
    if (!slug) {
      showMessage("Vui lòng thêm tham số ?v=ID trên đường dẫn.");
      return;
    }

    showMessage("Đang kết nối tới player...");
    const origin = await findWorkingOrigin();
    if (!origin) {
      showMessage("Player hiện không khả dụng. Vui lòng thử lại sau.");
      return;
    }

    saveLastWorkingOrigin(origin);
    showPlayer(origin);
  };

  if (document.readyState === "loading") {
    window.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
