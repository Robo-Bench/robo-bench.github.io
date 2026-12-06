document.addEventListener("DOMContentLoaded", () => {
    // Lazy YouTube facade
    const play = document.querySelector(".video-play");
    if (play) {
        play.addEventListener("click", () => {
            const frame = document.createElement("iframe");
            frame.src = `https://www.youtube-nocookie.com/embed/${play.dataset.youtube}?autoplay=1`;
            frame.title = "RoboBench introduction video";
            frame.allow = "autoplay; encrypted-media; picture-in-picture";
            frame.allowFullscreen = true;
            play.replaceWith(frame);
            frame.focus();
        });
    }

    // In-page figure viewer lightbox
    const figureLinks = [...document.querySelectorAll("a.overview-image")];
    if (figureLinks.length && window.HTMLDialogElement) {
        const viewer = document.createElement("dialog");
        viewer.className = "figure-viewer";
        viewer.setAttribute("aria-label", "Expanded figure");
        viewer.innerHTML = `
            <div class="figure-viewer-bar">
                <button class="figure-viewer-btn" type="button" data-close aria-label="Close">
                    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
                </button>
            </div>
            <div class="figure-viewer-stage"><img alt=""><span class="figure-viewer-spinner" aria-hidden="true"></span></div>`;
        document.body.append(viewer);
        const stage = viewer.querySelector(".figure-viewer-stage");
        const image = viewer.querySelector("img");
        let token = 0;
        let closeTimer = 0;
        const close = () => {
            clearTimeout(closeTimer);
            viewer.classList.add("closing");
            closeTimer = setTimeout(() => {
                closeTimer = 0;
                viewer.classList.remove("closing");
                if (viewer.open) viewer.close();
            }, 160);
        };
        for (const link of figureLinks) {
            link.addEventListener("click", event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                clearTimeout(closeTimer);
                closeTimer = 0;
                viewer.classList.remove("closing");
                const preview = link.querySelector("img");
                const full = link.href;
                const current = ++token;
                image.src = preview.currentSrc || preview.src;
                image.alt = preview.alt;
                stage.classList.remove("zoomed");
                viewer.classList.add("loading");
                if (!viewer.open) viewer.showModal();
                const loader = new Image();
                loader.onload = () => { if (current === token) { image.src = full; viewer.classList.remove("loading"); } };
                loader.onerror = () => { if (current === token) viewer.classList.remove("loading"); };
                loader.src = full;
            });
        }
        viewer.querySelector("[data-close]").addEventListener("click", close);
        viewer.addEventListener("cancel", event => { event.preventDefault(); close(); });
        viewer.addEventListener("click", event => { if (event.target === viewer || event.target === stage) close(); });
        image.addEventListener("click", () => stage.classList.toggle("zoomed"));
    }

    // Interactive 5-dimension x 3-sample example explorer
    const explorer = document.querySelector(".example-explorer");
    if (explorer) {
        const dimTabs = [...explorer.querySelectorAll(".example-tab")];
        const dimGroups = [...explorer.querySelectorAll(".example-dim-group")];

        for (const tab of dimTabs) {
            tab.addEventListener("click", () => {
                const target = tab.dataset.dim;
                for (const t of dimTabs) {
                    const selected = t === tab;
                    t.classList.toggle("active", selected);
                    t.setAttribute("aria-selected", String(selected));
                }
                for (const g of dimGroups) {
                    g.classList.toggle("active", g.dataset.dim === target);
                }
            });
        }

        for (const group of dimGroups) {
            const subtabs = [...group.querySelectorAll(".example-subtab")];
            const panels = [...group.querySelectorAll(".example-panel")];
            const countEl = group.querySelector(".pager-count");
            let idx = 0;

            const showIdx = nextIdx => {
                idx = (nextIdx + panels.length) % panels.length;
                subtabs.forEach((b, i) => {
                    const active = i === idx;
                    b.classList.toggle("active", active);
                    b.setAttribute("aria-selected", String(active));
                });
                panels.forEach((p, i) => p.classList.toggle("active", i === idx));
                if (countEl) countEl.textContent = `${idx + 1} / ${panels.length}`;
            };

            subtabs.forEach((btn, i) => btn.addEventListener("click", () => showIdx(i)));
            const prevBtn = group.querySelector("[data-pager='prev']");
            const nextBtn = group.querySelector("[data-pager='next']");
            if (prevBtn) prevBtn.addEventListener("click", () => showIdx(idx - 1));
            if (nextBtn) nextBtn.addEventListener("click", () => showIdx(idx + 1));
        }

        for (const btn of explorer.querySelectorAll(".gt-toggle")) {
            btn.addEventListener("click", () => {
                const panel = btn.closest(".example-panel");
                if (!panel) return;
                const revealed = panel.dataset.revealed === "true";
                panel.dataset.revealed = String(!revealed);
                btn.textContent = revealed ? "Reveal Ground Truth" : "Hide Ground Truth";
                btn.setAttribute("aria-pressed", String(!revealed));
            });
        }
    }

    // Copy BibTeX
    const copy = document.getElementById("copy-bibtex");
    if (copy) {
        const code = document.getElementById("bibtex-code");
        const status = document.getElementById("copy-status");
        let copyTimer = 0;
        copy.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(code.textContent);
                clearTimeout(copyTimer);
                copy.textContent = "Copied!";
                status.textContent = "BibTeX copied to clipboard.";
                copyTimer = setTimeout(() => {
                    copyTimer = 0;
                    copy.textContent = "Copy BibTeX";
                }, 2500);
            } catch {
                const range = document.createRange();
                range.selectNodeContents(code);
                window.getSelection().removeAllRanges();
                window.getSelection().addRange(range);
                status.textContent = "Citation selected. Press Control+C or Command+C to copy.";
            }
        });
    }

    // Sticky nav scrollspy
    const links = [...document.querySelectorAll(".project-nav-links a[href^='#']")];
    const targets = links.map(link => document.querySelector(link.getAttribute("href")));
    const header = document.querySelector(".project-header");
    let frame = 0;
    const updateNav = () => {
        frame = 0;
        const offset = (header ? header.offsetHeight : 60) + 44;
        let current = -1;
        let nearest = -Infinity;
        targets.forEach((target, index) => {
            const top = target ? target.getBoundingClientRect().top : Infinity;
            if (top <= offset && top > nearest) {
                nearest = top;
                current = index;
            }
        });
        links.forEach((link, index) => {
            const active = index === current;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
        });
    };
    window.addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(updateNav); }, { passive: true });
    updateNav();
});
