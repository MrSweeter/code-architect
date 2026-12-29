import { BALANCE } from '../core/data/balance';
import { eraBranch, hasOwnScreen, LORE } from '../core/data/lore';
import { patchAnomaly } from '../core/engine/anomalies';
import type { EngineContext } from '../core/engine/context';
import { incidentFixStep, spawnCritical } from '../core/engine/criticals';
import { branchDue, closeBranch, markHintShown, markLoreRead } from '../core/engine/lore';
import { applyOfflineProgress, recordSessionAverage } from '../core/engine/offline';
import { refactor } from '../core/engine/prestige';
import { buySkill, buyUpgrade, upgradeCount } from '../core/engine/purchase';
import { currentVersion, formatVersion, grandRefactor, reachSingularity, shipRelease } from '../core/engine/release';
import { applyRewrite } from '../core/engine/rewrite';
import { manualRun, tick, tickLive } from '../core/engine/tick';
import { currentEra } from '../core/formulas';
import { defaultRng } from '../core/rng';
import { deserializeState, importSave, SaveError, serializeState } from '../core/save/save';
import { createInitialState } from '../core/state';
import {
    BUY_AMOUNTS,
    type BuyAmount,
    type CodeLanguageId,
    type EraId,
    type GameEvent,
    type GameState,
    type HintId,
    type LoreId,
    type RewriteId,
    type Rng,
    type SkillId,
    type UpgradeId,
} from '../core/types';
import { type CurrencyCode, detectCurrency, isCurrencyCode, type Locale } from '../i18n';
import { DEBUG_ENABLED } from './debug/flag';
import { branchLanguage, type CodeLanguageSetting, isCodeLanguageSetting, resolveLanguage } from './lib/code/resolve';
import { resolveCurrency } from './lib/currency';
import { createFormatter, type Formatter } from './lib/formatter';
import { activeHint, type StuckSince, updateStuck } from './lib/hints';
import { storedLocale } from './lib/locale';
import {
    checkoutLog,
    type LogDraft,
    type LogEntry,
    languagesUnlockedLog,
    logForEvent,
    scriptRefusedLog,
} from './lib/log';
import { type Refusal, skillRefusal, upgradeRefusal } from './lib/refusal';
import { type SaveDownload, saveDownload } from './lib/save-file';
import { type EraFolds, type ShopGroup, shopGroups, shortcutRows } from './lib/shop';
import type { ShortcutAction, ShortcutTab } from './lib/shortcuts';
import { isStoryDrawing, openingDue, pinSeconds, type StoryDrawing, type StoryMoment } from './lib/story';
import type { SoundCue, SoundPlayer } from './sound';
import { type KeyValueStore, STORAGE_KEYS } from './storage';

export type PanelTab = ShortcutTab;
export type FloaterTone = 'gain' | 'crit' | 'quantum';

export interface Floater {
    id: number;
    x: number;
    y: number;
    text: string;
    tone: FloaterTone;
}

export interface GameControllerOptions {
    storage: KeyValueStore;
    /** Starts from this state instead of the stored save (artboard fixtures). */
    state?: GameState;
    /** `false` keeps fixtures out of the player's save. */
    persist?: boolean;
    locale?: Locale;
    languages?: readonly string[];
    rng?: Rng;
    now?: () => number;
    /** Left out (artboards, tests): the game is silent. */
    sound?: SoundPlayer;
}

const LOG_LIMIT = 80;
const AUTOSAVE_MS = 10_000;
const FLOATER_MS = 900;
const SHAKE_MS = 250;
const HIGHLIGHT_MS = 700;
/** Longer than the two blinks of `effects.css`, for the still mark of reduced motion. */
const REFUSED_MS = 1000;
/** At high speed criticals happen every frame; the console shows at most one per second. */
const CRIT_LOG_EVERY_MS = 1000;
/** Floater of a clicked lucky cycle or quantum hit: at most one of each every 2 s, or fast clicking fills the screen. */
const CELEBRATE_EVERY_MS = 2000;
/** Story lines waiting for the console. Above it, the oldest go straight to the log. */
const PIN_LIMIT = 5;
/** A frame longer than this was a hidden tab, not a player reading. */
const PIN_FRAME_MAX = 1;

