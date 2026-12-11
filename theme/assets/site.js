document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;
    const languageKey = 'copenhagen-crepes.language';
    const switcher = document.querySelector('[data-language-switch]');
    if (switcher) {
        const view = new URL(location.href);
        const explicit = view.searchParams.get('lang');
        let preferred;
        try { preferred = localStorage.getItem(languageKey); } catch { /* Storage is optional. */ }
        if (!['da', 'en'].includes(preferred)) {
            const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
            preferred = languages.map(code => code.toLowerCase().split('-')[0])
                .find(code => ['da', 'en'].includes(code)) || 'da';
        }
        // English static pages have their own path. Only negotiate a neutral Danish entry.
        if (!['da', 'en'].includes(explicit) && root.lang === 'da' && preferred === 'en') {
            location.replace(switcher.href + location.hash);
            return;
        }
        document.querySelectorAll('[data-language-switch]').forEach(link => {
            link.addEventListener('click', () => {
                try { localStorage.setItem(languageKey, link.hreflang); } catch { /* The URL still selects the language. */ }
                link.hash = location.hash;
            });
        });
    }
    // Keep font selections saved by earlier versions of the picker.
    const fontKey = 'copenhagen-crepes.heading-font';
    try {
        const savedFont = localStorage.getItem(fontKey);
        if (['dm-serif', 'dm-sans', 'italiana', 'lilita'].includes(savedFont)) root.dataset.siteFont = savedFont;
    } catch { /* Use the initial preview when storage is unavailable. */ }
    const home = document.querySelector('.homepage');
    if (!home) return;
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
    if (reviews) setupReviews(reviews);

    const masthead = home.querySelector('.site-masthead');
    const navigationSheet = home.querySelector('#navigation-sheet');
    navigationSheet?.addEventListener('click', event => {
        if (event.target.closest('a')) navigationSheet.hidePopover();
    });
    matchMedia('(max-width:740px)').addEventListener('change', () => navigationSheet?.hidePopover?.());

    home.classList.add('interactive');
    if (masthead) new ResizeObserver(() => {
        home.style.setProperty('--nav-height', masthead.offsetHeight + 'px');
    }).observe(masthead);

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
    const clientLogos = clientTrack?.querySelector('.client-group')?.children || [];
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
        const row = masthead?.querySelector('.navigation-row');
        const showDock = () => home.classList.add('dock-ready');
        if (scrollY > 0 || (location.hash && location.hash !== '#forside') ||
            motionPreference.matches || !matchMedia('(max-width:740px)').matches) {
            showDock();
        } else {
            row?.addEventListener('animationend', showDock, { once:true });
            window.addEventListener('scroll', showDock, { once:true, passive:true });
        }
        const landscapePoster = film.poster;
        const portrait = matchMedia('(max-aspect-ratio: 1/1)');
        const setPoster = () => { film.poster = portrait.matches ? film.dataset.portraitPoster : landscapePoster; };
        const stage = film.closest('.film-hero') || film.parentElement;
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

    const hero = home.querySelector(".film-hero, .page-hero");
    if (!hero || !masthead) return;
    const bookingSection = home.querySelector('#event');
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

function setupReviews(track) {
    const cards = [...track.children];
    const controls = track.nextElementSibling;
    const dots = controls?.querySelector('.guest-dots');
    const prev = controls?.querySelector('[data-review-prev]');
    const next = controls?.querySelector('[data-review-next]');
    const play = controls?.querySelector('[data-review-play]');
    if (!dots || !prev || !next || !play || !cards.length) return;
    const english = document.documentElement.lang === 'en';
    const wide = matchMedia('(min-width: 760px)');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let perPage = 1;
    let visible = false;
    let paused = motion.matches;
    let timer;

    function update() {
        const last = index === track.children.length - 1;
        prev.disabled = index === 0;
        next.disabled = last;
        play.textContent = paused || last ? '▶' : 'Ⅱ';
        play.setAttribute('aria-label', paused || last
            ? (english ? 'Play reviews' : 'Afspil anmeldelser')
            : (english ? 'Pause reviews' : 'Sæt anmeldelser på pause'));
        [...dots.children].forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === index)));
        clearTimeout(timer);
        if (visible && !paused && !last && !document.hidden &&
            !track.matches(':hover, :focus-within') && !dots.matches(':focus-within')) {
            timer = setTimeout(() => go(index + 1), 6500);
        }
    }

    function go(i, instant = false) {
        const page = track.children[i];
        if (!page) return;
        index = i;
        track.scrollTo({left: page.offsetLeft, behavior: instant || motion.matches ? 'instant' : 'smooth'});
        update();
    }

    function arrange() {
        const firstCard = index * perPage;
        perPage = wide.matches ? 2 : 1;
        track.replaceChildren();
        dots.replaceChildren();
        for (let start = 0; start < cards.length; start += perPage) {
            const page = document.createElement('div');
            page.className = 'guest-page';
            page.append(...cards.slice(start, start + perPage));
            track.append(page);
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.setAttribute('aria-label', (english ? 'Show review by ' : 'Vis anmeldelse fra ') + (cards[start].querySelector('strong')?.textContent || String(start+1)));
            dot.onclick = () => go(start / perPage);
            dots.append(dot);
        }
        go(Math.floor(firstCard / perPage), true);
    }
    prev.onclick = () => go(index - 1);
    next.onclick = () => go(index + 1);
    play.onclick = () => {
        if (index === track.children.length - 1) { paused = false; go(0); }
        else { paused = !paused; update(); }
    };
    track.addEventListener('scroll', () => {
        const step = track.children[1]?.offsetLeft - track.children[0].offsetLeft;
        if (!step) return;
        const i = Math.round(track.scrollLeft / step);
        if (i !== index && track.children[i]) { index = i; update(); }
    }, {passive: true});
    controls.hidden = false;
    arrange();
    wide.addEventListener('change', arrange);
    motion.addEventListener('change', () => { paused = motion.matches; update(); });
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(track);
    for (const event of ['pointerenter','pointerleave','focusin','focusout']) {
        track.addEventListener(event, () => requestAnimationFrame(update));
        dots.addEventListener(event, () => requestAnimationFrame(update));
    }
    document.addEventListener('visibilitychange', update);
}

// A browser may restore the previous document without loading its styles again.
window.addEventListener('pageshow', event => {
    if (!event.persisted || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const screen = document.querySelector('.crepe-arrival');
    if (screen) screen.replaceWith(screen.cloneNode(true));
});
