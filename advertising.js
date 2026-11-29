
// SOH Digs - Scrolling Advertising System

async function loadAdvertisingBanners(db) {

  const section = document.getElementById("sohAdvertising");

  if (!section) return;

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

  if (!banners || banners.length === 0) {
    section.hidden = true;
    return;
  }

  function safeUrl(value) {
    if (!value) return null;

    try {
      const url = new URL(value);

      if (url.protocol === "https:" ||
          url.protocol === "http:") {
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
    <div class="soh-ad-label">Advertisement</div>

    <div class="soh-ad-viewport">

      <div class="soh-ad-track"></div>

      <button class="soh-ad-arrow soh-ad-prev"
        type="button"
        aria-label="Previous advertisement">
        &#10094;
      </button>

      <button class="soh-ad-arrow soh-ad-next"
        type="button"
        aria-label="Next advertisement">
        &#10095;
      </button>

    </div>

    <div class="soh-ad-controls"></div>
  `;

  const track = section.querySelector(".soh-ad-track");
  const controls = section.querySelector(".soh-ad-controls");
  const previous = section.querySelector(".soh-ad-prev");
  const next = section.querySelector(".soh-ad-next");

  let currentSlide = 0;
  let timer = null;
  let paused = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let hovering = false;
  let focused = false;

  const rotationTime = 5000;
  const slides = [];
  const dots = [];

  validBanners.forEach((banner, index) => {

    const slide = document.createElement("div");
    slide.className = "soh-ad-slide";

    const image = document.createElement("img");
    image.src = safeUrl(banner.image_url);
    image.alt = banner.title || "Advertisement";

    const linkUrl = safeUrl(banner.link_url);

    if (linkUrl) {

      const link = document.createElement("a");

      link.href = linkUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      link.appendChild(image);
      slide.appendChild(link);

    } else {

      slide.appendChild(image);

    }

    track.appendChild(slide);
    slides.push(slide);

    const dot = document.createElement("button");

    dot.type = "button";
    dot.className = "soh-ad-dot";

    dot.setAttribute(
      "aria-label",
      `Show advertisement ${index + 1}`
    );

    dot.addEventListener("click", () => {
      showSlide(index);
      restartRotation();
    });

    controls.appendChild(dot);
    dots.push(dot);

  });

  function showSlide(index) {

    currentSlide =
      (index + validBanners.length) %
      validBanners.length;

    track.style.transform =
      `translateX(-${currentSlide * 100}%)`;

    dots.forEach((dot, i) => {

      dot.classList.toggle(
        "active",
        i === currentSlide
      );

      dot.setAttribute(
        "aria-pressed",
        String(i === currentSlide)
      );

    });

    slides.forEach((slide, i) => {

      slide.setAttribute(
        "aria-hidden",
        String(i !== currentSlide)
      );

      slide.inert = i !== currentSlide;

    });

  }

  function stopRotation() {

    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }

  }

  function startRotation() {

    stopRotation();

    if (
      paused ||
      hovering ||
      focused ||
      document.hidden ||
      validBanners.length <= 1
    ) return;

    timer = setInterval(() => {
      showSlide(currentSlide + 1);
    }, rotationTime);

  }

  function restartRotation() {
    stopRotation();
    startRotation();
  }

  previous.addEventListener("click", () => {
    showSlide(currentSlide - 1);
    restartRotation();
  });

  next.addEventListener("click", () => {
    showSlide(currentSlide + 1);
    restartRotation();
  });

  const pauseButton = document.createElement("button");

  pauseButton.type = "button";
  pauseButton.className = "soh-ad-pause";
  pauseButton.textContent = paused ? "Play" : "Pause";

  pauseButton.addEventListener("click", () => {

    paused = !paused;

    pauseButton.textContent =
      paused ? "Play" : "Pause";

    restartRotation();

  });

  controls.appendChild(pauseButton);

  section.addEventListener("mouseenter", () => {
    hovering = true;
    stopRotation();
  });

  section.addEventListener("mouseleave", () => {
    hovering = false;
    startRotation();
  });

  section.addEventListener("focusin", () => {
    focused = true;
    stopRotation();
  });

  section.addEventListener("focusout", event => {

    if (!section.contains(event.relatedTarget)) {
      focused = false;
      startRotation();
    }

  });

  document.addEventListener("visibilitychange", () => {

    if (document.hidden) {
      stopRotation();
    } else {
      startRotation();
    }

  });

  if (validBanners.length === 1) {

    previous.hidden = true;
    next.hidden = true;
    controls.hidden = true;

  }

  showSlide(0);

  section.hidden = false;

  startRotation();

}
