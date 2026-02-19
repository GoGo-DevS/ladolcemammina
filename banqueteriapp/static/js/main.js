// =========================
// LIGHTBOX (suave + robusto)
// =========================
document.addEventListener("DOMContentLoaded", () => {
  const lightbox = document.getElementById("lightbox");
  if (!lightbox) return;

  const imgEl = lightbox.querySelector(".lightbox__img");
  const capEl = lightbox.querySelector(".lightbox__caption");
  const btnClose = lightbox.querySelector(".lightbox__close");
  const btnPrev  = lightbox.querySelector(".lightbox__prev");
  const btnNext  = lightbox.querySelector(".lightbox__next");

  const galleryItems = Array.from(document.querySelectorAll(".gallery__item"));
  // Tomamos data-full desde el <img> (como en tu HTML)
  const photos = galleryItems
    .map((item) => {
      const im = item.querySelector("img");
      if (!im) return null;
      return {
        full: im.dataset.full || im.getAttribute("src"),
        alt: im.getAttribute("alt") || "Foto de galería",
        caption: im.dataset.caption || "" // opcional si lo agregas después
      };
    })
    .filter(Boolean);

  let index = 0;
  let lastActiveEl = null;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setAriaOpen(isOpen){
    lightbox.setAttribute("aria-hidden", isOpen ? "false" : "true");
  }

  function lockScroll(lock){
    document.documentElement.style.overflow = lock ? "hidden" : "";
  }

  function showPhoto(nextIndex, dir = 1){
    if (!photos.length) return;
    index = (nextIndex + photos.length) % photos.length;

    // animación suave (si no es reduce motion)
    if (!prefersReduced) {
      imgEl.style.setProperty("--lb-dx", dir > 0 ? "18px" : "-18px");
      imgEl.classList.add("is-switching");
    }

    const { full, alt, caption } = photos[index];

    // Esperamos que cargue la imagen antes de “aparecer”
    const pre = new Image();
    pre.onload = () => {
      imgEl.src = full;
      imgEl.alt = alt;
      if (capEl) capEl.textContent = caption || "";

      if (!prefersReduced) {
        // sacar switching en el siguiente frame para que transicione
        requestAnimationFrame(() => imgEl.classList.remove("is-switching"));
      }
    };
    pre.onerror = () => {
      // fallback: igual intenta setear
      imgEl.src = full;
      imgEl.alt = alt;
      if (capEl) capEl.textContent = caption || "";
      imgEl.classList.remove("is-switching");
    };
    pre.src = full;
  }

  function openAt(i){
    lastActiveEl = document.activeElement;
    setAriaOpen(true);
    lockScroll(true);

    // foco al botón cerrar para accesibilidad
    if (btnClose) btnClose.focus({ preventScroll: true });

    showPhoto(i, 1);
  }

  function close(){
    setAriaOpen(false);
    lockScroll(false);

    // restaurar foco
    if (lastActiveEl && typeof lastActiveEl.focus === "function") {
      lastActiveEl.focus({ preventScroll: true });
    }
  }

  // Click en galería (delegación por si cambias items)
  document.addEventListener("click", (e) => {
    const item = e.target.closest(".gallery__item");
    if (!item) return;

    // evita que links internos rompan
    e.preventDefault();

    const i = galleryItems.indexOf(item);
    if (i >= 0) openAt(i);
  });

  // Botones
  btnClose?.addEventListener("click", close);
  btnPrev?.addEventListener("click", () => showPhoto(index - 1, -1));
  btnNext?.addEventListener("click", () => showPhoto(index + 1,  1));

  // Click fuera (overlay)
  lightbox.addEventListener("click", (e) => {
    // si haces click en el fondo (no en figure ni botones), cierra
    const figure = lightbox.querySelector(".lightbox__figure");
    if (!figure) return;
    if (!figure.contains(e.target) && e.target !== btnPrev && e.target !== btnNext && e.target !== btnClose) {
      close();
    }
  });

  // Teclado
  document.addEventListener("keydown", (e) => {
    if (lightbox.getAttribute("aria-hidden") !== "false") return;

    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft")  showPhoto(index - 1, -1);
    if (e.key === "ArrowRight") showPhoto(index + 1,  1);
  });

  // Swipe (móvil)
  let sx = 0, sy = 0;
  lightbox.addEventListener("touchstart", (e) => {
    if (lightbox.getAttribute("aria-hidden") !== "false") return;
    const t = e.touches[0];
    sx = t.clientX; sy = t.clientY;
  }, { passive: true });

  lightbox.addEventListener("touchend", (e) => {
    if (lightbox.getAttribute("aria-hidden") !== "false") return;
    const t = e.changedTouches[0];
    const dx = t.clientX - sx;
    const dy = t.clientY - sy;

    // gesto horizontal
    if (Math.abs(dx) > 45 && Math.abs(dy) < 45) {
      if (dx > 0) showPhoto(index - 1, -1);
      else showPhoto(index + 1, 1);
    }
  }, { passive: true });
});
/* =========================
   Scroll Reveal (IntersectionObserver)
   ========================= */
