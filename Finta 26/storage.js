// Storage guard of the slice. When the browser refuses localStorage, the game runs on a copy in memory with the
// same interface: everything works, nothing survives the page, and the hub says so. It must load before any reader.
const Store = (() => {
    let memory = false;
    const shim = data => {
        const map = new Map(data);
        return {
            get length() { return map.size; },
            key: i => [...map.keys()][i] ?? null,
            getItem: k => map.get(String(k)) ?? null,
            setItem(k, v) { map.set(String(k), String(v)); },
            removeItem(k) { map.delete(String(k)); },
            clear() { map.clear(); }
        };
    };
    function guard() {
        const probe = 'finta26.teste';
        try {
            localStorage.setItem(probe, '1');
            localStorage.removeItem(probe);
            return;
        } catch {}
        // Reading may still work, as when the space is full: start from what is there and leave it untouched.
        const seen = [];
        try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); seen.push([k, localStorage.getItem(k)]); } } catch {}
        try {
            Object.defineProperty(window, 'localStorage', { configurable: true, value: shim(seen) });
            memory = true;
        } catch {}
    }
    if (SLICE) guard();
    return { get memory() { return memory; }, shim, notice: 'Este navegador não deixa salvar. Seu progresso vale só até você fechar esta página.' };
})();
