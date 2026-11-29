
// SOH Digs - Continuous Rolling Advertising System

async function loadAdvertisingBanners(db) {

  const section = document.getElementById("sohAdvertising");

  if (!section) return;

  section.hidden = true;

  const now = new Date().toISOString();

  const { data: banners, error } = await db
    .from("advertising_banners")
    .select("id, title, image_url, link_url, display_order")
    .eq("active", true)
    .or(`start_date.is.null,start_date.lte.${now}`)
    .or(`end_date.is.null,end_date.gt.${now}`)
    .order("display_order", { ascending: true })
    .order("id", { ascending: true });

  if (error) {
    console.error("Unable to load advertising banners:", error);
    return;
  }

  if (!banners || banners.length === 0) return;

  function safeUrl(value) {

    if (!value) return null;

    try {

      const url = new URL(value);

      if (
        url.protocol === "https:" ||
        url.protocol === "http:"
      ) {
        return url.href;
      }

    } catch (error) {
      return null;
    }

    return null;

  }

  const validBanners = banners.filter(
    banner => safeUrl(banner.image_url)
  );

  if (!validBanners.length) return;

  section.innerHTML = `
    <div class="soh-ad-label">
      Advertisement
    </div>

    <div class="soh-ad-viewport">
      <div class="soh-ad-track"></div>
    </div>

    <div class="soh-ad-controls">
      <button class="soh-ad-pause" type="button">
        Pause adverts
      </button>
    </div>
  `;

  const viewport = section.querySelector(".soh-ad-viewport");
  const track = section.querySelector(".soh-ad-track");
  const pauseButton = section.querySelector(".soh-ad-pause");

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  let paused = false;

  function createSlide(banner, duplicate = false) {

    const slide = document.createElement("div");
    slide.className = "soh-ad-slide";

    const image = document.createElement("img");

    image.src = safeUrl(banner.image_url);
    image.alt = banner.title || "Advertisement";
    image.draggable = false;

    const linkUrl = safeUrl(banner.link_url);

    if (linkUrl) {

      const link = document.createElement("a");

      link.href = linkUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      if (duplicate) {
        link.tabIndex = -1;
      }

      link.appendChild(image);
      slide.appendChild(link);

    } else {

      slide.appendChild(image);

    }

    if (duplicate) {
      slide.setAttribute("aria-hidden", "true");
    }

    return slide;

  }

  function buildBanner() {

    track.replaceChildren();

    track.style.animation = "none";

    const firstGroup = document.createElement("div");

    firstGroup.className = "soh-ad-group";

    validBanners.forEach(banner => {
      firstGroup.appendChild(createSlide(banner));
    });

    track.appendChild(firstGroup);

    if (reducedMotion.matches) {

      pauseButton.hidden = true;
      return;

    }

    pauseButton.hidden = false;

    // Repeat adverts until the strip fills the screen.

    const originalWidth = firstGroup.offsetWidth;

    if (!originalWidth) return;

    const repeatCount = Math.max(
      1,
      Math.ceil(viewport.clientWidth / originalWidth) + 1
    );

    for (let i = 1; i < repeatCount; i++) {

      validBanners.forEach(banner => {
        firstGroup.appendChild(createSlide(banner, true));
      });

    }

    // Duplicate the entire strip for seamless looping.

    const secondGroup = firstGroup.cloneNode(true);

    secondGroup.setAttribute("aria-hidden", "true");

    secondGroup.querySelectorAll("a").forEach(link => {
      link.tabIndex = -1;
    });

    track.appendChild(secondGroup);

    // Control scrolling speed in pixels per second.

    const scrollingSpeed = 45;

    const duration =
      firstGroup.offsetWidth / scrollingSpeed;

    track.style.setProperty(
      "--scroll-duration",
      `${duration}s`
    );

    void track.offsetWidth;

    track.style.animation = "";

  }

  pauseButton.addEventListener("click", () => {

    paused = !paused;

    section.classList.toggle("is-paused", paused);

    pauseButton.textContent = paused
      ? "Resume adverts"
      : "Pause adverts";

  });

  section.hidden = false;

  buildBanner();

  let resizeTimer;

  window.addEventListener("resize", () => {

    clearTimeout(resizeTimer);

    resizeTimer = setTimeout(() => {
      buildBanner();
    }, 250);

  });

  reducedMotion.addEventListener("change", buildBanner);

}