document.addEventListener("DOMContentLoaded", () => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ✅ Recomendado: respetar accesibilidad.
  // Si de verdad quieres forzar (no recomendado), cambia a false.
  const RESPECT_REDUCED_MOTION = true;

  // ✅ Override opcional para tu PC (o usuarios avanzados)
  // En consola: localStorage.setItem("force_motion","1") para forzar
  const forceMotion = localStorage.getItem("force_motion") === "1";

  if (prefersReduced && RESPECT_REDUCED_MOTION && !forceMotion) {
    // No animamos, pero tampoco ocultamos nada.
    console.log("[reveal] reduced-motion activo → animaciones deshabilitadas.");
    return;
  }

  // ✅ Targets reales según tu HTML actual (sin tocar HTML)
  const targets = document.querySelectorAll(`
    /* Títulos / encabezados */
    .hero__title, .section__title, .h2, h2, h3,

    /* Textos de apoyo */
    .hero__lead, .section__lead,

    /* Cards / bloques */
    .stat, .service, .tabla-card, .review-card, .quote,
    .contact__left, .contact__right, form,

    /* Medios / imágenes */
    .gallery__item, .gallery__item img, .tabla-card__media,

    /* Botones */
    .btn
  `);

  // Debug para que puedas ver cuántos agarra desde consola
  window.__revealTargets = targets;
  console.log("[reveal] targets:", targets.length, "prefersReduced:", prefersReduced, "forceMotion:", forceMotion);

  // Asigna tipo de animación por elemento
  const getVariant = (el) => {
    if (el.matches("img, .tabla-card__media, .gallery__item, .gallery__item img")) return "zoom";
    if (el.matches("h1, h2, h3, .hero__title, .section__title, .h2")) return "fade";
    return "up"; // default para cards/textos/botones
  };

  targets.forEach((el, i) => {
    el.classList.add("reveal");
    el.classList.add(`reveal--${getVariant(el)}`);

    // stagger suave por “filas”
    const delay = Math.min((i % 10) * 45, 320);
    el.style.setProperty("--d", `${delay}ms`);
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      io.unobserve(entry.target);
    });
  }, {
    threshold: 0.14,
    rootMargin: "0px 0px -12% 0px"
  });

  targets.forEach((el) => io.observe(el));

// ===== Mobile nav toggle (mejorado) =====
(() => {
  const btn = document.getElementById("navToggle");
  const nav = document.getElementById("siteNav");
  if (!btn || !nav) return;

  const closeNav = () => {
    nav.classList.remove("nav--open");
    btn.setAttribute("aria-expanded", "false");
  };

  const toggleNav = () => {
    const open = nav.classList.toggle("nav--open");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
  };

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    toggleNav();
  });

  // Cierra al hacer click en un link del menú
  nav.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", closeNav);
  });

  // Cierra al click fuera (si está abierto)
  document.addEventListener("click", (e) => {
    if (!nav.classList.contains("nav--open")) return;
    const clickedInside = e.target.closest("#siteNav, #navToggle");
    if (!clickedInside) closeNav();
  });

  // Cierra con ESC
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("nav--open")) {
      closeNav();
    }
  });
})();

});


