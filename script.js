/**
 * Minimalist interactive apology page scripts.
 * Pure vanilla JavaScript — zero dependencies, ready for GitHub Pages.
 */

document.documentElement.classList.add("js-enabled");

document.addEventListener("DOMContentLoaded", () => {
  initReadingProgress();
  initScrollReveal();
  initScrollToTop();
  initTimelineCards();
  initChapterMedia();
  initMediaLightbox();
  initResponseOptions();
  initAmbientAudio();
});

/* =========================================================
   1. READING PROGRESS HAIRLINE
   ========================================================= */
function initReadingProgress() {
  const progressBar = document.getElementById("reading-progress-bar");
  if (!progressBar) return;

  let ticking = false;

  const updateProgress = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight =
      document.documentElement.scrollHeight - window.innerHeight;
    const percent = docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0;

    progressBar.style.width = `${percent.toFixed(1)}%`;
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    },
    { passive: true }
  );

  updateProgress();
}

/* =========================================================
   1B. SCROLL TO TOP FOR REREADING
   ========================================================= */
function initScrollToTop() {
  const floatingBtn = document.getElementById("scroll-top-btn");
  const triggers = document.querySelectorAll("#scroll-top-btn, [data-scroll-top]");
  if (!triggers.length) return;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  triggers.forEach((btn) => {
    btn.addEventListener("click", scrollToTop);
  });

  if (floatingBtn) {
    let ticking = false;
    const toggleVisibility = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      floatingBtn.classList.toggle("is-visible", scrollTop > 360);
      ticking = false;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(toggleVisibility);
          ticking = true;
        }
      },
      { passive: true }
    );

    toggleVisibility();
  }
}

/* =========================================================
   2. SMOOTH SCROLL-REVEAL ANIMATIONS
   ========================================================= */
function initScrollReveal() {
  const revealElements = document.querySelectorAll(".reveal");
  if (!revealElements.length) return;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealElements.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -32px 0px",
    }
  );

  revealElements.forEach((el, index) => {
    // Subtle stagger for hero opening elements only
    if (el.closest(".hero")) {
      el.style.transitionDelay = `${index * 110}ms`;
    }
    observer.observe(el);
  });
}

/* =========================================================
   3. TIMELINE / REFLECTION CARDS
   ========================================================= */
function initTimelineCards() {
  const cards = Array.from(document.querySelectorAll(".reflection-card"));
  const toggleAllBtn = document.getElementById("toggle-all-cards");
  if (!cards.length) return;

  const setCardState = (card, expand) => {
    const trigger = card.querySelector(".reflection-card__trigger");
    const details = card.querySelector(".reflection-card__details");
    if (!trigger || !details) return;

    card.setAttribute("data-expanded", String(expand));
    trigger.setAttribute("aria-expanded", String(expand));
    details.hidden = !expand;

    if (!expand) {
      details.querySelectorAll("video").forEach((vid) => vid.pause());
    }
  };

  const syncToggleAllLabel = () => {
    if (!toggleAllBtn) return;
    const allExpanded = cards.every(
      (card) => card.getAttribute("data-expanded") === "true"
    );
    toggleAllBtn.textContent = allExpanded
      ? "Collapse all reflections"
      : "Expand all reflections";
  };

  cards.forEach((card) => {
    const trigger = card.querySelector(".reflection-card__trigger");
    if (!trigger) return;

    trigger.addEventListener("click", () => {
      const isExpanded = card.getAttribute("data-expanded") === "true";
      setCardState(card, !isExpanded);
      syncToggleAllLabel();
    });
  });

  if (toggleAllBtn) {
    toggleAllBtn.addEventListener("click", () => {
      const shouldExpand = !cards.every(
        (card) => card.getAttribute("data-expanded") === "true"
      );
      cards.forEach((card) => setCardState(card, shouldExpand));
      syncToggleAllLabel();
    });
  }

  syncToggleAllLabel();
}

/* =========================================================
   3B. CHAPTER MEDIA PLACEHOLDER FALLBACK
   Shows a clean placeholder frame if a media file hasn't been added yet.
   ========================================================= */
