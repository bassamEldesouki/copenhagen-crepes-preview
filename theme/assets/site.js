document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;
    // Keep font selections saved by earlier versions of the picker.
    const fontKey = 'copenhagen-crepes.heading-font';
    try {
        const savedFont = localStorage.getItem(fontKey);
        if (['dm-serif', 'dm-sans', 'italiana', 'lilita'].includes(savedFont)) root.dataset.siteFont = savedFont;
    } catch { /* Use the initial preview when storage is unavailable. */ }
    const home = document.querySelector('.homepage');
    if (!home) return;
    const dialog = home.querySelector('dialog#booking');
    const topic = dialog?.querySelector('[name="topic"]');
    const fields = dialog?.querySelector('[data-event-fields]');
    const picker = home.querySelector('#design-picker');
    const pickerTrigger = home.querySelector('.picker-trigger');
    pickerTrigger.addEventListener('click', event => {
        event.preventDefault();
        picker.showModal();
    });
    picker.addEventListener('click', event => {
        if (event.target !== picker) return;
        const bounds = picker.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) picker.close();
    });
    const fontChoices = picker.querySelectorAll('input[name="site-font"]');
    fontChoices.forEach(choice => {
        if (choice.value === root.dataset.siteFont) choice.checked = true;
        choice.addEventListener('change', () => {
            root.dataset.siteFont = choice.value;
            try { localStorage.setItem(fontKey, choice.value); } catch { /* Storage is optional. */ }
        });
    });
    const reviews = home.querySelector('#review-list');
    if (reviews && reviews.children.length > 1) {
        const cards = Array.from(reviews.children);
        const controls = home.querySelector('.review-controls');
        const dots = cards.map((card, index) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.setAttribute('aria-controls', reviews.id);
            dot.setAttribute('aria-label', card.querySelector('.review-select').getAttribute('aria-label'));
            dot.addEventListener('click', () => featureReview(index));
            controls.append(dot);
            return dot;
        });
        let current = 0;

        function featureReview(index, focusCard = false) {
            current = (index + cards.length) % cards.length;
            for (let offset = 0; offset < cards.length; offset++) {
                const card = cards[(current + offset) % cards.length];
                reviews.append(card);
                card.hidden = offset > 2;
                card.querySelector('.review-select').hidden = offset === 0;
            }
            dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === current)));
            if (focusCard) {
                cards[current].focus({ preventScroll: true });
                if (cards[current].getBoundingClientRect().top < 0) {
                    reviews.scrollIntoView({ block: 'start' });
                }
            }
        }

        cards.forEach((card, index) => {
            card.querySelector('.review-select').addEventListener('click', () => featureReview(index, true));
        });
        controls.addEventListener('keydown', event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            featureReview(current + (event.key === 'ArrowRight' ? 1 : -1));
            dots[current].focus();
        });
        featureReview(0);
        controls.hidden = false;
    }

    const masthead = home.querySelector('.site-masthead');
    const nav = masthead.querySelector('.primary-nav');
    const sideBooking = home.querySelector('.crepe-booking');
    const tabs = [...nav.querySelectorAll('a'), ...home.querySelectorAll('.sheet-links a'), sideBooking];
    const pancakesTab = nav.querySelector('.nav-pancakes');
    const pancakesSection = home.querySelector(pancakesTab.hash);
    const doughSection = home.querySelector('#pandekagedej');
    const bookingSection = home.querySelector('#event');
    const contactSection = home.querySelector('#kontakt');
    const storySection = home.querySelector('#om-os');
    const navigationSheet = home.querySelector('#navigation-sheet');
    navigationSheet.addEventListener('click', event => {
        if (event.target.closest('a')) navigationSheet.hidePopover();
    });
    matchMedia('(max-width:740px)').addEventListener('change', () => navigationSheet.hidePopover?.());

    function updateDock() {
        if (!pancakesSection) return;
        const marker = Math.max(masthead.offsetHeight + 20, innerHeight * .35);
        const containsMarker = section => {
            const rect = section.getBoundingClientRect();
            return rect.top <= marker && rect.bottom > marker;
        };
        let active = null;
        const atBottom = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight;
        if (atBottom && location.hash === '#event' && bookingSection.getBoundingClientRect().bottom > 0) {
            active = sideBooking;
        } else if (containsMarker(contactSection) || atBottom) {
            active = nav.querySelector('[href="#kontakt"]');
        } else if (containsMarker(storySection)) {
            active = nav.querySelector('.nav-about');
        } else if (containsMarker(bookingSection)) {
            active = sideBooking;
        } else if (containsMarker(pancakesSection) && (location.hash === pancakesTab.hash || !containsMarker(doughSection))) {
            active = pancakesTab;
        } else if (containsMarker(doughSection)) {
            active = nav.querySelector('[href="#pandekagedej"]');
        }
        tabs.forEach(tab => {
            const current = active && tab.href === active.href ? 'location' : null;
            if (tab.getAttribute('aria-current') === current) return;
            if (current) tab.setAttribute('aria-current', current);
            else tab.removeAttribute('aria-current');
        });
    }
    let pendingDockFrame = 0;
    function scheduleDockUpdate() {
        if (pendingDockFrame) return;
        pendingDockFrame = requestAnimationFrame(() => { pendingDockFrame = 0; updateDock(); });
    }
    window.addEventListener('scroll', scheduleDockUpdate, { passive: true });
    window.addEventListener('resize', scheduleDockUpdate);
    window.addEventListener('hashchange', scheduleDockUpdate);
    window.addEventListener('pageshow', scheduleDockUpdate);
    updateDock();

    const updateFields = () => {
        const workshop = topic.value === 'workshop';
        fields.hidden = topic.value !== 'event' && !workshop;
        const workshopFields = dialog.querySelector('[data-workshop-fields]');
        workshopFields.hidden = !workshop;
        workshopFields.querySelectorAll('input').forEach(input => { input.disabled = !workshop; });
        const buyingDough = topic.value === 'dej';
        dialog.querySelector('#inquiry-title').textContent = workshop ? 'Book en workshop' : buyingDough ? 'Køb pandekagedej' : 'Skriv til os';
        dialog.querySelector('[data-dough-field]').hidden = !buyingDough;
        dialog.querySelector('[name="quantity"]').disabled = !buyingDough;
        dialog.querySelector('.dialog-submit').textContent = buyingDough ? 'Send bestilling ↗' : 'Send forespørgsel ↗';
        dialog.querySelector('[name="details"]').placeholder = buyingDough ? 'Eventuelle ønsker til din bestilling' : '';
        fields.querySelectorAll('input').forEach(input => { input.disabled = fields.hidden; });
    };

    home.classList.add('interactive');
    new ResizeObserver(() => {
        home.style.setProperty('--nav-height', masthead.offsetHeight + 'px');
    }).observe(masthead);

    if (topic) updateFields();
    topic?.addEventListener('change', updateFields);
    home.addEventListener('click', event => {
        const trigger = event.target.closest('[data-inquiry], .book');
        if (trigger && dialog) {
            event.preventDefault();
            topic.value = trigger.dataset.inquiry || 'event';
            dialog.querySelectorAll('[role="alert"], [role="status"]').forEach(el => { el.hidden = true; });
            updateFields();
            dialog.showModal();
        }
        if (event.target === dialog) dialog.close();
    });
    dialog?.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    if (location.hash === '#booking') dialog?.showModal();

    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    const heroVideo = home.querySelector('.page-hero-video');
    if (heroVideo) {
        let visible = false;
        const syncPlayback = () => {
            if (visible && !document.hidden && !motionPreference.matches) {
                heroVideo.play().catch(() => { /* The poster remains visible if autoplay is blocked. */ });
            } else {
                heroVideo.pause();
            }
        };
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            syncPlayback();
        }).observe(heroVideo.parentElement);
        document.addEventListener('visibilitychange', syncPlayback);
        motionPreference.addEventListener('change', syncPlayback);
    }
    const clientTrack = home.querySelector('.client-track');
    const clientLogos = clientTrack?.querySelector('.client-group').children;
    let selectedLogo = 0;
    let logoSlide;
    home.querySelectorAll('[data-client-step]').forEach(button => {
        button.hidden = clientLogos.length < 2;
        button.addEventListener('click', () => {
            const count = clientLogos.length;
            const direction = Number(button.dataset.clientStep);
            const offset = clientTrack.parentElement.getBoundingClientRect().left - clientTrack.getBoundingClientRect().left;
            const position = offset / clientLogos[0].getBoundingClientRect().width;
            const next = (selectedLogo + direction + count) % count;
            const translate = index => 'translateX(' + (-50 * index / count) + '%)';
            logoSlide?.cancel();
            clientTrack.style.transform = translate(next);
            if (!motionPreference.matches) {
                let start = position;
                if (direction > 0 && start > next) start -= count;
                if (direction < 0 && start < next) start += count;
                // Animate within the two repeated groups, including the last-to-first step.
                const shift = start < 0 ? count : 0;
                logoSlide = clientTrack.animate([
                    { transform: translate(start + shift) },
                    { transform: translate(next + shift) }
                ], { duration: 300, easing: 'ease-out' });
            }
            selectedLogo = next;
        });
    });

    const film = home.querySelector('#crepe-film');
    if (film) {
        const row = masthead.querySelector('.navigation-row');
        const showDock = () => home.classList.add('dock-ready');
        if (scrollY > 0 || (location.hash && location.hash !== '#forside') ||
            motionPreference.matches || !matchMedia('(max-width:740px)').matches) {
            showDock();
        } else {
            row.addEventListener('animationend', showDock, { once:true });
            window.addEventListener('scroll', showDock, { once:true, passive:true });
        }
        const landscapePoster = film.poster;
        const portrait = matchMedia('(max-aspect-ratio: 1/1)');
        const setPoster = () => { film.poster = portrait.matches ? film.dataset.portraitPoster : landscapePoster; };
        const stage = film.closest('.film-hero');
        let replayTimer;
        const clearEnding = () => {
            clearTimeout(replayTimer);
            stage.classList.remove('playing-outro');
        };
        const applyPlayback = () => {
            if (motionPreference.matches) {
                clearEnding();
                film.pause();
            } else {
                film.play().catch(() => { /* Keep the poster when autoplay is unavailable. */ });
            }
        };
        film.addEventListener('ended', () => {
            if (motionPreference.matches) return;
            stage.classList.add('playing-outro');
            replayTimer = setTimeout(() => {
                clearEnding();
                film.currentTime = 0;
                applyPlayback();
            }, 950);
        });
        setPoster();
        applyPlayback();
        motionPreference.addEventListener('change', applyPlayback);
        portrait.addEventListener('change', () => {
            clearEnding();
            setPoster();
            film.load();
            applyPlayback();
        });
    }

    const hero = home.querySelector("main > :first-child");
    let visibilityObserver;
    new ResizeObserver(() => {
        visibilityObserver?.disconnect();
        const top = masthead.offsetHeight + (parseFloat(getComputedStyle(masthead).top) || 0);
        visibilityObserver = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (entry.target === hero) {
                    home.classList.toggle('past-hero', !entry.isIntersecting && entry.boundingClientRect.top < 0);
                } else {
                    home.classList.toggle('booking-in-view', entry.isIntersecting);
                }
            }
        }, { rootMargin: '-' + (top + 1) + 'px 0px 0px' });
        visibilityObserver.observe(hero);
        if (bookingSection) visibilityObserver.observe(bookingSection);
    }).observe(masthead);
});
