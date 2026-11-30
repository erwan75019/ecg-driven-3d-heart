function initializeSiteExperience(recordsReady) {
    const examples = document.getElementById("format-examples-dialog");
    document.getElementById("format-examples-button").addEventListener("click", () => {
        examples.showModal();
        for (const code of examples.querySelectorAll("[data-example]")) {
            if (code.dataset.loaded) continue;
            code.dataset.loaded = "loading";
            code.textContent = "Loading…";
            fetch(`examples/${code.dataset.example}`).then(response => {
                if (!response.ok) throw new Error("Example unavailable");
                return response.text();
            }).then(text => {
                code.textContent = text.trimEnd();
                code.dataset.loaded = "ready";
            }).catch(() => {
                delete code.dataset.loaded;
                code.textContent = "This example could not be loaded. Close this window and try again.";
            });
        }
    });

    const startFirstVisit = setupOnboarding();
    recordsReady.then(startFirstVisit);
}

function setupOnboarding() {
    const steps = [
        [".record-picker", "Choose an ECG recording", "Use the list to select a recording. The arrows move to the previous or next record."],
        [".playback-controls", "Play the cardiac cycle", "Play moves the ECG cursor and the heart together. Pause keeps the current position. Restart returns to the beginning."],
        [".speed-control", "Change playback speed", "Open More options and choose a slower speed to inspect a beat, or a faster speed to scan the recording.", true],
        ["#ecg-container", "Explore the ECG trace", "Click the trace to move the playback cursor. Scroll to zoom, then drag to pan. Use the buttons below the plot to zoom or reset the view."],
        ["#heart-container", "Inspect the 3D heart", "Drag to move the camera around the heart. Scroll or pinch to zoom. The heart stays in place as you change the view."],
        ["#heart-settings-button", "Choose a camera mode", "Open Settings to switch between Orbit around heart and Free camera, change the heart model or reset the view."],
        ["#import-ecg-button", "Import your own ECG", "Load a CSV or JSON from your device. View format examples in the import window if you need help with the fields or settings."],
        ["#view-report-button", "Open the analysis report", "Open View report in More options to review the raw and filtered signals, check the measurements or print the report to PDF.", true]
    ];
    const storageKey = "ecg-heart-tour";
    const tour = document.getElementById("onboarding-tour");
    const spotlight = document.getElementById("tour-spotlight");
    const card = document.getElementById("tour-card");
    const progress = document.getElementById("tour-progress");
    const progressBar = document.getElementById("tour-progress-bar");
    const title = document.getElementById("tour-title");
    const description = document.getElementById("tour-description");
    const back = document.getElementById("tour-back");
    const next = document.getElementById("tour-next");
    const options = document.getElementById("signal-options");
    const optionsButton = document.getElementById("signal-options-button");
    const guide = document.getElementById("guide-dialog");
    const protectedElements = document.querySelectorAll("#ecg-container, #heart-container, .record-picker, .playback-controls");
    const layoutObserver = new ResizeObserver(resizeStep);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const visualViewport = window.visualViewport;
    const margin = 12;
    const gap = 14;
    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
    let index = 0;
    let target;
    let optionsWereOpen;
    let returnFocus;
    let startingScroll;
    let shown = false;
    let transition;
    progressBar.max = steps.length;

    function storeProgress(status) {
        try { localStorage.setItem(storageKey, status); } catch { /* Continue without storage. */ }
    }

    function setOptionsOpen(open) {
        if (open === options.hidden) optionsButton.click();
    }

    function viewportBounds() {
        const left = visualViewport?.offsetLeft ?? 0;
        const top = visualViewport?.offsetTop ?? 0;
        return {
            left, top,
            right: Math.min(tour.clientWidth, left + (visualViewport?.width ?? tour.clientWidth)),
            bottom: Math.min(tour.clientHeight, top + (visualViewport?.height ?? tour.clientHeight))
        };
    }

    function placeCard(anchor, view) {
        const {offsetWidth: width, offsetHeight: height} = card;
        const minX = view.left + margin;
        const maxX = Math.max(minX, view.right - width - margin);
        const minY = view.top + margin;
        const maxY = Math.max(minY, view.bottom - height - margin);
        const centerX = (anchor.left + anchor.right) / 2;
        const centerY = (anchor.top + anchor.bottom) / 2;
        const x = clamp(centerX - width / 2, minX, maxX);
        const y = clamp(centerY - height / 2, minY, maxY);
        const protectedRects = Array.from(protectedElements, element => element.getBoundingClientRect());
        const overlap = (position, rect) => (
            Math.max(0, Math.min(position.x + width, rect.right) - Math.max(position.x, rect.left))
            * Math.max(0, Math.min(position.y + height, rect.bottom) - Math.max(position.y, rect.top))
        );
        const coveredArea = position => protectedRects.reduce((area, rect) => area + overlap(position, rect), 0);
        const candidates = [
            {side: "below", x, y: anchor.bottom + gap},
            {side: "right", x: anchor.right + gap, y},
            {side: "left", x: anchor.left - gap - width, y},
            {side: "above", x, y: anchor.top - gap - height}
        ].filter(position => position.x >= minX && position.x <= maxX && position.y >= minY && position.y <= maxY);
        let position;
        if (spotlight.hidden || !candidates.length) {
            // A narrow viewport may have no room beside a large visualization.
            // Keep the controls reachable and cover the smallest part of the target.
            const upper = {side: "overlap", x, y: minY};
            const lower = {side: "overlap", x, y: maxY};
            position = overlap(upper, anchor) < overlap(lower, anchor) ? upper : lower;
        } else {
            position = candidates.reduce((best, candidate) => coveredArea(candidate) < coveredArea(best) ? candidate : best);
        }
        const vertical = position.side === "above" || position.side === "below";
        const arrowOffset = vertical ? centerX - position.x : centerY - position.y;
        card.dataset.side = position.side;
        card.style.setProperty("--tour-arrow-offset", `${clamp(arrowOffset, 20, (vertical ? width : height) - 20)}px`);
        card.style.left = `${position.x}px`;
        card.style.top = `${position.y}px`;
    }

    function positionStep() {
        if (!tour.open) return;
        const view = viewportBounds();
        const rect = target.getBoundingClientRect();
        const anchor = {
            left: clamp(rect.left - 5, view.left, view.right),
            right: clamp(rect.right + 5, view.left, view.right),
            top: clamp(rect.top - 5, view.top, view.bottom),
            bottom: clamp(rect.bottom + 5, view.top, view.bottom)
        };
        spotlight.hidden = anchor.right === anchor.left || anchor.bottom === anchor.top;
        tour.toggleAttribute("data-target-hidden", spotlight.hidden);
        Object.assign(spotlight.style, {
            left: `${anchor.left}px`, top: `${anchor.top}px`,
            width: `${anchor.right - anchor.left}px`, height: `${anchor.bottom - anchor.top}px`
        });
        card.style.setProperty("--tour-view-width", `${view.right - view.left}px`);
        card.style.setProperty("--tour-view-height", `${view.bottom - view.top}px`);
        placeCard(anchor, view);
    }

    function revealTarget() {
        const view = viewportBounds();
        const rect = target.getBoundingClientRect();
        if (rect.top >= view.top && rect.bottom <= view.bottom) return;
        const top = view.top + margin;
        const bottom = view.bottom - margin;
        const fits = rect.height <= bottom - top;
        // Move only as far as needed to show the target. For a tall target,
        // leave it in place once it fills the available viewport.
        const first = fits ? rect.top - top : rect.bottom - bottom;
        const last = fits ? rect.bottom - bottom : rect.top - top;
        const delta = first < 0 ? first : Math.max(0, last);
        if (Math.abs(delta) > 1) window.scrollBy({top: delta, behavior: "instant"});
    }

    function showStep() {
        const [selector, heading, detail, needsOptions] = steps[index];
        setOptionsOpen(optionsWereOpen || Boolean(needsOptions));
        if (target) layoutObserver.unobserve(target);
        target = document.querySelector(selector);
        layoutObserver.observe(target);
        progress.textContent = `Step ${index + 1} of ${steps.length}`;
        progressBar.value = index + 1;
        title.textContent = heading;
        description.textContent = detail;
        back.disabled = index === 0;
        next.textContent = index === steps.length - 1 ? "Finish" : "Next";
        title.focus({preventScroll: true});
        revealTarget();
        positionStep();
        transition?.cancel();
        if (!reducedMotion.matches) {
            transition = card.animate([{opacity: 0.6}, {opacity: 1}], {duration: 160, easing: "ease-out"});
        }
    }

    function start() {
        if (tour.open) return;
        shown = true;
        storeProgress("started");
        optionsWereOpen = !options.hidden;
        returnFocus = guide.open ? document.getElementById("user-guide-button") : document.activeElement;
        startingScroll = window.scrollY;
        if (guide.open) guide.close();
        index = 0;
        tour.showModal();
        layoutObserver.observe(document.getElementById("main-content"));
        showStep();
    }

    function end(status) {
        storeProgress(status);
        layoutObserver.disconnect();
        transition?.cancel();
        setOptionsOpen(optionsWereOpen);
        tour.close();
        window.scrollTo({top: startingScroll, behavior: "instant"});
        returnFocus?.focus({preventScroll: true});
    }

    document.getElementById("start-onboarding-tour").addEventListener("click", start);
    document.getElementById("tour-skip").addEventListener("click", () => end("skipped"));
    tour.addEventListener("cancel", event => {
        event.preventDefault();
        end("skipped");
    });
    back.addEventListener("click", () => {
        index -= 1;
        showStep();
    });
    next.addEventListener("click", () => {
        if (index === steps.length - 1) end("finished");
        else {
            index += 1;
            showStep();
        }
    });
    function resizeStep() {
        if (!tour.open) return;
        revealTarget();
        positionStep();
    }
    window.addEventListener("resize", resizeStep);
    window.addEventListener("scroll", positionStep, {passive: true});
    visualViewport?.addEventListener("resize", positionStep);
    visualViewport?.addEventListener("scroll", positionStep, {passive: true});

    function startFirstVisit() {
        if (shown) return;
        try { if (localStorage.getItem(storageKey)) return; } catch { /* Continue without storage. */ }
        const activeDialog = document.querySelector("dialog[open]");
        if (activeDialog) activeDialog.addEventListener("close", startFirstVisit, {once: true});
        else start();
    }
    return startFirstVisit;
}