(function () {
  const modal = document.getElementById("catalogoModal");
  if (!modal) return;

  const imgEl = document.getElementById("catalogoModalImg");
  const titleEl = document.getElementById("catalogoModalTitle");
  const subEl = document.getElementById("catalogoModalSubtitle");
  const listEl = document.getElementById("catalogoModalList");
  const priceEl = document.getElementById("catalogoModalPrice");

  // ✅ Guardamos scroll para bloquear/desbloquear sin bugs
  let __scrollY = 0;
  const lockBodyScroll = () => {
    __scrollY = window.scrollY || 0;

    document.body.classList.add("modal-open");
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    // iOS fix: permitir scroll dentro del modal
    const modalBody = document.querySelector('.modal__body');
    if (modalBody) {
      modalBody.style.webkitOverflowScrolling = 'touch';
    }

    document.body.style.position = "fixed";
    document.body.style.top = `-${__scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
  };

  const unlockBodyScroll = () => {
    document.body.classList.remove("modal-open");
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";

    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";

    window.scrollTo(0, __scrollY);
  };

  const openModal = (card) => {
    const img = card.getAttribute("data-img") || "";
    const title = card.getAttribute("data-title") || "";
    const subtitle = card.getAttribute("data-subtitle") || "";
    const price = card.getAttribute("data-price") || "";
    const descRaw = card.getAttribute("data-desc") || "";
    const items = descRaw ? descRaw.split("||").map(s => s.trim()).filter(Boolean) : [];

    imgEl.src = img;
    imgEl.alt = title;

    titleEl.textContent = title;
    subEl.textContent = subtitle;
    subEl.style.display = subtitle ? "" : "none";

    listEl.innerHTML = "";
    if (items.length) {
      for (const it of items) {
        const li = document.createElement("li");
        li.textContent = it;
        listEl.appendChild(li);
      }
      listEl.style.display = "";
    } else {
      listEl.style.display = "none";
    }

    priceEl.textContent = price;
    priceEl.style.display = price ? "inline-flex" : "none";

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");

    __scrollY = window.scrollY || 0;
    lockBodyScroll();
  };

  

  const closeModal = () => {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");

    unlockBodyScroll();
    document.body.classList.remove("modal-open");
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";

    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";

    window.scrollTo(0, __scrollY);
    imgEl.src = "";
  };
  // ✅ Cualquier navegación desde el modal: cerrar primero (hash o link normal)
  document.addEventListener("click", (e) => {
    // botones o links dentro del modal
    const el = e.target.closest("#catalogoModal a[href], #catalogoModal button[data-href]");
    if (!el) return;

    const href = el.getAttribute("href") || el.getAttribute("data-href");
    if (!href) return;

    // Si el modal está abierto, cerramos sí o sí
    if (modal.classList.contains("is-open")) {
      closeModal();
    }

    // Si es ancla (#contacto), controlamos el scroll para que no quede “tapado”
    if (href.startsWith("#")) {
      e.preventDefault();
      // deja terminar el cierre + reflow
      requestAnimationFrame(() => {
        window.location.hash = href;
      });
    }
    // Si NO es hash (http, https, mailto, etc), no prevenimos:
    // el navegador navega normal, pero el modal ya quedó cerrado.
  });

  // Click en cards / botón Ver más
  document.addEventListener("click", (e) => {
    const openBtn = e.target.closest('[data-modal-open="catalogo"]');
    if (!openBtn) return;

    const card = openBtn.closest(".tabla-card");
    if (!card) return;

    e.preventDefault();
    openModal(card);
  });

  // Cerrar (X / backdrop)
  document.addEventListener("click", (e) => {
    const closeBtn = e.target.closest('[data-modal-close="catalogo"]');
    if (!closeBtn) return;
    e.preventDefault();
    closeModal();
  });

  // Enter / Space en la card
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
      return;
    }

    const active = document.activeElement;
    if (!active || !active.classList || !active.classList.contains("tabla-card")) return;

    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openModal(active);
    }
  });
  // 🔒 Evita que el touch se filtre al body cuando el modal está abierto
  let __touchStartY = 0;

  modal.addEventListener("touchstart", (e) => {
    if (!modal.classList.contains("is-open")) return;
    __touchStartY = e.touches[0].clientY;
  }, { passive: true });

  modal.addEventListener('touchmove', (e) => {
    // Deja scrollear dentro del modal
    if (e.target.closest && e.target.closest('.modal__body')) return;
    e.preventDefault();
  }, { passive: false });
})();

/* =========================
   Instagram deep-link (Android/iOS) + fallback web
   ========================= */
(() => {
  const IG_USERNAME = "ladolcemammina";
  const webUrl = `https://www.instagram.com/${IG_USERNAME}/`;

  // Encuentra tu botón flotante (usa el que te calce)
  const igBtn =
    document.querySelector("#igBtn") ||
    document.querySelector('[data-ig-btn="true"]') ||
    document.querySelector('a[href^="instagram://"]') ||
    document.querySelector('a[href*="instagram.com/ladolcemammina"]');

  if (!igBtn) return;

  // Asegura fallback correcto también en PC
  igBtn.setAttribute("href", webUrl);

  igBtn.addEventListener("click", (e) => {
    const ua = navigator.userAgent || "";
    const isAndroid = /Android/i.test(ua);
    const isiOS = /iPhone|iPad|iPod/i.test(ua);

    // En escritorio, abre web normal
    if (!isAndroid && !isiOS) return;

    e.preventDefault();

    // Deep links confiables
    const iosAppUrl = `instagram://user?username=${IG_USERNAME}`;
    const androidIntentUrl =
      `intent://instagram.com/_u/${IG_USERNAME}/#Intent;` +
      `package=com.instagram.android;scheme=https;end`;

    const appUrl = isiOS ? iosAppUrl : androidIntentUrl;

    // Intenta abrir app
    window.location.href = appUrl;

    // Fallback a web si no abre la app
    setTimeout(() => {
      window.location.href = webUrl;
    }, 800);
  });
})();

// ===============================
// Instagram (Android/iOS/Desktop) - 1 sola lógica + fallback
// ===============================
(() => {
  const IG_USERNAME = "ladolcemammina";
  const WEB_URL = `https://www.instagram.com/${IG_USERNAME}/`;

  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  function openInstagram(e) {
    if (e) e.preventDefault();

    // Fallback seguro a web
    let fallbackTimer = setTimeout(() => {
      window.location.href = WEB_URL;
    }, 900);

    // Si se abrió la app (la página se va a background), cancelamos fallback
    const cancelFallback = () => {
      clearTimeout(fallbackTimer);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", cancelFallback);
    };
    const onVis = () => {
      if (document.hidden) cancelFallback();
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", cancelFallback);

    if (isAndroid) {
      // Android: intent (más confiable)
      window.location.href =
        `intent://instagram.com/_u/${IG_USERNAME}/#Intent;package=com.instagram.android;scheme=https;end`;
      return;
    }

    if (isIOS) {
      // iOS: scheme
      window.location.href = `instagram://user?username=${IG_USERNAME}`;
      return;
    }

    // Desktop: nueva pestaña
    window.open(WEB_URL, "_blank", "noopener");
    cancelFallback();
  }

  // Soporta todos tus botones actuales
  const selectors = [".fab-ig", ".float-instagram", "#igBtn", "[data-ig]"];

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(selectors.join(","));
    if (!btn) return;
    openInstagram(e);
    });

})();