function initChapterMedia() {
  const slots = document.querySelectorAll(".chapter-media__slot, .family-photo-slot");
  if (!slots.length) return;

  slots.forEach((slot) => {
    const img = slot.querySelector("img");
    const video = slot.querySelector("video");

    const markAsPlaceholder = () => {
      slot.classList.add("is-placeholder");
    };

    if (img) {
      img.addEventListener("error", markAsPlaceholder);
      if (img.complete && img.naturalWidth === 0) {
        markAsPlaceholder();
      }
    }

    if (video) {
      const source = video.querySelector("source");
      video.addEventListener("error", markAsPlaceholder);
      if (source) {
        source.addEventListener("error", markAsPlaceholder);
      }
    }
  });
}

/* =========================================================
   3C. MEDIA LIGHTBOX MODAL (Photos & Videos)
   ========================================================= */
function initMediaLightbox() {
  const lightbox = document.getElementById("media-lightbox");
  const stage = document.getElementById("lightbox-stage");
  const captionEl = document.getElementById("lightbox-caption");
  const closeBtn = document.getElementById("lightbox-close");
  const prevBtn = document.getElementById("lightbox-prev");
  const nextBtn = document.getElementById("lightbox-next");

  if (!lightbox || !stage || !captionEl || !closeBtn || !prevBtn || !nextBtn) {
    return;
  }

  let activeItems = [];
  let activeIndex = 0;
  let lastFocusedEl = null;

  const pauseStageVideo = () => {
    const activeVideo = stage.querySelector("video");
    if (activeVideo) {
      activeVideo.pause();
    }
  };

  const renderSlide = () => {
    pauseStageVideo();
    stage.innerHTML = "";

    const slot = activeItems[activeIndex];
    if (!slot) return;

    const caption = slot.getAttribute("data-caption") || "";
    captionEl.textContent = caption;

    const img = slot.querySelector("img");
    const video = slot.querySelector("video");

    if (img) {
      const modalImg = document.createElement("img");
      modalImg.src = img.currentSrc || img.src;
      modalImg.alt = img.alt || caption;
      stage.appendChild(modalImg);
    } else if (video) {
      const source = video.querySelector("source");
      const modalVideo = document.createElement("video");
      modalVideo.controls = true;
      modalVideo.playsInline = true;
      modalVideo.preload = "metadata";
      modalVideo.src = (source && source.src) || video.currentSrc || video.src;
      stage.appendChild(modalVideo);
    }

    prevBtn.disabled = activeItems.length <= 1;
    nextBtn.disabled = activeItems.length <= 1;
  };

  const openLightbox = (slot, triggerEl) => {
    const group = slot.closest("[data-lightbox-group]");
    if (!group) return;

    // Only cycle through slots that have actual loaded media
    activeItems = Array.from(
      group.querySelectorAll(".chapter-media__slot, .family-photo-slot")
    ).filter((item) => !item.classList.contains("is-placeholder"));

    const idx = activeItems.indexOf(slot);
    if (idx === -1) return;

    activeIndex = idx;
    lastFocusedEl = triggerEl || document.activeElement;

    // Pause any inline chapter videos while viewing modal
    document.querySelectorAll(".chapter-media__slot video").forEach((v) => v.pause());

    renderSlide();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    closeBtn.focus();
  };

  const closeLightbox = () => {
    if (lightbox.hidden) return;
    pauseStageVideo();
    stage.innerHTML = "";
    lightbox.hidden = true;
    document.body.style.overflow = "";

    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  };

  const stepSlide = (delta) => {
    if (activeItems.length <= 1) return;
    activeIndex = (activeIndex + delta + activeItems.length) % activeItems.length;
    renderSlide();
  };

  document.addEventListener("click", (event) => {
    const openTrigger = event.target.closest(
      ".chapter-media__open, .chapter-media__expand, .family-photo__open"
    );
    if (openTrigger) {
      const slot = openTrigger.closest(".chapter-media__slot, .family-photo-slot");
      if (slot && !slot.classList.contains("is-placeholder")) {
        openLightbox(slot, openTrigger);
      }
      return;
    }

    if (event.target.hasAttribute("data-lightbox-close")) {
      closeLightbox();
    }
  });

  closeBtn.addEventListener("click", closeLightbox);
  prevBtn.addEventListener("click", () => stepSlide(-1));
  nextBtn.addEventListener("click", () => stepSlide(1));

  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowLeft") stepSlide(-1);
    if (event.key === "ArrowRight") stepSlide(1);
  });
}

