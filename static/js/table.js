document.addEventListener("DOMContentLoaded", () => {
    const board = document.querySelector(".leaderboard-section");
    if (!board) return;

    const tabs = [...board.querySelectorAll(".tab-btn")];
    const panels = [...board.querySelectorAll(".tab-content")];
    const filterPills = [...board.querySelectorAll(".filter-pill")];
    const searchInput = board.querySelector("#leaderboard-search");
    const searchClear = board.querySelector("#leaderboard-search-clear");
    const scrollHint = board.querySelector("#leaderboard-scroll-hint");

    const HASH_ALIASES = {
        "tab-summary": "tab-summary",
        "tab-perception": "tab-perception",
        "tab-q1": "tab-q1",
        "tab-q2q3": "tab-q2q3",
        "tab-affordance": "tab-affordance",
        "text-only": "tab-perception",
        "closed-source": "tab-q1",
        "planning-q2q3": "tab-q2q3",
        "open-source": "tab-affordance"
    };

    let activeGroup = "all";
    let searchQuery = "";

    function updateScrollHint() {
        const activePanel = panels.find(p => p.classList.contains("active"));
        if (!activePanel) return;
        const overflows = activePanel.scrollWidth > activePanel.clientWidth + 4;
        activePanel.classList.toggle("can-scroll-right", activePanel.scrollLeft + activePanel.clientWidth < activePanel.scrollWidth - 2);
        if (scrollHint) {
            scrollHint.style.display = overflows ? "flex" : "none";
        }
    }

    function activateTab(tabId, updateHash) {
        const resolved = HASH_ALIASES[tabId] || tabId;
        const targetTab = tabs.find(t => t.dataset.tab === resolved);
        if (!targetTab) return;

        for (const button of tabs) {
            const selected = button === targetTab;
            button.classList.toggle("active", selected);
            button.setAttribute("aria-pressed", String(selected));
        }
        for (const panel of panels) {
            panel.classList.toggle("active", panel.id === resolved);
        }
        if (updateHash && window.history && window.history.replaceState) {
            window.history.replaceState(null, "", `#${resolved}`);
        }
        requestAnimationFrame(updateScrollHint);
    }

    for (const tab of tabs) {
        tab.addEventListener("click", () => activateTab(tab.dataset.tab, true));
    }

    const initialHash = window.location.hash.replace(/^#/, "");
    if (HASH_ALIASES[initialHash]) {
        activateTab(HASH_ALIASES[initialHash], false);
    }
    window.addEventListener("hashchange", () => {
        const h = window.location.hash.replace(/^#/, "");
        if (HASH_ALIASES[h]) activateTab(HASH_ALIASES[h], false);
    });

    function applyFilters() {
        const q = searchQuery.trim().toLowerCase();
        for (const panel of panels) {
            const tbody = panel.querySelector("tbody");
            if (!tbody) continue;
            const rows = [...tbody.rows];
            let currentGroupHeader = null;
            let visibleInGroup = 0;
            let totalVisible = 0;

            const finalizeGroup = () => {
                if (currentGroupHeader) {
                    currentGroupHeader.classList.toggle("is-hidden", visibleInGroup === 0);
                }
            };

            for (const row of rows) {
                if (row.cells[0] && row.cells[0].tagName === "TH") {
                    finalizeGroup();
                    currentGroupHeader = row;
                    visibleInGroup = 0;
                } else {
                    const rowGroup = row.dataset.group || "";
                    const modelName = (row.cells[0]?.textContent || "").toLowerCase();
                    const matchesGroup = activeGroup === "all" || rowGroup === activeGroup;
                    const matchesSearch = !q || modelName.includes(q);
                    const show = matchesGroup && matchesSearch;
                    row.classList.toggle("is-hidden", !show);
                    if (show) {
                        visibleInGroup += 1;
                        totalVisible += 1;
                    }
                }
            }
            finalizeGroup();

            const emptyNote = panel.querySelector(".empty-filter-note");
            if (emptyNote) {
                emptyNote.classList.toggle("visible", totalVisible === 0);
            }
        }
        requestAnimationFrame(updateScrollHint);
    }

    for (const pill of filterPills) {
        pill.addEventListener("click", () => {
            activeGroup = pill.dataset.group || "all";
            for (const p of filterPills) {
                const selected = p === pill;
                p.classList.toggle("active", selected);
                p.setAttribute("aria-pressed", String(selected));
            }
            applyFilters();
        });
    }

    if (searchInput) {
        searchInput.addEventListener("input", () => {
            searchQuery = searchInput.value;
            if (searchClear) searchClear.classList.toggle("visible", searchQuery.length > 0);
            applyFilters();
        });
    }

    if (searchClear && searchInput) {
        searchClear.addEventListener("click", () => {
            searchInput.value = "";
            searchQuery = "";
            searchClear.classList.remove("visible");
            applyFilters();
            searchInput.focus();
        });
    }

    // Apply gentle tonal heat shading to Avg cells based on score (0-100)
    for (const cell of board.querySelectorAll("tbody td.avg-col")) {
        const val = Number.parseFloat(cell.textContent);
        if (Number.isFinite(val)) {
            const clamped = Math.max(0, Math.min(100, val));
            const alpha = (0.012 + (clamped / 100) * 0.06).toFixed(3);
            cell.style.setProperty("--heat", alpha);
        }
    }

    // Column sorting within each model group
    for (const button of board.querySelectorAll(".score-sort")) {
        button.addEventListener("click", () => {
            const table = button.closest("table");
            const header = button.closest("th");
            const ascending = header.getAttribute("aria-sort") === "descending";
            for (const sortedHeader of table.querySelectorAll("[aria-sort]")) {
                sortedHeader.removeAttribute("aria-sort");
            }
            header.setAttribute("aria-sort", ascending ? "ascending" : "descending");
            sortModelGroups(table.tBodies[0], Number(button.dataset.col) + 1, ascending);
        });
    }

    for (const panel of panels) {
        panel.addEventListener("scroll", updateScrollHint, { passive: true });
    }
    window.addEventListener("resize", updateScrollHint);
    updateScrollHint();
});

function sortModelGroups(body, column, ascending) {
    const rows = [...body.rows];
    let group = [];

    function appendGroup() {
        group.sort((left, right) => {
            const a = Number.parseFloat(left.cells[column]?.textContent);
            const b = Number.parseFloat(right.cells[column]?.textContent);
            if (!Number.isFinite(a)) return Number.isFinite(b) ? 1 : 0;
            if (!Number.isFinite(b)) return -1;
            return ascending ? a - b : b - a;
        });
        body.append(...group);
        group = [];
    }

    for (const row of rows) {
        if (row.cells[0] && row.cells[0].tagName === "TH") {
            appendGroup();
            body.append(row);
        } else {
            group.push(row);
        }
    }
    appendGroup();
}