// ==========================
// Quote Form: validación + UX
// ==========================
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("quoteForm");
  if (!form) return;

  const btn = document.getElementById("quoteSubmitBtn");
  const originalBtnText = btn ? btn.textContent : "Enviar solicitud";

  const getField = (name) => form.querySelector(`[name="${name}"]`);
  const getErr = (name) => form.querySelector(`.form__error[data-error-for="${name}"]`);

  const setError = (name, msg) => {
    const el = getField(name);
    const err = getErr(name);
    if (err) err.textContent = msg || "";
    if (el) el.classList.toggle("is-invalid", Boolean(msg));
  };

  const clearAll = () => {
    ["name","email","phone","event_type","date","guests","message"].forEach((n) => setError(n, ""));
  };

  const normalizePhone = (v) => (v || "").replace(/\s+/g, "").replace(/-/g, "");

  const todayPlusDaysISO = (days) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  // Fecha mínima hoy + 5 días (HTML5)
  const dateEl = getField("date");
  if (dateEl) dateEl.min = todayPlusDaysISO(5);

  // Invitados: limitar duro a 500 y máximo 3 dígitos
  const guestsEl = getField("guests");
  if (guestsEl) {
    guestsEl.setAttribute("inputmode", "numeric");
    guestsEl.addEventListener("input", () => {
      let v = String(guestsEl.value || "").replace(/[^\d]/g, "");
      if (v.length > 3) v = v.slice(0, 3);
      let n = v ? parseInt(v, 10) : "";
      if (n !== "" && n > 500) n = 500;
      guestsEl.value = n === "" ? "" : String(n);
    });
  }

  // Por si vuelve desde cache (bfcache) y el botón quedó pegado
  window.addEventListener("pageshow", () => {
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalBtnText;
    }
  });

  form.addEventListener("submit", (e) => {
    clearAll();

    const name = (getField("name")?.value || "").trim();
    const email = (getField("email")?.value || "").trim();
    const phoneRaw = (getField("phone")?.value || "").trim();
    const phone = normalizePhone(phoneRaw);
    const eventType = (getField("event_type")?.value || "").trim();
    const date = (getField("date")?.value || "").trim();
    const guestsStr = (getField("guests")?.value || "").trim();
    const message = (getField("message")?.value || "").trim();

    let ok = true;

    // Nombre y apellido
    const parts = name.split(/\s+/).filter(Boolean);
    if (!name) { setError("name", "Por favor ingresa tu nombre y apellido."); ok = false; }
    else if (parts.length < 2) { setError("name", "Debe incluir nombre y apellido."); ok = false; }

    // Email
    if (!email) { setError("email", "Por favor ingresa tu correo."); ok = false; }
    else {
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!emailOk) { setError("email", "Ingresa un correo válido (ej: nombre@dominio.com)."); ok = false; }
    }

    // Teléfono requerido (si tu form lo exige)
    if (!phone) { setError("phone", "Ingresa tu teléfono."); ok = false; }
    else {
      const phoneOk = /^(?:\+?56)9\d{8}$/.test(phone);
      if (!phoneOk) { setError("phone", "Teléfono inválido. Usa formato +56 9 12345678."); ok = false; }
    }

    // Tipo evento
    if (!eventType) { setError("event_type", "Selecciona un tipo de evento."); ok = false; }

    // Fecha +5 días
    if (!date) { setError("date", "Selecciona una fecha."); ok = false; }
    else {
      const minISO = todayPlusDaysISO(5);
      if (date < minISO) {
        setError("date", "La fecha debe ser con al menos 5 días de anticipación.");
        ok = false;
      }
    }

    // Invitados 1..500
    const guests = parseInt(guestsStr, 10);
    if (!guestsStr) { setError("guests", "Ingresa el número de invitados."); ok = false; }
    else if (Number.isNaN(guests) || guests < 1) { setError("guests", "Ingresa un número válido (mínimo 1)."); ok = false; }
    else if (guests > 500) { setError("guests", "Máximo 500 invitados. Si es más, indícalo en el mensaje."); ok = false; }

    // Mensaje requerido
    if (!message) { setError("message", "Cuéntanos lo que necesitas (este campo es obligatorio)."); ok = false; }
    else if (message.length < 10) { setError("message", "Escribe al menos 10 caracteres."); ok = false; }

    if (!ok) {
      e.preventDefault();
      const firstInvalid = form.querySelector(".is-invalid");
      if (firstInvalid) firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    // Si está OK: deja que Django haga POST normal (emails + messages)
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Enviando…";

      // Fallback: si por alguna razón no recarga (error raro), re-habilita
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = originalBtnText;
      }, 12000);
    }
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const msgs = document.querySelector(".messages");
  if (!msgs) return;

  // Auto-oculta luego de 4.5s
  setTimeout(() => {
    msgs.style.transition = "opacity .25s ease, transform .25s ease";
    msgs.style.opacity = "0";
    msgs.style.transform = "translateY(-6px)";
    setTimeout(() => msgs.remove(), 300);
  }, 4500);
});