export class GameController {
    state: GameState = $state(createInitialState());
    locale: Locale = $state('en');
    /** The player's own currency, picked or guessed: a UI preference, never part of the save. */
    ownCurrency: CurrencyCode = $state('USD');
    tab: PanelTab = $state('shop');
    log: LogEntry[] = $state([]);
    floaters: Floater[] = $state([]);
    shaking = $state(false);
    /** Only a clicked quantum hit flashes and shakes the screen; a lucky cycle just shows its floater. */
    flash: 'quantum' | null = $state(null);
    highlight: UpgradeId | null = $state(null);
    /** The purchase just refused, while the screen points at what it lacks. */
    refused: Refusal | null = $state.raw(null);
    /** Eras the player opened or closed in the shop; the others follow their completion. */
    eraFolds: EraFolds = $state({});
    soundOn = $state(false);
    keyHintsOn = $state(true);
    /** Stall hints in the console: a UI preference, on unless turned off. */
    hintsOn = $state(true);
    /** The stall hint pinned on top of the console, if any. */
    hint: HintId | null = $state(null);
    /** Levels one click or shortcut buys in the shop. */
    buyAmount: BuyAmount = $state(1);
    /** What the player picked in the settings; `auto` follows the era. */
    codeLanguage: CodeLanguageSetting = $state('auto');
    /** The branch checked out from the console. It wins over the settings until the era ends. */
    #checkedOut: CodeLanguageId | null = $state(null);
    /** The screen of the ending, until the player closes it. */
    celebration: { version: string } | null = $state(null);
    /** The full screen of the story shown now, over the celebration too. */
    story: StoryMoment | null = $state.raw(null);
    /** The story screen plays its way out. */
    storyLeaving = $state(false);
    /** The drawing the player picked for the story screens; `null` until then. */
    drawing: StoryDrawing | null = $state(null);
    /** The new lines of the story, the first one pinned in the console. Never saved. */
    pins: LoreId[] = $state.raw([]);
    /** The console has no room for a line now: it shows later, for its whole reading time. */
    pinWaits = $state(false);
    /** The end card dialog, over everything else. */
    endCardOpen = $state(false);
    /** The name on the end card: kept like a setting, never in the save. */
    playerName = $state('');
    /** Debug builds: game seconds per real second. Never saved. */
    speed = $state(1);
    /** Debug builds: a pre-cheat save is kept and can be restored. */
    hasPrecheat = $state(false);

    /** A touch screen, set by the page (`pointer: coarse`): the text speaks of taps, not clicks and keys. */
    touch = $state(false);

    /** The currency money is shown in: the player's own only once its era is reached. */
    currency: CurrencyCode = $derived(resolveCurrency(this.ownCurrency, currentEra(this.state)));
    fmt: Formatter = $derived(createFormatter(this.locale, this.touch, this.currency));
    /** The era's branch of prev's is checked out. */
    onBranch: boolean = $derived(this.#checkedOut === branchLanguage(currentEra(this.state)));
    /** The language the code is shown in: the branch checked out, else a pinned one once its era is reached. */
    language: CodeLanguageId = $derived(
        this.onBranch
            ? branchLanguage(currentEra(this.state))
            : resolveLanguage(this.codeLanguage, currentEra(this.state)),
    );
    /** What the pinned commit offers to check out, while its era lasts. */
    checkout: CodeLanguageId | 'main' | null = $derived.by(() => {
        const era = currentEra(this.state);
        const id = this.pins[0];
        if (id !== eraBranch(era) || this.state.singularityAt !== null) {
            return null;
        }
        if (this.onBranch) {
            return 'main';
        }
        return this.language === branchLanguage(era) ? null : branchLanguage(era);
    });

    readonly #storage: KeyValueStore;
    readonly #persist: boolean;
    readonly #now: () => number;
    readonly #ctx: EngineContext;
    readonly #sound: SoundPlayer | undefined;
    #nextId = 1;
    #tabBeforeDebug: PanelTab = 'shop';
    #lastCritLog = 0;
    #scriptRefused = false;
    #refusedTimer: ReturnType<typeof setTimeout> | undefined;
    #lastCelebrated: Record<'crit' | 'quantum', number> = {
        crit: Number.NEGATIVE_INFINITY,
        quantum: Number.NEGATIVE_INFINITY,
    };
    #lastClick = { x: 0, y: 0 };
    #frame = 0;
    #lastFrame = 0;
    #autosave: ReturnType<typeof setInterval> | undefined;
    #cleanup: (() => void)[] = [];
    /** Stall timers, on the play clock so a hidden tab or a paused game does not count. Never saved. */
    #stuckSince: StuckSince = {};
    /** Debug builds: a hint shown on demand, whatever its rule says, until dismissed. */
    #forcedHint: HintId | null = null;
    /** Seconds the first pin has been in sight. */
    #pinSeen = 0;
    /** The branch pinned again without a new commit: another run, or a reload. */
    #offeredAgain: LoreId | null = null;

