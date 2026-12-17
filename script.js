document.addEventListener('DOMContentLoaded', () => {
  /* 1. Mobile Navigation Toggle */
  const navToggle = document.getElementById('nav-toggle');
  const navLinks = document.getElementById('nav-links');
  const menuIcon = document.getElementById('menu-icon');
  const closeIcon = document.getElementById('close-icon');

  function setMenuState(open) {
    navLinks.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute(
      'aria-label',
      open ? 'Close navigation menu' : 'Open navigation menu'
    );
    menuIcon.classList.toggle('hidden', open);
    closeIcon.classList.toggle('hidden', !open);
  }

  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.contains('open');
      setMenuState(!isOpen);
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuState(false));
    });
  }

  /* 2. Original Book Cover Fallback */
  const coverImage = document.getElementById('cover-image');
  const coverMissing = document.getElementById('cover-missing');

  if (coverImage && coverMissing) {
    coverImage.addEventListener('error', () => {
      coverImage.classList.add('hidden');
      coverMissing.classList.remove('hidden');
    });
  }

  /* 3. PDF.js Book Reader */
  const PDF_URL = './book.pdf';
  const MIN_SCALE = 0.6;
  const MAX_SCALE = 2.4;
  const SCALE_STEP = 0.2;

  const readerShell = document.getElementById('reader-shell');
  const readerViewport = document.getElementById('reader-viewport');
  const readerLoading = document.getElementById('reader-loading');
  const readerError = document.getElementById('reader-error');
  const readerErrorText = document.getElementById('reader-error-text');
  const retryPdfBtn = document.getElementById('retry-pdf-btn');
  const canvasWrap = document.getElementById('pdf-canvas-wrap');
  const canvas = document.getElementById('pdf-canvas');

  const prevBtn = document.getElementById('prev-page-btn');
  const nextBtn = document.getElementById('next-page-btn');
  const pageJumpForm = document.getElementById('page-jump-form');
  const pageInput = document.getElementById('page-number-input');
  const totalPagesEl = document.getElementById('total-pages');
  const zoomOutBtn = document.getElementById('zoom-out-btn');
  const zoomInBtn = document.getElementById('zoom-in-btn');
  const zoomReadout = document.getElementById('zoom-readout');
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const iconExpand = document.getElementById('icon-expand');
  const iconCompress = document.getElementById('icon-compress');

  let pdfDoc = null;
  let numPages = 0;
  let currentPage = 1;
  let scale = window.innerWidth < 640 ? 0.75 : 1.2;
  let activeRenderTask = null;
  let hasError = false;
  let isLoading = true;

  function updateToolbarState() {
    zoomReadout.textContent = `${Math.round(scale * 100)}%`;
    const disabledAll = isLoading || hasError || !pdfDoc;
    prevBtn.disabled = disabledAll || currentPage <= 1;
    nextBtn.disabled = disabledAll || currentPage >= numPages;
    pageInput.disabled = disabledAll;
    zoomOutBtn.disabled = disabledAll || scale <= MIN_SCALE;
    zoomInBtn.disabled = disabledAll || scale >= MAX_SCALE;
  }

  function showReaderState(state) {
    readerLoading.classList.toggle('hidden', state !== 'loading');
    readerError.classList.toggle('hidden', state !== 'error');
    canvasWrap.classList.toggle('hidden', state !== 'ready');
  }

  async function renderPage(pageNumber) {
    if (!pdfDoc || !canvas) return;
    canvasWrap.classList.add('rendering');

    try {
      const page = await pdfDoc.getPage(pageNumber);
      const context = canvas.getContext('2d');
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale });

      canvas.width = Math.floor(viewport.width * pixelRatio);
      canvas.height = Math.floor(viewport.height * pixelRatio);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      if (activeRenderTask) {
        activeRenderTask.cancel();
      }

      const transform =
        pixelRatio !== 1 ? [pixelRatio, 0, 0, pixelRatio, 0, 0] : undefined;

      const renderTask = page.render({
        canvasContext: context,
        viewport,
        transform,
      });

      activeRenderTask = renderTask;
      await renderTask.promise;
    } catch (err) {
      if (err && err.name !== 'RenderingCancelledException') {
        console.error('Page render error:', err);
      }
    } finally {
      canvasWrap.classList.remove('rendering');
    }
  }

  function goToPage(pageNum) {
    if (!numPages) return;
    const clamped = Math.max(1, Math.min(numPages, pageNum));
    currentPage = clamped;
    pageInput.value = String(clamped);
    updateToolbarState();
    renderPage(clamped);
    readerViewport.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function loadPdf() {
    isLoading = true;
    hasError = false;
    showReaderState('loading');
    updateToolbarState();

    if (typeof window.pdfjsLib === 'undefined') {
      isLoading = false;
      hasError = true;
      readerErrorText.textContent =
        'PDF.js library could not be loaded. Check your internet connection and reload the page.';
      showReaderState('error');
      updateToolbarState();
      return;
    }

    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

    try {
      const loadingTask = window.pdfjsLib.getDocument(PDF_URL);
      pdfDoc = await loadingTask.promise;
      numPages = pdfDoc.numPages;
      currentPage = 1;
      pageInput.value = '1';
      totalPagesEl.textContent = String(numPages);

      isLoading = false;
      hasError = false;
      showReaderState('ready');
      updateToolbarState();
      await renderPage(1);
    } catch (err) {
      isLoading = false;
      hasError = true;
      readerErrorText.textContent =
        'Unable to load book.pdf. Make sure your PDF file is uploaded in the main project folder as book.pdf.';
      showReaderState('error');
      updateToolbarState();
      console.error('PDF load error:', err);
    }
  }

  prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
  nextBtn.addEventListener('click', () => goToPage(currentPage + 1));
  retryPdfBtn.addEventListener('click', loadPdf);

  pageJumpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const parsed = parseInt(pageInput.value, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
    } else {
      pageInput.value = String(currentPage);
    }
  });

  zoomInBtn.addEventListener('click', () => {
    scale = Math.min(MAX_SCALE, Number((scale + SCALE_STEP).toFixed(2)));
    updateToolbarState();
    renderPage(currentPage);
  });

  zoomOutBtn.addEventListener('click', () => {
    scale = Math.max(MIN_SCALE, Number((scale - SCALE_STEP).toFixed(2)));
    updateToolbarState();
    renderPage(currentPage);
  });

  fullscreenBtn.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        await readerShell.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen toggle failed:', err);
    }
  });

  document.addEventListener('fullscreenchange', () => {
    const isFs = Boolean(document.fullscreenElement);
    fullscreenBtn.setAttribute(
      'aria-label',
      isFs ? 'Exit full screen' : 'Enter full screen'
    );
    iconExpand.classList.toggle('hidden', isFs);
    iconCompress.classList.toggle('hidden', !isFs);
  });

  document.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
    if (!pdfDoc || hasError || isLoading) return;

    if (e.key === 'ArrowRight' && currentPage < numPages) {
      goToPage(currentPage + 1);
    } else if (e.key === 'ArrowLeft' && currentPage > 1) {
      goToPage(currentPage - 1);
    }
  });

  loadPdf();

  /* 4. Easypaisa Donation Section */
  const EASYPAISA_NUMBER = '03495310676';

  const copyBtn = document.getElementById('copy-number-btn');
  const copyIcon = document.getElementById('copy-icon');
  const checkIcon = document.getElementById('check-icon');
  const copyBtnText = document.getElementById('copy-btn-text');

  const amountChips = document.querySelectorAll('.amount-chip');
  const customAmountInput = document.getElementById('custom-amount');
  const referenceForm = document.getElementById('reference-form');
  const senderNameInput = document.getElementById('sender-name');
  const tidInput = document.getElementById('tid-input');
  const saveRefBtn = document.getElementById('save-ref-btn');
  const referenceNoteBox = document.getElementById('reference-note-box');
  const referenceNoteDetails = document.getElementById('reference-note-details');

  let selectedAmount = 1000;
  let copyTimer = null;

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(EASYPAISA_NUMBER);
      } catch {
        const textarea = document.createElement('textarea');
        textarea.value = EASYPAISA_NUMBER;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      copyIcon.classList.add('hidden');
      checkIcon.classList.remove('hidden');
      copyBtnText.textContent = 'Copied';

      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copyIcon.classList.remove('hidden');
        checkIcon.classList.add('hidden');
        copyBtnText.textContent = 'Copy';
      }, 2500);
    });
  }

  amountChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedAmount = Number(chip.dataset.amount);
      customAmountInput.value = '';
      amountChips.forEach((btn) => btn.classList.remove('active'));
      chip.classList.add('active');
    });
  });

  if (customAmountInput) {
    customAmountInput.addEventListener('input', () => {
      if (customAmountInput.value.trim() !== '') {
        amountChips.forEach((btn) => btn.classList.remove('active'));
      } else {
        amountChips.forEach((btn) => {
          btn.classList.toggle('active', Number(btn.dataset.amount) === selectedAmount);
        });
      }
    });
  }

  if (tidInput && saveRefBtn) {
    tidInput.addEventListener('input', () => {
      saveRefBtn.disabled = tidInput.value.trim() === '';
    });
  }

  if (referenceForm) {
    referenceForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const tid = tidInput.value.trim();
      if (!tid) return;

      const customVal = Number(customAmountInput.value);
      const activeAmount =
        customAmountInput.value.trim() !== '' && customVal > 0
          ? customVal
          : selectedAmount;

      const sender = senderNameInput.value.trim() || 'Reader';
      const timestamp = new Date().toLocaleString();

      referenceNoteDetails.textContent = `Sender: ${sender} • Amount: PKR ${activeAmount.toLocaleString()} • TID: ${tid} (${timestamp})`;
      referenceNoteBox.classList.remove('hidden');
    });
  }
});