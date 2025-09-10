document.addEventListener("DOMContentLoaded", function () {

  /* =========================
     MODAL: abrir / cerrar (tu código original)
     ========================= */
  // Abrir modal al clicar la imagen
  document.querySelectorAll(".media-img").forEach(function (img) {
    // evitar que la imagen sea arrastrable por defecto (mejor UX en slider)
    try { img.draggable = false; } catch (e) {}
    img.addEventListener("click", function (ev) {
      const modalId = this.getAttribute("data-modal");
      const modal = document.getElementById(modalId);
      if (modal) modal.style.display = "block";
    });
  });

  // Cerrar modal al hacer clic en la X
  document.querySelectorAll(".modal .close").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const modal = this.closest('.modal');
      if (modal) modal.style.display = "none";
    });
  });

  // Cerrar modal al hacer clic fuera del contenido (en el backdrop)
  window.addEventListener("click", function (e) {
    if (e.target && e.target.classList && e.target.classList.contains("modal")) {
      e.target.style.display = "none";
    }
  });


  /* =========================
     SLIDER: drag, snap y dots
     ========================= */
  const sliders = document.querySelectorAll('.productos1');

  sliders.forEach((slider, sliderIndex) => {
    const items = Array.from(slider.querySelectorAll('.media-container'));
    if (!items.length) return;

    // Eliminar container de dots previo (por si se ejecuta varias veces)
    const existingDots = slider.parentElement.querySelector('.slider-dots');
    if (existingDots) existingDots.remove();

    // Crear container de dots
    const dotsContainer = document.createElement('div');
    dotsContainer.className = 'slider-dots';
    slider.parentElement.appendChild(dotsContainer);

    // Crear dot por cada item
    items.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dot';
      if (idx === 0) btn.classList.add('active');
      btn.addEventListener('click', () => {
        scrollToIndex(idx, true);
      });
      dotsContainer.appendChild(btn);
    });

    const dots = Array.from(dotsContainer.querySelectorAll('.dot'));
    let currentIndex = 0;

    function updateDots(i) {
      dots.forEach((d, k) => d.classList.toggle('active', k === i));
    }

    // Calcula el left para centrar el item en el viewport del slider
    function getCenterScrollLeftForItem(item) {
      const itemCenter = item.offsetLeft + item.offsetWidth / 2;
      const sliderCenter = slider.clientWidth / 2;
      const desired = Math.round(itemCenter - sliderCenter);
      // clamp
      const maxLeft = Math.max(0, slider.scrollWidth - slider.clientWidth);
      return Math.min(Math.max(0, desired), maxLeft);
    }

    function scrollToIndex(index, smooth = true) {
      const left = getCenterScrollLeftForItem(items[index]);
      slider.scrollTo({
        left,
        behavior: smooth ? 'smooth' : 'auto'
      });
      currentIndex = index;
      updateDots(currentIndex);
    }

    // Detectar el item más cercano al centro del slider
    function findClosestIndexToCenter() {
      const sliderCenterGlobal = slider.scrollLeft + slider.clientWidth / 2;
      let bestIdx = 0;
      let bestDist = Infinity;
      items.forEach((item, idx) => {
        const itemCenter = item.offsetLeft + item.offsetWidth / 2;
        const dist = Math.abs(itemCenter - sliderCenterGlobal);
        if (dist < bestDist) { bestDist = dist; bestIdx = idx; }
      });
      return bestIdx;
    }

    // -- Pointer drag handling (soporta mouse y touch) --
    let isDown = false;
    let startX = 0;
    let scrollStart = 0;
    let moved = false;
    let scrollEndTimeout = null;

    slider.addEventListener('pointerdown', (e) => {
      // solo botón principal
      if (e.button && e.button !== 0) return;
      isDown = true;
      moved = false;
      startX = e.clientX;
      scrollStart = slider.scrollLeft;
      slider.classList.add('dragging');
      // evitar drag nativo de imágenes
      e.preventDefault();
      try { if (slider.setPointerCapture) slider.setPointerCapture(e.pointerId); } catch (err) {}
    });

    slider.addEventListener('pointermove', (e) => {
      if (!isDown) return;
      const x = e.clientX;
      const walk = startX - x;
      if (Math.abs(walk) > 6) moved = true; // umbral para considerar arrastre
      slider.scrollLeft = scrollStart + walk;
    });

    function handlePointerUp(e) {
      if (!isDown) return;
      isDown = false;
      slider.classList.remove('dragging');
      try { if (e.pointerId) slider.releasePointerCapture(e.pointerId); } catch (err) {}

      // Si no se movió (tap / click) -> disparar click sobre .media-img (tu listener del modal)
      if (!moved) {
        // elemento bajo el puntero en el momento del up (robusto)
        const elAtPoint = document.elementFromPoint(e.clientX, e.clientY);
        const targetImg = elAtPoint ? elAtPoint.closest('.media-img') : null;
        if (targetImg) {
          // Disparamos el click real sobre la imagen para que tu listener (abrir modal) lo capture
          const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
          targetImg.dispatchEvent(clickEvent);
          return;
        }
        // fallback: si no se encuentra .media-img, intentar encontrar la .media-container y buscar dentro
        const elCard = elAtPoint ? elAtPoint.closest('.media-container') : null;
        if (elCard) {
          const imgInside = elCard.querySelector('.media-img');
          if (imgInside) {
            const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true, view: window });
            imgInside.dispatchEvent(clickEvent);
            return;
          }
        }
        // si no hay nada, no hacemos snap aquí (evita abrir modal innecesario)
      } else {
        // Si sí fue drag -> snap al item más cercano
        snapToNearest();
      }
    }

    slider.addEventListener('pointerup', handlePointerUp);
    slider.addEventListener('pointercancel', handlePointerUp);
    slider.addEventListener('pointerleave', handlePointerUp);

    // Snap automático al terminar el scroll inercial (debounce)
    slider.addEventListener('scroll', () => {
      if (scrollEndTimeout) clearTimeout(scrollEndTimeout);
      // Actualizar dots de forma reactiva durante el scroll (no precisa snap)
      const approxIndex = findClosestIndexToCenter();
      currentIndex = approxIndex;
      updateDots(currentIndex);
      scrollEndTimeout = setTimeout(() => {
        if (!isDown) snapToNearest();
      }, 120);
    });

    function snapToNearest() {
      const nearest = findClosestIndexToCenter();
      scrollToIndex(nearest, true);
    }

    // Inicial: centrar en el primer item (por si el CSS cambia)
    scrollToIndex(0, false);
  }); // end sliders.forEach

}); // end DOMContentLoaded