    constructor(options: GameControllerOptions) {
        this.#storage = options.storage;
        this.#persist = options.persist ?? true;
        this.#now = options.now ?? Date.now;
        this.#ctx = { rng: options.rng ?? defaultRng, emit: (event) => this.#onEvent(event) };
        this.#sound = options.sound;
        this.soundOn = this.#storage.getItem(STORAGE_KEYS.sound) === 'on';
        this.keyHintsOn = this.#storage.getItem(STORAGE_KEYS.keyHints) !== 'off';
        this.hintsOn = this.#storage.getItem(STORAGE_KEYS.hints) !== 'off';
        const storedAmount = this.#storage.getItem(STORAGE_KEYS.buyAmount);
        this.buyAmount = BUY_AMOUNTS.find((amount) => String(amount) === storedAmount) ?? 1;
        const storedLanguage = this.#storage.getItem(STORAGE_KEYS.codeLanguage);
        this.codeLanguage = isCodeLanguageSetting(storedLanguage) ? storedLanguage : 'auto';
        const storedCheckout = this.#storage.getItem(STORAGE_KEYS.checkout);
        this.#checkedOut = isCodeLanguageSetting(storedCheckout) && storedCheckout !== 'auto' ? storedCheckout : null;
        const storedDrawing = this.#storage.getItem(STORAGE_KEYS.storyDrawing);
        this.drawing = isStoryDrawing(storedDrawing) ? storedDrawing : null;
        this.locale = options.locale ?? storedLocale(this.#storage, options.languages ?? []);
        const storedCurrency = this.#storage.getItem(STORAGE_KEYS.currency);
        this.ownCurrency = isCurrencyCode(storedCurrency) ? storedCurrency : detectCurrency(options.languages ?? []);
        this.playerName = this.#storage.getItem(STORAGE_KEYS.playerName) ?? '';
        this.hasPrecheat = DEBUG_ENABLED && this.#storage.getItem(STORAGE_KEYS.precheatSave) !== null;
        if (options.state) {
            this.state = options.state;
        } else {
            this.#load();
        }
    }

    //#region Lifecycle

    start(): void {
        if (this.#frame) {
            return;
        }
        this.#lastFrame = performance.now();
        const frame = (now: number) => {
            this.advance((now - this.#lastFrame) / 1000);
            this.#lastFrame = now;
            this.#frame = requestAnimationFrame(frame);
        };
        this.#frame = requestAnimationFrame(frame);
        this.#autosave = setInterval(() => this.save(), AUTOSAVE_MS);
        const onHide = () => {
            if (document.visibilityState === 'hidden') {
                this.save();
            }
        };
        const onPageHide = () => this.save();
        document.addEventListener('visibilitychange', onHide);
        window.addEventListener('pagehide', onPageHide);
        this.#cleanup.push(
            () => document.removeEventListener('visibilitychange', onHide),
            () => window.removeEventListener('pagehide', onPageHide),
        );
    }

    stop(): void {
        cancelAnimationFrame(this.#frame);
        this.#frame = 0;
        clearInterval(this.#autosave);
        for (const cleanup of this.#cleanup.splice(0)) {
            cleanup();
        }
    }

    /** Advances the game; a hidden tab coming back is caught up, bounded like offline progress. */
    advance(seconds: number): void {
        if (this.story?.kind === 'opening') {
            // The game starts once the player opens the script: reading is not play time.
            return;
        }
        const elapsed = Math.min(seconds, BALANCE.offlineMaxSeconds);
        if (DEBUG_ENABLED && this.speed !== 1) {
            // A sped-up frame is longer than a tick slice: live slices keep anomalies spawning.
            tickLive(this.state, elapsed * this.speed, this.#ctx);
        } else {
            tick(this.state, elapsed, this.#ctx);
        }
        this.#updateHint();
        this.#offerBranch();
        this.#updatePin(Math.min(seconds, PIN_FRAME_MAX));
    }

    #updateHint(): void {
        const now = this.state.stats.playSeconds;
        for (const id of updateStuck(this.state, this.#stuckSince, now, this.hint)) {
            // The player got past it while it showed: it has done its job.
            markHintShown(this.state, id);
        }
        const next = this.#forcedHint ?? (this.hintsOn ? activeHint(this.state, this.#stuckSince, now) : null);
        if (next !== this.hint) {
            this.hint = next;
        }
    }

    dismissHint(): void {
        if (this.hint) {
            markHintShown(this.state, this.hint);
        }
        this.#forcedHint = null;
        this.hint = null;
    }

    #resetHints(): void {
        this.#stuckSince = {};
        this.#forcedHint = null;
        this.hint = null;
    }

    //#endregion
    //#region Story

    /** The pinned line leaves after its reading time, in real seconds, counted only while it can be read. */
    #updatePin(seconds: number): void {
        const id = this.pins[0];
        if (!id || this.pinWaits || this.state.critical || this.story || this.celebration || this.endCardOpen) {
            return;
        }
        this.#pinSeen += seconds;
        if (this.#pinSeen >= pinSeconds(this.fmt.t(`lore.${id}`), this.checkout !== null)) {
            this.unpin();
        }
    }

    /** Pins the era's branch line when no new commit did: another run, or a reload that lost it. */
    #offerBranch(): void {
        const id = eraBranch(this.state.era);
        const useful = this.onBranch || this.language !== branchLanguage(this.state.era);
        if (useful && !this.pins.includes(id) && branchDue(this.state)) {
            this.#offeredAgain = id;
            this.#pin(id);
        }
    }

    #pin(id: LoreId): void {
        if (this.pins.length >= PIN_LIMIT) {
            // The oldest that waits, but not the branch: the log has no button to offer it.
            const skipped = this.pins.slice(1).find((waiting) => waiting !== eraBranch(this.state.era));
            if (skipped) {
                this.#logLore(skipped);
                this.pins = this.pins.filter((waiting) => waiting !== skipped);
            }
        }
        this.pins = [...this.pins, id];
    }

    /** The line was read: it goes to the log and the next one takes its place. */
    unpin(): void {
        const id = this.pins[0];
        if (!id) {
            return;
        }
        const switched = this.checkout === 'main';
        this.pins = this.pins.slice(1);
        this.#pinSeen = 0;
        if (id !== this.#offeredAgain || this.state.loreUnread.includes(id)) {
            // A branch offered again is a new commit only if a reload came before it was read.
            this.#logLore(id);
        }
        if (id === eraBranch(this.state.era)) {
            closeBranch(this.state);
        }
        if (switched) {
            this.pushLog(checkoutLog(this.language));
        }
    }

    /**
     * The button of the pinned commit: to prev's branch, then back to what the settings say. The line stays, to compare
     * the two, so that a double click loses nothing.
     */
    switchBranch(): void {
        const target = this.checkout;
        if (target) {
            this.#setCheckedOut(target === 'main' ? null : target);
            this.#pinSeen = 0;
        }
    }

    #setCheckedOut(branch: CodeLanguageId | null): void {
        this.#checkedOut = branch;
        if (!this.#persist) {
            return;
        }
        if (branch) {
            this.#storage.setItem(STORAGE_KEYS.checkout, branch);
        } else {
            this.#storage.removeItem(STORAGE_KEYS.checkout);
        }
    }

    /** The era of the branch ends: back on main, and the line that offered it has nothing left to say. */
    #endCheckout(): void {
        if (this.#checkedOut === null) {
            return;
        }
        const [first] = this.pins;
        if (first && LORE[first].branch !== undefined) {
            this.pins = this.pins.slice(1);
            this.#pinSeen = 0;
        }
        this.#setCheckedOut(null);
    }

