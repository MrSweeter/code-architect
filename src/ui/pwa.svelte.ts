import { registerSW } from 'virtual:pwa-register';

/** The service worker as the UI sees it: `update` reloads into a new version, once one waits. */
export interface PwaState {
    update: (() => void) | null;
}

/**
 * Registers the service worker of the build (none on the dev server). A new version waits for the next cold start;
 * meanwhile Settings offers to reload into it. Also asks the browser to keep the localStorage save when space runs low.
 */
export function registerPwa(): PwaState {
    const pwa: PwaState = $state({ update: null });
    if (!('serviceWorker' in navigator)) {
        return pwa;
    }
    const updateSW = registerSW({
        onNeedRefresh() {
            pwa.update = () => {
                // On the first visit no worker controls the page, so the new one did not wait for it: it is active
                // already, and a plain reload loads it. Otherwise updateSW reloads once the new worker takes over.
                if (!navigator.serviceWorker.controller) {
                    location.reload();
                    return;
                }
                void updateSW(true);
            };
        },
    });
    void navigator.storage?.persist?.();
    return pwa;
}
