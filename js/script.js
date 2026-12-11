/**
 * Samiksha Marutiappa Ravankole — Portfolio Interactions
 * Pure Vanilla JavaScript (ES6+)
 */

(function () {
  'use strict';

  const THEME_STORAGE_KEY = 'samiksha-portfolio-theme';

  /**
   * Apply theme immediately before paint to prevent color flash.
   * @param {'light' | 'dark'} theme
   */
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  function getPreferredTheme() {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch (_) {
      // Ignore storage access errors in restricted contexts
    }
    return 'light';
  }

  applyTheme(getPreferredTheme());

  document.addEventListener('DOMContentLoaded', () => {
    document.documentElement.classList.add('js-ready');

    initThemeToggle();
    initMobileMenu();
    initActiveNavHighlight();
    initScrollControls();
    initScrollReveal();
    initProjectFilters();
    initPreviewModal();
    initCopyButtons();
    initContactForm();
  });

  /**
   * Dark / Light Theme Toggle
   */
  function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;

    const updateAriaLabel = () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      toggleBtn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      toggleBtn.setAttribute('aria-pressed', String(isDark));
    };

    updateAriaLabel();

    toggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch (_) {
        // Ignore storage write errors
      }
      updateAriaLabel();
    });
  }

  /**
   * Responsive Mobile Hamburger Drawer
   */
  function initMobileMenu() {
    const menuToggle = document.getElementById('mobile-menu-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    if (!menuToggle || !mobileNav) return;

    const closeMenu = () => {
      mobileNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation menu');
    };

    menuToggle.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && mobileNav.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        mobileNav.classList.contains('open') &&
        !mobileNav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }
    });
  }

  /**
   * Ensure active navigation link matches the current page or visible section (scroll-spy)
   */
  function initActiveNavHighlight() {
    const currentFile = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = Array.from(
      document.querySelectorAll('.nav-desktop .nav-link, .mobile-nav .nav-link')
    );

    const setActiveHref = (targetHref) => {
      navLinks.forEach((link) => {
        const href = link.getAttribute('href');
        const isMatch = href === targetHref;
        link.classList.toggle('active', isMatch);
        if (isMatch) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    if (currentFile !== 'index.html') {
      setActiveHref(currentFile);
      return;
    }

    const sectionIds = [
      'home',
      'about',
      'skills',
      'projects',
      'experience',
      'certifications',
      'resume',
      'contact',
    ];
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (!sections.length) {
      setActiveHref('#home');
      return;
    }

    const updateScrollSpy = () => {
      const scrollMarker = (window.scrollY || window.pageYOffset) + 140;
      let activeId = sections[0].id;
      for (const section of sections) {
        if (section.offsetTop <= scrollMarker) {
          activeId = section.id;
        }
      }
      setActiveHref(`#${activeId}`);
    };

    updateScrollSpy();
    window.addEventListener('scroll', updateScrollSpy, { passive: true });
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash;
      if (hash && sectionIds.includes(hash.slice(1))) {
        setActiveHref(hash);
      } else {
        updateScrollSpy();
      }
    });
  }

  /**
   * Sticky Header Shadow + Back-to-Top Button
   */
  function initScrollControls() {
    const header = document.getElementById('site-header');
    const backToTopBtn = document.getElementById('back-to-top');

    const handleScroll = () => {
      const y = window.scrollY || window.pageYOffset;
      if (header) {
        header.classList.toggle('scrolled', y > 16);
      }
      if (backToTopBtn) {
        backToTopBtn.classList.toggle('visible', y > 320);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  }

  /**
   * Scroll Reveal Animations with IntersectionObserver
   */
  function initScrollReveal() {
    const revealEls = document.querySelectorAll('.reveal');
    if (!revealEls.length) return;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  /**
   * Project Category Filtering (projects.html)
   */
  function initProjectFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn[data-filter]');
    const projectCards = document.querySelectorAll('#projects-grid .project-card');
    if (!filterButtons.length || !projectCards.length) return;

    filterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-filter');

        filterButtons.forEach((other) => {
          const isActive = other === btn;
          other.classList.toggle('active', isActive);
          other.setAttribute('aria-pressed', String(isActive));
        });

        projectCards.forEach((card) => {
          const categories = (card.getAttribute('data-category') || '').split(/\s+/);
          const matches = filter === 'all' || categories.includes(filter);
          card.classList.toggle('is-hidden', !matches);
          if (matches) {
            card.classList.add('revealed');
          }
        });
      });
    });
  }

  /**
   * Accessible Certificate, Screenshot & PDF Document Preview Modal
   */
  function initPreviewModal() {
    const modal = document.getElementById('preview-modal');
    const closeBtn = document.getElementById('modal-close');
    const modalTitle = document.getElementById('modal-title');
    const modalImg = document.getElementById('modal-img');
    const modalPdf = document.getElementById('modal-pdf');
    const modalNote = document.getElementById('modal-note');
    const modalActions = document.getElementById('modal-actions');
    const modalOpenTab = document.getElementById('modal-open-tab');
    const modalDownload = document.getElementById('modal-download');
    const triggers = document.querySelectorAll('.modal-trigger');

    if (!modal || !closeBtn || !modalTitle || !modalImg || !modalNote || !triggers.length) {
      return;
    }

    let lastFocused = null;

    const resetMedia = () => {
      modalImg.removeAttribute('src');
      modalImg.alt = '';
      modalImg.hidden = true;

      if (modalPdf) {
        modalPdf.removeAttribute('src');
        modalPdf.hidden = true;
      }

      if (modalActions) {
        modalActions.hidden = true;
      }
    };

    const closeModal = () => {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      resetMedia();
      if (lastFocused) {
        lastFocused.focus();
      }
    };

    triggers.forEach((btn) => {
      btn.addEventListener('click', () => {
        lastFocused = btn;
        const title = btn.getAttribute('data-modal-title') || 'Preview';
        const imgSrc = btn.getAttribute('data-modal-img') || '';
        const pdfSrc = btn.getAttribute('data-modal-pdf') || '';
        const downloadName = btn.getAttribute('data-modal-download') || '';
        const note = btn.getAttribute('data-modal-note') || '';

        modalTitle.textContent = title;
        resetMedia();

        if (pdfSrc && modalPdf) {
          modalPdf.src = `${pdfSrc}#view=FitH`;
          modalPdf.title = title;
          modalPdf.hidden = false;
          if (modalActions && modalOpenTab && modalDownload) {
            modalOpenTab.href = pdfSrc;
            modalDownload.href = pdfSrc;
            if (downloadName) {
              modalDownload.setAttribute('download', downloadName);
            } else {
              modalDownload.removeAttribute('download');
            }
            modalActions.hidden = false;
          }
        } else if (imgSrc) {
          modalImg.src = imgSrc;
          modalImg.alt = title;
          modalImg.hidden = false;
        }

        modalNote.textContent = note;

        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        closeBtn.focus();
      });
    });

    closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (event) => {
      if (event.target === modal) {
        closeModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && modal.classList.contains('open')) {
        closeModal();
      }
    });
  }

  /**
   * Copy-to-Clipboard Helper Buttons (contact.html)
   */
  function initCopyButtons() {
    const copyButtons = document.querySelectorAll('.copy-btn[data-copy]');
    if (!copyButtons.length) return;

    copyButtons.forEach((btn) => {
      btn.addEventListener('click', async () => {
        const text = btn.getAttribute('data-copy');
        if (!text) return;

        const originalText = btn.textContent;
        const copied = await copyTextToClipboard(text);
        btn.textContent = copied ? 'Copied' : 'Unavailable';
        setTimeout(() => {
          btn.textContent = originalText;
        }, 1800);
      });
    });
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fallback below
      }
    }

    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();

    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(helper);
    return ok;
  }

  const FORMSPREE_ENDPOINT = 'https://formspree.io/f/meakaokv';

  /**
   * Contact Form Validation & Real Formspree Submission
   */
  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const endpoint = form.getAttribute('action') || FORMSPREE_ENDPOINT;
    const submitBtn = document.getElementById('contact-submit-btn');
    const statusBox = document.getElementById('form-status');
    const honeypotInput = document.getElementById('_gotcha');
    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : 'Send Message';
    let isSubmitting = false;
    let lastSubmittedAt = 0;

    const fields = {
      fullName: {
        input: document.getElementById('full-name'),
        error: document.getElementById('error-full-name'),
        validate: (val) => {
          if (!val) return 'Please enter your full name.';
          if (val.length < 2) return 'Full name must be at least 2 characters.';
          if (val.length > 100) return 'Full name must be 100 characters or fewer.';
          return '';
        },
      },
      email: {
        input: document.getElementById('email'),
        error: document.getElementById('error-email'),
        validate: (val) => {
          if (!val) return 'Please enter your email address.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val) || val.length > 150) {
            return 'Please enter a valid email address.';
          }
          return '';
        },
      },
      subject: {
        input: document.getElementById('subject'),
        error: document.getElementById('error-subject'),
        validate: (val) => {
          if (!val) return 'Please enter a subject.';
          if (val.length < 3) return 'Subject must be at least 3 characters.';
          if (val.length > 150) return 'Subject must be 150 characters or fewer.';
          return '';
        },
      },
      message: {
        input: document.getElementById('message'),
        error: document.getElementById('error-message'),
        validate: (val) => {
          if (!val) return 'Please enter your message.';
          if (val.length < 10) return 'Message must be at least 10 characters.';
          if (val.length > 3000) return 'Message must be 3000 characters or fewer.';
          return '';
        },
      },
    };

    function validateField(key) {
      const field = fields[key];
      const value = field.input.value.trim();
      const message = field.validate(value);
      field.error.textContent = message;
      field.input.setAttribute('aria-invalid', message ? 'true' : 'false');
      return !message;
    }

    function setLoadingState(loading) {
      isSubmitting = loading;
      if (!submitBtn) return;
      submitBtn.disabled = loading;
      submitBtn.setAttribute('aria-busy', loading ? 'true' : 'false');
      if (loading) {
        submitBtn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span> Sending...';
      } else {
        submitBtn.innerHTML = originalBtnHtml;
      }
    }

    function showStatus(kind, headingText, detailText) {
      statusBox.className = `form-status ${kind} visible`;
      statusBox.innerHTML = '';

      const inner = document.createElement('div');
      inner.className = 'form-status-inner';

      const svgNS = 'http://www.w3.org/2000/svg';
      const icon = document.createElementNS(svgNS, 'svg');
      icon.setAttribute('viewBox', '0 0 24 24');
      icon.setAttribute('fill', 'none');
      icon.setAttribute('stroke', 'currentColor');
      icon.setAttribute('stroke-width', '2.2');
      icon.setAttribute('stroke-linecap', 'round');
      icon.setAttribute('stroke-linejoin', 'round');
      icon.setAttribute('aria-hidden', 'true');
      icon.setAttribute('class', 'form-status-icon');

      if (kind === 'success') {
        const circle = document.createElementNS(svgNS, 'circle');
        circle.setAttribute('cx', '12');
        circle.setAttribute('cy', '12');
        circle.setAttribute('r', '10');
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', 'm9 12 2 2 4-4');
        icon.appendChild(circle);
        icon.appendChild(path);
      } else {
        const circle = document.createElementNS(svgNS, 'circle');
        circle.setAttribute('cx', '12');
        circle.setAttribute('cy', '12');
        circle.setAttribute('r', '10');
        const line1 = document.createElementNS(svgNS, 'line');
        line1.setAttribute('x1', '12');
        line1.setAttribute('y1', '8');
        line1.setAttribute('x2', '12');
        line1.setAttribute('y2', '12');
        const line2 = document.createElementNS(svgNS, 'line');
        line2.setAttribute('x1', '12');
        line2.setAttribute('y1', '16');
        line2.setAttribute('x2', '12.01');
        line2.setAttribute('y2', '16');
        icon.appendChild(circle);
        icon.appendChild(line1);
        icon.appendChild(line2);
      }

      const content = document.createElement('div');
      const pHead = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = headingText;
      pHead.appendChild(strong);
      content.appendChild(pHead);

      if (detailText) {
        const pDetail = document.createElement('p');
        pDetail.style.marginTop = '4px';
        pDetail.style.fontSize = '0.9rem';
        pDetail.textContent = detailText;
        content.appendChild(pDetail);
      }

      inner.appendChild(icon);
      inner.appendChild(content);
      statusBox.appendChild(inner);
    }

    Object.keys(fields).forEach((key) => {
      fields[key].input.addEventListener('input', () => {
        if (fields[key].input.getAttribute('aria-invalid') === 'true') {
          validateField(key);
        }
      });
      fields[key].input.addEventListener('blur', () => validateField(key));
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (isSubmitting) return;

      // Basic spam prevention: reject if hidden honeypot field was filled
      if (honeypotInput && honeypotInput.value.trim() !== '') {
        showStatus('error', 'Unable to send message.', 'Spam check failed. Please refresh and try again.');
        return;
      }

      // Prevent rapid duplicate submissions within 10 seconds after a successful send
      if (lastSubmittedAt && Date.now() - lastSubmittedAt < 10000) {
        showStatus(
          'notice',
          'Please wait a few seconds before sending another message.',
          'Your previous message was already delivered.'
        );
        return;
      }

      const results = Object.keys(fields).map((key) => validateField(key));
      const allValid = results.every(Boolean);

      if (!allValid) {
        const firstInvalid = Object.values(fields).find(
          (f) => f.input.getAttribute('aria-invalid') === 'true'
        );
        if (firstInvalid) firstInvalid.input.focus();
        showStatus('error', 'Please fill out all required fields.', 'Check the highlighted fields above before sending.');
        return;
      }

      const fullName = fields.fullName.input.value.trim();
      const email = fields.email.input.value.trim();
      const subject = fields.subject.input.value.trim();
      const message = fields.message.input.value.trim();

      const payload = {
        name: fullName,
        email,
        _replyto: email,
        subject,
        _subject: `Portfolio Inquiry: ${subject} — ${fullName}`,
        message,
        _gotcha: '',
      };

      setLoadingState(true);
      statusBox.className = 'form-status';
      statusBox.innerHTML = '';

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });

        let data = null;
        try {
          data = await response.json();
        } catch (_) {
          data = null;
        }

        if (response.ok && (!data || data.ok !== false)) {
          lastSubmittedAt = Date.now();
          showStatus(
            'success',
            'Message sent successfully!',
            'Thank you for reaching out. Your message has been sent and I will respond shortly.'
          );
          form.reset();
          Object.keys(fields).forEach((key) => {
            fields[key].input.setAttribute('aria-invalid', 'false');
            fields[key].error.textContent = '';
          });
          return;
        }

        const fieldMap = {
          name: 'fullName',
          email: 'email',
          subject: 'subject',
          message: 'message',
        };
        if (data && Array.isArray(data.errors)) {
          data.errors.forEach((err) => {
            const targetKey = fieldMap[err.field];
            if (targetKey && fields[targetKey]) {
              fields[targetKey].error.textContent = err.message || 'Invalid value.';
              fields[targetKey].input.setAttribute('aria-invalid', 'true');
            }
          });
        }

        const errorDetail =
          (data && Array.isArray(data.errors) && data.errors.map((e) => e.message).filter(Boolean).join(' ')) ||
          (data && data.error) ||
          'Form submission failed. Please verify your entries and try again.';

        showStatus('error', 'Could not send message.', errorDetail);
      } catch (_) {
        showStatus(
          'error',
          'Could not send message.',
          'A network error occurred while connecting to Formspree. Please check your internet connection and try again.'
        );
      } finally {
        setLoadingState(false);
      }
    });
  }
})();