    #logLore(id: LoreId): void {
        const draft = logForEvent({ type: 'lore', id }, this.state.era);
        if (draft) {
            this.pushLog(draft);
        }
    }

    readGitLog(): void {
        markLoreRead(this.state);
    }

    #showStory(moment: StoryMoment): void {
        this.story = moment;
        this.storyLeaving = false;
    }

    /** Starts the way out; the screen calls `endStory` when it is over. */
    closeStory(): void {
        if (this.story) {
            this.storyLeaving = true;
        }
    }

    endStory(): void {
        this.story = null;
        this.storyLeaving = false;
    }

    /** Another game is loaded: its story starts with the opening, or with the last thing the script said. */
    #resetStory(): void {
        this.pins = [];
        this.#offeredAgain = null;
        this.#pinSeen = 0;
        this.celebration = null;
        this.endStory();
        if (openingDue(this.state)) {
            this.#showStory({ kind: 'opening' });
        }
        const last = this.state.lore.filter((id) => LORE[id].voice === 'script').at(-1);
        if (last) {
            this.#logLore(last);
        }
    }

    //#endregion
    //#region Player actions

    run(x?: number, y?: number): void {
        if (x !== undefined && y !== undefined) {
            this.#lastClick = { x, y };
        }
        manualRun(this.state, this.#ctx);
    }

    /** Input made by a script does nothing. The console says it once: a script can press a thousand times a second. */
    refuseScript(): void {
        if (this.#scriptRefused) {
            return;
        }
        this.#scriptRefused = true;
        this.pushLog(scriptRefusedLog());
    }

    buy(id: UpgradeId): void {
        const count = upgradeCount(this.state, id, this.buyAmount);
        const result = buyUpgrade(this.state, id, this.#ctx, false, count);
        if (result.ok) {
            this.#clearRefusal();
            this.#pulse(id);
            return;
        }
        this.#refuse(upgradeRefusal(id, result.reason));
    }

    buySkill(id: SkillId): void {
        const result = buySkill(this.state, id, this.#ctx);
        if (result.ok) {
            this.#clearRefusal();
            return;
        }
        this.#refuse(skillRefusal(id, result.reason));
    }

    patch(uid: number): void {
        patchAnomaly(this.state, uid, this.#ctx);
    }

    /** One step of the incident fix of a critical anomaly; the last one brings production back. */
    fixIncident(): void {
        if (incidentFixStep(this.state, this.#ctx) && !this.state.critical) {
            this.save();
        }
    }

    refactor(): number {
        const gained = refactor(this.state, this.#ctx);
        if (gained > 0) {
            this.save();
        }
        return gained;
    }

    /** Ships the goal of the moment: the next release, or the Singularity in the last era. */
    ship(): void {
        if (shipRelease(this.state, this.#ctx) || reachSingularity(this.state, this.#ctx)) {
            this.save();
        }
    }

    toggleEra(era: EraId): void {
        const group = this.#shopGroups().find((candidate) => candidate.era === era);
        if (group) {
            this.eraFolds = { ...this.eraFolds, [era]: group.collapsed };
        }
    }

    #shopGroups(): ShopGroup[] {
        return shopGroups(this.state, this.fmt, this.language, this.eraFolds, this.buyAmount);
    }

    pickRewrite(id: RewriteId): void {
        applyRewrite(this.state, id, this.#ctx);
    }

    /** New Game+: a fresh run with Commits x2; the ending screen and the old run's log go away. */
    grandRefactor(): void {
        const before = this.log.length;
        const pins = this.pins;
        this.pins = [];
        if (!grandRefactor(this.state, this.#ctx)) {
            this.pins = pins;
        } else {
            // The lines of the Grand Refactoring itself stay: its tag and the script remembering the way.
            this.log = this.log.slice(before);
            this.#resetHints();
            this.#pinSeen = 0;
            this.celebration = null;
            this.endStory();
            this.eraFolds = {};
            this.save();
        }
    }

    closeCelebration(): void {
        this.celebration = null;
    }

    /** Keyboard actions; `at` places the floating number of a keyboard run(). */
    shortcut(action: ShortcutAction, at?: { x: number; y: number }): void {
        switch (action.type) {
            case 'run':
                this.run(at?.x, at?.y);
                break;
            case 'buy': {
                const row = shortcutRows(this.#shopGroups())[action.index];
                if (row) {
                    this.buy(row.id);
                }
                break;
            }
            case 'buyUpgrade':
                this.buy(action.id);
                break;
            case 'patch': {
                // A critical anomaly comes first: nothing else matters while production is down.
                if (this.state.critical) {
                    this.fixIncident();
                    break;
                }
                const oldest = this.state.anomalies[0];
                if (oldest) {
                    this.patch(oldest.uid);
                }
                break;
            }
            case 'tab':
                if (action.tab === 'debug') {
                    this.toggleDebug();
                    break;
                }
                this.setTab(action.tab);
                break;
        }
    }

    setTab(tab: PanelTab): void {
        this.tab = tab;
    }

    setLocale(locale: Locale): void {
        this.locale = locale;
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.locale, locale);
        }
    }

    setCurrency(currency: CurrencyCode): void {
        this.ownCurrency = currency;
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.currency, currency);
        }
    }

    setCodeLanguage(setting: CodeLanguageSetting): void {
        this.codeLanguage = setting;
        this.#setCheckedOut(null);
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.codeLanguage, setting);
        }
    }

    setDrawing(drawing: StoryDrawing): void {
        this.drawing = drawing;
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.storyDrawing, drawing);
        }
    }

    setPlayerName(name: string): void {
        this.playerName = name;
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.playerName, name);
        }
    }

    setSound(on: boolean): void {
        this.soundOn = on;
        if (on) {
            this.#sound?.unlock();
        }
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.sound, on ? 'on' : 'off');
        }
    }

    setBuyAmount(amount: BuyAmount): void {
        this.buyAmount = amount;
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.buyAmount, String(amount));
        }
    }

    setKeyHints(on: boolean): void {
        this.keyHintsOn = on;
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.keyHints, on ? 'on' : 'off');
        }
    }

    setHints(on: boolean): void {
        this.hintsOn = on;
        if (!on) {
            this.#forcedHint = null;
            this.hint = null;
        }
        if (this.#persist) {
            this.#storage.setItem(STORAGE_KEYS.hints, on ? 'on' : 'off');
        }
    }

    //#endregion
    //#region Saves

    save(): void {
        if (!this.#persist) {
            return;
        }
        recordSessionAverage(this.state);
        this.state.lastSavedAt = this.#now();
        this.#storage.setItem(STORAGE_KEYS.save, serializeState($state.snapshot(this.state)));
    }

    /** The save as a file to download, dated by the game clock. */
    exportSave(): SaveDownload {
        return saveDownload($state.snapshot(this.state), __APP_RELEASE__, new Date(this.#now()));
    }

    importSave(text: string): boolean {
        try {
            this.#changeGame(importSave(text, this.#now()));
        } catch (error) {
            if (error instanceof SaveError) {
                return false;
            }
            throw error;
        }
        this.save();
        return true;
    }

    /** Another game takes the place of this one. */
    #changeGame(state: GameState): void {
        this.state = state;
        this.log = [];
        this.#setCheckedOut(null);
        this.#resetHints();
        this.#resetStory();
    }

    /** Starts the era's critical anomaly now, from the settings: a drill of the incident fix. */
    triggerIncident(): void {
        if (!this.state.critical) {
            spawnCritical(this.state, this.#ctx, true);
        }
    }

    hardReset(): void {
        this.#changeGame(createInitialState(this.#now()));
        this.save();
    }

    #load(): void {
        const saved = this.#loadSave();
        this.#resetStory();
        if (this.onBranch) {
            // Also after "Got it": it says why the code is not in the era's language, and offers the way back.
            this.#pin(eraBranch(this.state.era));
        }
        if (saved) {
            applyOfflineProgress(this.state, this.#now(), this.#ctx);
        }
    }

    /** `false` when there is no save to go on with: the game is a new one. */
    #loadSave(): boolean {
        const raw = this.#storage.getItem(STORAGE_KEYS.save);
        if (!raw) {
            this.state = createInitialState(this.#now());
            return false;
        }
        try {
            this.state = deserializeState(raw, this.#now());
            return true;
        } catch (error) {
            // Keep the damaged save aside rather than overwrite it, so it can still be recovered by hand.
            console.warn('[code-architect] Save could not be read, starting a new game.', error);
            this.#storage.setItem(STORAGE_KEYS.brokenSave, raw);
            this.state = createInitialState(this.#now());
            return false;
        }
    }

    //#endregion
    //#region Debug builds

    /** Applies a cheat with the game's own context, so the log, sounds and celebrations follow. */
    cheat(change: (state: GameState, ctx: EngineContext) => void): void {
        if (!DEBUG_ENABLED) {
            return;
        }
        this.#keepPrecheat();
        change(this.state, this.#ctx);
        this.save();
    }

    /** Swaps in a state built elsewhere (an era reached by the simulator). */
    cheatTo(state: GameState): void {
        if (!DEBUG_ENABLED) {
            return;
        }
        this.#keepPrecheat();
        this.#replaceState(state);
        this.save();
    }

    /** Pins a hint whatever its rule says, to review its text; dismissing it marks it shown as usual. */
    forceHint(id: HintId): void {
        if (!DEBUG_ENABLED) {
            return;
        }
        this.#forcedHint = id;
        this.hint = id;
    }

    /** Shows a story screen over the game as it is, to review it. The ending comes with its page. */
    forceStory(moment: StoryMoment): void {
        if (!DEBUG_ENABLED) {
            return;
        }
        this.celebration = moment.kind === 'ending' ? { version: moment.version } : null;
        this.#showStory(moment);
    }

    /** Pins a line of the story now, unlocked or not. */
    forcePin(id: LoreId): void {
        if (!DEBUG_ENABLED) {
            return;
        }
        this.#pinSeen = 0;
        this.pins = [id];
    }

    /** Opens the debug panel in place of the panel tabs, or goes back to the tab it replaced. */
    toggleDebug(): void {
        if (!DEBUG_ENABLED) {
            return;
        }
        if (this.tab === 'debug') {
            this.tab = this.#tabBeforeDebug;
            return;
        }
        this.#tabBeforeDebug = this.tab;
        this.tab = 'debug';
    }

    setSpeed(speed: number): void {
        if (!DEBUG_ENABLED) {
            return;
        }
        if (speed !== 1) {
            this.#keepPrecheat();
        }
        this.speed = speed;
    }

    /** Brings back the save from before the first cheat; the next cheat keeps a new one. */
    restorePrecheat(): void {
        const raw = this.#storage.getItem(STORAGE_KEYS.precheatSave);
        if (!DEBUG_ENABLED || raw === null) {
            return;
        }
        this.#storage.removeItem(STORAGE_KEYS.precheatSave);
        this.hasPrecheat = false;
        this.speed = 1;
        try {
            // No offline catch-up: the time spent cheating was not time away.
            this.#replaceState(deserializeState(raw, this.#now()));
        } catch (error) {
            console.warn('[code-architect] Pre-cheat save could not be read, kept aside.', error);
            this.#storage.setItem(STORAGE_KEYS.brokenSave, raw);
            return;
        }
        this.save();
    }

    /** The first cheat keeps the save it is about to change, until it is restored. */
    #keepPrecheat(): void {
        if (!this.#persist || this.hasPrecheat) {
            return;
        }
        this.save();
        const raw = this.#storage.getItem(STORAGE_KEYS.save);
        if (raw !== null) {
            this.#storage.setItem(STORAGE_KEYS.precheatSave, raw);
            this.hasPrecheat = true;
        }
    }

    #replaceState(state: GameState): void {
        this.#changeGame(state);
        this.eraFolds = {};
    }

    //#endregion
    //#region Feedback

    #onEvent(event: GameEvent): void {
        const cue = cueFor(event);
        if (cue && this.soundOn) {
            this.#sound?.play(cue, currentEra(this.state));
        }
        if (event.type === 'released' || event.type === 'singularity' || event.type === 'grand-refactor') {
            this.#endCheckout();
        }
        if (event.type === 'released') {
            this.#showStory({ kind: 'release', era: event.era, version: event.version });
        }
        if (event.type === 'singularity') {
            const version = formatVersion(currentVersion(this.state));
            this.celebration = { version };
            // New Game+ knows who prev was: its ending goes straight to the page.
            if (this.state.ngPlus === 0) {
                this.#showStory({ kind: 'ending', version });
            }
        }
        if (event.type === 'critical-spawned') {
            this.shaking = true;
            setTimeout(() => {
                this.shaking = false;
            }, SHAKE_MS);
        }
        if (event.type === 'cycle' && event.manual) {
            this.addFloater(this.fmt.money(event.amount), 'gain');
        }
        if ((event.type === 'crit' || event.type === 'quantum') && !event.manual) {
            // The loop's lucky cycles and quantum hits only pay: shown, they would fire every frame once the loop is fast.
            return;
        }
        if (event.type === 'crit' || event.type === 'quantum') {
            this.#celebrate(event.type, event.amount);
            const now = this.#now();
            if (now - this.#lastCritLog < CRIT_LOG_EVERY_MS) {
                return;
            }
            this.#lastCritLog = now;
        }
        if (event.type === 'lore' && !hasOwnScreen(event.id)) {
            // It joins the log once read.
            this.#pin(event.id);
            return;
        }
        const draft = logForEvent(event, this.state.era);
        if (draft) {
            this.pushLog(draft);
        }
        if (event.type === 'released') {
            this.pushLog(languagesUnlockedLog(event.era));
        }
    }

    pushLog(draft: LogDraft): void {
        this.log.push({ id: this.#nextId++, ...draft });
        if (this.log.length > LOG_LIMIT) {
            this.log.splice(0, this.log.length - LOG_LIMIT);
        }
    }

    addFloater(text: string, tone: FloaterTone, at = this.#lastClick): void {
        const jitter = () => (Math.random() - 0.5) * 24;
        const floater = { id: this.#nextId++, x: at.x + jitter(), y: at.y + jitter(), text, tone };
        this.floaters.push(floater);
        setTimeout(() => {
            this.floaters = this.floaters.filter((item) => item.id !== floater.id);
        }, FLOATER_MS);
    }

    #celebrate(tone: 'crit' | 'quantum', amount: number): void {
        const now = this.#now();
        if (now - this.#lastCelebrated[tone] < CELEBRATE_EVERY_MS) {
            return;
        }
        this.#lastCelebrated[tone] = now;
        this.addFloater(`+${this.fmt.money(amount)}`, tone);
        if (tone === 'crit') {
            return;
        }
        this.flash = tone;
        this.shaking = true;
        setTimeout(() => {
            this.shaking = false;
            this.flash = null;
        }, SHAKE_MS);
    }

    #refuse(refusal: Refusal | null): void {
        if (!refusal || refusal.source === this.refused?.source) {
            // Already shown: a held key would make it blink without end.
            return;
        }
        const { target } = refusal;
        if (target.type === 'upgrade') {
            // A key can ask from any tab, and only the shop shows the parent.
            this.setTab('shop');
            const group = this.#shopGroups().find(({ rows }) => rows.some((row) => row.id === target.id));
            if (group?.collapsed && group.era !== null) {
                this.toggleEra(group.era);
            }
        }
        this.refused = refusal;
        clearTimeout(this.#refusedTimer);
        this.#refusedTimer = setTimeout(() => this.#clearRefusal(), REFUSED_MS);
    }

    #clearRefusal(): void {
        clearTimeout(this.#refusedTimer);
        this.refused = null;
    }

    #pulse(id: UpgradeId): void {
        this.highlight = id;
        setTimeout(() => {
            if (this.highlight === id) {
                this.highlight = null;
            }
        }, HIGHLIGHT_MS);
    }

    //#endregion
}

function cueFor(event: GameEvent): SoundCue | null {
    switch (event.type) {
        case 'cycle':
            return event.manual ? 'click' : null;
        case 'purchase':
            return event.auto ? null : 'buy';
        case 'crit':
            return event.manual ? 'crit' : null;
        case 'quantum':
            return event.manual ? 'quantum' : null;
        case 'anomaly-spawned':
            return 'anomaly';
        case 'anomaly-patched':
            return event.auto ? null : 'patch';
        case 'released':
            return 'era';
        case 'refactor':
            return 'refactor';
        case 'singularity':
        case 'grand-refactor':
            return 'singularity';
        case 'rewrite':
            return 'buy';
        case 'critical-spawned':
            return 'incident';
        case 'incident-fix-step':
            return 'fixStep';
        case 'critical-fixed':
            return 'fixed';
        case 'replicated':
        case 'anomaly-expired':
        case 'release-unlocked':
        case 'offline':
        case 'lore':
            return null;
    }
}