/* =========================================================
   4. "NO PRESSURE" INTERACTIVE RESPONSE SECTION
   CUSTOMIZE: Edit the acknowledgment messages below if desired.
   ========================================================= */
function initResponseOptions() {
  const buttons = Array.from(document.querySelectorAll(".response-btn"));
  const ackContainer = document.getElementById("response-acknowledgment");
  const ackTitle = document.getElementById("ack-title");
  const ackBody = document.getElementById("ack-body");

  if (!buttons.length || !ackContainer || !ackTitle || !ackBody) return;

  const responses = {
    time: {
      title: "Take all the time you need.",
      body: "Anyih respek your space completely eventho you told me that’s the least you need. Anyih nak pursue Mommy jugak no matter what.",
    },
    talk: {
      title: "Whenever Mommy's ready, Anyih ada.",
      body: "Reach me by unblock me everywhere sayang. A simple reply to whatsapp and imessage means the whole world to me babyyyyyyyyyyyyyyyyyy.",
    },
    thanks: {
      title: "haha SIKE!",
      body: "You taught me literally everything mommyyyy. Ain't no fucking way I am leaving you. Please don't.",
    },
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const choiceKey = btn.getAttribute("data-choice");
      const content = responses[choiceKey];
      if (!content) return;

      buttons.forEach((other) => {
        other.setAttribute("aria-pressed", String(other === btn));
      });

      ackTitle.textContent = content.title;
      ackBody.textContent = content.body;

      // Re-trigger subtle entrance animation when switching choices
      ackContainer.hidden = false;
      ackContainer.style.animation = "none";
      void ackContainer.offsetHeight;
      ackContainer.style.animation = "";

      /*
       * OPTIONAL: If you ever want to receive a quiet notification of her choice,
       * you can send a fetch() POST to a static form endpoint (like Formspree) here.
       * Leave this disabled if you want the page to remain 100% private and local.
       */
    });
  });
}

/* =========================================================
   5. 2-SONG AMBIENT PLAYLIST & AUTOPLAY WITH GESTURE FALLBACK
   ========================================================= */
