// Adressevælger is the official successor to DAWA autocomplete.
(() => {
    const input = document.getElementById('offer-street');
    if (!input) return;
    const english = document.documentElement.lang === 'en';
    const list = document.getElementById('offer-address-list');
    const status = document.getElementById('offer-address-status');
    if (!input.form || !list || !status) return;
    const {postcode, city} = input.form.elements;
    if (!postcode || !city) return;
    let results = [];
    let active = -1;
    let pending;
    let timer;
    let filled = null;

    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-controls', list.id);
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-autocomplete', 'list');

    function close() {
        clearTimeout(timer);
        pending?.abort();
        active = -1;
        results = [];
        list.replaceChildren();
        list.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        status.textContent = '';
    }

    async function search(query) {
        const request = new AbortController();
        pending = request;
        const url = new URL('https://adressevaelger.dk/adresser/soeg');
        url.search = new URLSearchParams({tekst: query, token: 'adressevaelger123'});
        try {
            const response = await fetch(url, {signal: request.signal, credentials: 'omit', referrerPolicy: 'no-referrer'});
            if (!response.ok) throw new Error();
            const data = await response.json();
            if (request.signal.aborted) return;
            if (data.status !== 'ok' || !Array.isArray(data.fund)) throw new Error();
            results = data.fund.filter(item => typeof item.titel === 'string').slice(0, 12);
            results.forEach((item, index) => {
                const option = document.createElement('li');
                option.id = 'offer-address-' + index;
                option.setAttribute('role', 'option');
                option.setAttribute('aria-selected', 'false');
                option.textContent = item.titel;
                list.append(option);
            });
            list.hidden = results.length === 0;
            input.setAttribute('aria-expanded', String(!list.hidden));
            status.textContent = list.hidden ? (english ? 'No matches. You can enter the address yourself.' : 'Ingen forslag. Du kan skrive adressen selv.') : results.length + (english ? ' address suggestions.' : ' adresseforslag.');
        } catch {
            if (!request.signal.aborted) status.textContent = (english ? 'Address suggestions are unavailable. You can enter the address yourself.' : 'Adresseforslag er ikke tilgængelige. Du kan skrive adressen selv.');
        }
    }

    function choose(index) {
        const item = results[index];
        if (!item) return;
        close();
        const address = /^(.*),\s*(\d{4})\s+(.+)$/.exec(item.titel);
        if (address && (item.type === 'adresse' || item.type === 'husnummer')) {
            input.value = address[1];
            postcode.value = address[2];
            city.value = address[3];
            filled = {postcode: postcode.value, city: city.value};
            status.textContent = (english ? 'Address selected. The postcode and town have been filled in.' : 'Adresse valgt. Postnummer og by er udfyldt.');
        } else {
            input.value = item.titel;
            search(item.titel);
        }
    }

    input.addEventListener('input', () => {
        close();
        if (filled) {
            if (postcode.value === filled.postcode) postcode.value = '';
            if (city.value === filled.city) city.value = '';
            filled = null;
        }
        const query = input.value.trim();
        if (query.length >= 2) timer = setTimeout(() => search(query), 240);
    });
    input.addEventListener('blur', close);
    input.addEventListener('keydown', event => {
        if (event.key === 'Escape') { close(); return; }
        if (!results.length) return;
        if (event.key === 'Enter' && active >= 0) {
            event.preventDefault();
            choose(active);
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            if (active >= 0) list.children[active].setAttribute('aria-selected', 'false');
            active = event.key === 'ArrowDown' ? (active + 1) % results.length : (active <= 0 ? results.length - 1 : active - 1);
            const option = list.children[active];
            option.setAttribute('aria-selected', 'true');
            input.setAttribute('aria-activedescendant', option.id);
            option.scrollIntoView({block: 'nearest'});
        }
    });
    list.addEventListener('mousedown', event => event.preventDefault());
    list.addEventListener('click', event => {
        const index = Array.prototype.indexOf.call(list.children, event.target);
        if (index >= 0) choose(index);
    });
})();
