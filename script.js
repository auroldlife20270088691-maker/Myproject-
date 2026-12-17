/* =========================================================
   EMAIL FEEDBACK CONFIGURATION
   To receive real feedback emails in your inbox:
   1. Get a free Access Key from https://web3forms.com and paste it below.
   2. Or enter your email in recipientEmail for mailto fallback.
   ========================================================= */
const FEEDBACK_CONFIG = {
  web3formsAccessKey: '',
  recipientEmail: '',
};

document.addEventListener('DOMContentLoaded', () => {
  /* =========================================================
     1. Click Ripple Effect on Interactive Elements
     ========================================================= */
  document.addEventListener('click', (e) => {
    const target = e.target.closest('.ripple-target');
    if (!target || target.disabled) return;

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    const ripple = document.createElement('span');
    ripple.className = 'ripple-circle';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;

    target.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });

  /* =========================================================
     2. Scroll Reveal Observer
     ========================================================= */
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  /* =========================================================
     3. Smart Auto-Hide Header on Scroll Down / Show on Scroll Up
     ========================================================= */
  const navbar = document.getElementById('navbar');
  const settingsDrawer = document.getElementById('settings-drawer');
  let lastScrollY = window.scrollY;

  window.addEventListener(
    'scroll',
    () => {
      const currentY = window.scrollY;
      const drawerIsOpen = settingsDrawer.classList.contains('open');

      if (drawerIsOpen || currentY <= 60) {
        navbar.classList.remove('navbar--hidden');
      } else if (currentY > lastScrollY + 6) {
        navbar.classList.add('navbar--hidden');
      } else if (currentY < lastScrollY - 6) {
        navbar.classList.remove('navbar--hidden');
      }
      lastScrollY = Math.max(0, currentY);
    },
    { passive: true }
  );

  /* =========================================================
     4. Half-Screen Right-Side Settings & Feedback Drawer
     ========================================================= */
  const settingsOpenBtn = document.getElementById('settings-open-btn');
  const drawerCloseBtn = document.getElementById('drawer-close-btn');
  const drawerBackdrop = document.getElementById('drawer-backdrop');

  function toggleDrawer(open) {
    settingsDrawer.classList.toggle('open', open);
    drawerBackdrop.classList.toggle('open', open);
    settingsDrawer.setAttribute('aria-hidden', String(!open));
    drawerBackdrop.setAttribute('aria-hidden', String(!open));
    settingsOpenBtn.setAttribute('aria-expanded', String(open));
    if (open) navbar.classList.remove('navbar--hidden');
  }

  settingsOpenBtn.addEventListener('click', () => toggleDrawer(true));
  drawerCloseBtn.addEventListener('click', () => toggleDrawer(false));
  drawerBackdrop.addEventListener('click', () => toggleDrawer(false));

  settingsDrawer.querySelectorAll('.drawer-nav-pill').forEach((link) => {
    link.addEventListener('click', () => toggleDrawer(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && settingsDrawer.classList.contains('open')) {
      toggleDrawer(false);
    }
  });

  /* =========================================================
     5. Interactive Star Rating inside Settings Drawer
     ========================================================= */
  const starButtons = document.querySelectorAll('#drawer-star-group .rate-star-btn');
  const ratingFeedbackMsg = document.getElementById('rating-feedback-msg');
  const STORAGE_RATING_KEY = 'tmlfd_user_rating';

  function applySavedStars(rating) {
    starButtons.forEach((btn) => {
      const val = Number(btn.dataset.star);
      btn.classList.toggle('active', val <= rating);
    });
    if (rating > 0) {
      ratingFeedbackMsg.textContent = `Your saved rating: ${rating} / 5 stars`;
    }
  }

  const savedRating = Number(localStorage.getItem(STORAGE_RATING_KEY) || 0);
  if (savedRating > 0) applySavedStars(savedRating);

  starButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const rating = Number(btn.dataset.star);
      localStorage.setItem(STORAGE_RATING_KEY, String(rating));
      applySavedStars(rating);
    });
  });

  /* =========================================================
     6. Real Email Feedback Form
     ========================================================= */
  const feedbackForm = document.getElementById('feedback-form');
  const feedbackName = document.getElementById('feedback-name');
  const feedbackEmail = document.getElementById('feedback-email');
  const feedbackMessage = document.getElementById('feedback-message');
  const feedbackSubmitBtn = document.getElementById('feedback-submit-btn');
  const feedbackStatus = document.getElementById('feedback-status');

  function showFeedbackStatus(message, type) {
    feedbackStatus.textContent = message;
    feedbackStatus.className = `feedback-status ${type}`;
    feedbackStatus.classList.remove('hidden');
  }

  feedbackForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = feedbackName.value.trim();
    const email = feedbackEmail.value.trim();
    const message = feedbackMessage.value.trim();
    if (!name || !message) return;

    const key = FEEDBACK_CONFIG.web3formsAccessKey.trim();
    const recipient = FEEDBACK_CONFIG.recipientEmail.trim();

    if (key) {
      feedbackSubmitBtn.disabled = true;
      feedbackSubmitBtn.textContent = 'Sending...';
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: key,
            subject: `Book Feedback — The Man Looking For Death (${name})`,
            from_name: name,
            email: email || 'reader@no-reply.local',
            message,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          showFeedbackStatus('Thank you! Your feedback has been sent via email.', 'success');
          feedbackForm.reset();
        } else {
          showFeedbackStatus('Unable to send email right now. Please try again later.', 'error');
        }
      } catch {
        showFeedbackStatus('Network error while sending email. Check your connection.', 'error');
      } finally {
        feedbackSubmitBtn.disabled = false;
        feedbackSubmitBtn.textContent = 'Send Feedback';
      }
      return;
    }

    if (recipient) {
      const subject = encodeURIComponent(`Feedback: The Man Looking For Death (${name})`);
      const body = encodeURIComponent(
        `Name: ${name}\nReply Email: ${email || 'Not provided'}\n\nMessage:\n${message}`
      );
      window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
      showFeedbackStatus('Opening your email app to send your feedback.', 'success');
      return;
    }

    showFeedbackStatus(
      'Email receiver is not configured yet. Add your free Web3Forms key or email address at the top of script.js to deliver real emails.',
      'error'
    );
  });

  /* =========================================================
     7. Original Book Cover Fallback
     ========================================================= */
  const coverImage = document.getElementById('cover-image');
  const coverMissing = document.getElementById('cover-missing');
  if (coverImage && coverMissing) {
    coverImage.addEventListener('error', () => {
      coverImage.classList.add('hidden');
      coverMissing.classList.remove('hidden');
    });
  }

  /* =========================================================
     8. Synthesized Paper Page-Turn Sound (Web Audio API)
     ========================================================= */
  let soundEnabled = true;
  let audioCtx = null;

  const drawerSoundToggle = document.getElementById('drawer-sound-toggle');
  const toolbarSoundBtn = document.getElementById('sound-toggle-btn');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const iconSoundOff = document.getElementById('icon-sound-off');

  function syncSoundUI() {
    drawerSoundToggle.classList.toggle('active', soundEnabled);
    drawerSoundToggle.setAttribute('aria-checked', String(soundEnabled));
    iconSoundOn.classList.toggle('hidden', !soundEnabled);
    iconSoundOff.classList.toggle('hidden', soundEnabled);
    toolbarSoundBtn.setAttribute(
      'aria-label',
      soundEnabled ? 'Mute page turn sound' : 'Enable page turn sound'
    );
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    syncSoundUI();
  }

  drawerSoundToggle.addEventListener('click', toggleSound);
  toolbarSoundBtn.addEventListener('click', toggleSound);

  function playPageTurnSound() {
    if (!soundEnabled) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const duration = 0.16;
      const sampleRate = audioCtx.sampleRate;
      const bufferSize = Math.floor(sampleRate * duration);
      const buffer = audioCtx.createBuffer(1, bufferSize, sampleRate);
      const data = buffer.getChannelData(0);

      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const noise = audioCtx.createBufferSource();
      noise.buffer = buffer;

      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1900, audioCtx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(850, audioCtx.currentTime + duration);
      filter.Q.value = 1.4;

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.14, audioCtx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      noise.start();
    } catch {
      // Ignore audio errors if blocked by browser policy
    }
  }

  /* =========================================================
     9. Full-Page Fit + Swipeable PDF Reader
     ========================================================= */
  const PDF_URL = './book.pdf';
  const MIN_ZOOM = 0.6;
  const MAX_ZOOM = 2.4;
  const ZOOM_STEP = 0.2;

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
  const fitPageBtn = document.getElementById('fit-page-btn');
  const zoomReadout = document.getElementById('zoom-readout');
  const fullscreenBtn = document.getElementById('fullscreen-btn');
  const iconExpand = document.getElementById('icon-expand');
  const iconCompress = document.getElementById('icon-compress');

  let pdfDoc = null;
  let numPages = 0;
  let currentPage = 1;
  let fitMode = true;
  let manualScale = 1.2;
  let activeRenderTask = null;
  let hasError = false;
  let isLoading = true;

  function updateToolbarState() {
    zoomReadout.textContent = fitMode ? 'Fit' : `${Math.round(manualScale * 100)}%`;
    fitPageBtn.classList.toggle('active', fitMode);
    readerViewport.classList.toggle('zoomed', !fitMode && manualScale > 1.05);

    const disabledAll = isLoading || hasError || !pdfDoc;
    prevBtn.disabled = disabledAll || currentPage <= 1;
    nextBtn.disabled = disabledAll || currentPage >= numPages;
    pageInput.disabled = disabledAll;
    zoomOutBtn.disabled = disabledAll || (!fitMode && manualScale <= MIN_ZOOM);
    zoomInBtn.disabled = disabledAll || (!fitMode && manualScale >= MAX_ZOOM);
    fitPageBtn.disabled = disabledAll;
  }

  function showReaderState(state) {
    readerLoading.classList.toggle('hidden', state !== 'loading');
    readerError.classList.toggle('hidden', state !== 'error');
    canvasWrap.classList.toggle('hidden', state !== 'ready');
  }

  async function renderPage(pageNumber, direction = '') {
    if (!pdfDoc || !canvas) return;

    try {
      const page = await pdfDoc.getPage(pageNumber);
      const unscaled = page.getViewport({ scale: 1 });

      let renderScale = manualScale;
      if (fitMode) {
        const availW = Math.max(240, readerViewport.clientWidth - 28);
        const availH = Math.max(300, readerViewport.clientHeight - 28);
        renderScale = Math.min(availW / unscaled.width, availH / unscaled.height);
        manualScale = Number(renderScale.toFixed(2));
      }

      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: renderScale });
      const context = canvas.getContext('2d');

      canvas.width = Math.floor(viewport.width * pixelRatio);
      canvas.height = Math.floor(viewport.height * pixelRatio);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      if (activeRenderTask) activeRenderTask.cancel();

      const transform =
        pixelRatio !== 1 ? [pixelRatio, 0, 0, pixelRatio, 0, 0] : undefined;

      const renderTask = page.render({ canvasContext: context, viewport, transform });
      activeRenderTask = renderTask;
      await renderTask.promise;

      if (direction === 'next' || direction === 'prev') {
        canvasWrap.classList.remove('slide-next', 'slide-prev');
        void canvasWrap.offsetWidth;
        canvasWrap.classList.add(direction === 'next' ? 'slide-next' : 'slide-prev');
      }
    } catch (err) {
      if (err && err.name !== 'RenderingCancelledException') {
        console.error('Page render error:', err);
      }
    }
  }

  function goToPage(pageNum, playAudio = true) {
    if (!numPages) return;
    const clamped = Math.max(1, Math.min(numPages, pageNum));
    if (clamped === currentPage) return;

    const direction = clamped > currentPage ? 'next' : 'prev';
    currentPage = clamped;
    pageInput.value = String(clamped);
    updateToolbarState();
    if (playAudio) playPageTurnSound();
    renderPage(clamped, direction);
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
        'PDF.js library could not be loaded. Check your internet connection and reload.';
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
      fitMode = true;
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
        'Unable to load book.pdf. Make sure book.pdf is uploaded in the same folder as index.html.';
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
    fitMode = false;
    manualScale = Math.min(MAX_ZOOM, Number((manualScale + ZOOM_STEP).toFixed(2)));
    updateToolbarState();
    renderPage(currentPage);
  });

  zoomOutBtn.addEventListener('click', () => {
    fitMode = false;
    manualScale = Math.max(MIN_ZOOM, Number((manualScale - ZOOM_STEP).toFixed(2)));
    updateToolbarState();
    renderPage(currentPage);
  });

  fitPageBtn.addEventListener('click', () => {
    fitMode = true;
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
    if (fitMode && pdfDoc) setTimeout(() => renderPage(currentPage), 120);
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (!fitMode || !pdfDoc) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => renderPage(currentPage), 160);
  });

  /* Touch Swipe Support for Mobile Page Turning */
  let touchStartX = 0;
  let touchStartY = 0;

  readerViewport.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  readerViewport.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1 || !pdfDoc || hasError || isLoading) return;
      if (readerViewport.scrollWidth > readerViewport.clientWidth + 12) return;

      const deltaX = e.changedTouches[0].clientX - touchStartX;
      const deltaY = e.changedTouches[0].clientY - touchStartY;

      if (Math.abs(deltaX) > 52 && Math.abs(deltaX) > Math.abs(deltaY) * 1.35) {
        if (deltaX < 0 && currentPage < numPages) {
          goToPage(currentPage + 1);
        } else if (deltaX > 0 && currentPage > 1) {
          goToPage(currentPage - 1);
        }
      }
    },
    { passive: true }
  );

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

  /* =========================================================
     10. Easypaisa Donation Section
     ========================================================= */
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