function initAmbientAudio() {
  const audio = document.getElementById("ambient-audio");
  const toggleBtn = document.getElementById("audio-toggle");
  const label = document.getElementById("audio-toggle-label");

  if (!audio || !toggleBtn || !label) return;

  /*
   * CUSTOMIZE: Default 2-song playlist in the root folder.
   * You can edit these filenames here or via data-playlist="..." in index.html.
   */
  const DEFAULT_PLAYLIST = ["our song.mp3", "song i think of u.mp3"];
  const TARGET_VOLUME = 0.35;

  const parsePlaylist = () => {
    const attr = audio.getAttribute("data-playlist");
    if (attr) {
      const items = attr
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item && !item.includes("[YOUR_AUDIO_FILE"));
      if (items.length) return items;
    }

    const sourceEl = audio.querySelector("source");
    const fallbackSrc =
      audio.getAttribute("src") || (sourceEl && sourceEl.getAttribute("src"));
    if (fallbackSrc && !fallbackSrc.includes("[YOUR_AUDIO_FILE")) {
      return [fallbackSrc];
    }

    return DEFAULT_PLAYLIST;
  };

  const playlist = parsePlaylist();
  let currentTrackIndex = 0;
  let fadeTimer = null;
  let isFadingOut = false;
  let userPaused = false;
  let gestureArmed = false;

  // Ensure native single-track looping is off so `ended` advances the playlist
  audio.removeAttribute("loop");
  audio.loop = false;

  const getTrackBadge = () =>
    playlist.length > 1 ? ` · ${currentTrackIndex + 1}/${playlist.length}` : "";

  const syncUI = () => {
    const isActuallyPlaying =
      !audio.paused && !audio.muted && !audio.ended && !isFadingOut;

    toggleBtn.setAttribute("aria-pressed", String(isActuallyPlaying));
    label.textContent = isActuallyPlaying
      ? `Sound on${getTrackBadge()}`
      : "Laungan Cinta";
  };

  const loadTrack = (index) => {
    currentTrackIndex = ((index % playlist.length) + playlist.length) % playlist.length;
    const nextSrc = playlist[currentTrackIndex];
    const sourceEl = audio.querySelector("source");

    if (sourceEl) {
      sourceEl.setAttribute("src", nextSrc);
    }
    audio.src = nextSrc;
    audio.load();
  };

  const fadeVolume = (targetVolume, onComplete) => {
    window.clearInterval(fadeTimer);
    const step = targetVolume > audio.volume ? 0.03 : -0.04;

    fadeTimer = window.setInterval(() => {
      const next = Math.max(0, Math.min(1, audio.volume + step));
      audio.volume = next;

      if (
        (step > 0 && next >= targetVolume) ||
        (step < 0 && next <= targetVolume)
      ) {
        audio.volume = targetVolume;
        window.clearInterval(fadeTimer);
        if (onComplete) onComplete();
      }
    }, 45);
  };

  const startPlayback = async ({ fade = true } = {}) => {
    if (!playlist.length) return false;

    window.clearInterval(fadeTimer);
    isFadingOut = false;

    if (!audio.getAttribute("src")) {
      loadTrack(currentTrackIndex);
    }

    try {
      audio.muted = false;
      audio.volume = fade ? 0 : TARGET_VOLUME;
      await audio.play();
      syncUI();
      if (fade) {
        fadeVolume(TARGET_VOLUME);
      }
      return true;
    } catch {
      audio.pause();
      syncUI();
      return false;
    }
  };

  const pausePlayback = () => {
    userPaused = true;
    isFadingOut = true;
    syncUI();

    fadeVolume(0, () => {
      audio.pause();
      audio.muted = true;
      isFadingOut = false;
      syncUI();
    });
  };

  // Gesture fallback handlers (removed once playback starts or user pauses)
  const removeAllGestureListeners = () => {
    if (!gestureArmed) return;
    gestureArmed = false;
    window.removeEventListener("pointerdown", onGestureActivate);
    window.removeEventListener("keydown", onGestureActivate);
    window.removeEventListener("scroll", onScrollActivate);
  };

  async function onGestureActivate(event) {
    removeAllGestureListeners();
    if (event.target && toggleBtn.contains(event.target)) {
      return;
    }
    if (!userPaused && audio.paused) {
      await startPlayback({ fade: true });
    }
  }

  async function onScrollActivate() {
    window.removeEventListener("scroll", onScrollActivate);
    if (userPaused || !audio.paused) {
      removeAllGestureListeners();
      return;
    }
    const started = await startPlayback({ fade: true });
    if (started) {
      removeAllGestureListeners();
    }
  }

  const armGestureFallback = () => {
    if (gestureArmed || userPaused) return;
    gestureArmed = true;
    window.addEventListener("pointerdown", onGestureActivate, { passive: true });
    window.addEventListener("keydown", onGestureActivate);
    window.addEventListener("scroll", onScrollActivate, { passive: true });
  };

  // Auto-advance to the next song in the 2-song loop when the current song ends
  audio.addEventListener("ended", async () => {
    if (userPaused) {
      syncUI();
      return;
    }
    loadTrack(currentTrackIndex + 1);
    await startPlayback({ fade: false });
  });

  audio.addEventListener("play", syncUI);
  audio.addEventListener("pause", syncUI);
  audio.addEventListener("volumechange", syncUI);

  toggleBtn.addEventListener("click", async () => {
    const isPlaying = !audio.paused && !audio.muted && !isFadingOut;

    if (!isPlaying) {
      userPaused = false;
      removeAllGestureListeners();
      const started = await startPlayback({ fade: true });
      if (!started) {
        label.textContent = "Unable to play";
      }
    } else {
      removeAllGestureListeners();
      pausePlayback();
    }
  });

  // Initialize track 1 and attempt unmuted autoplay on page load
  loadTrack(0);
  syncUI();
  startPlayback({ fade: true }).then((started) => {
    if (!started && !userPaused) {
      armGestureFallback();
    }
  });
}
