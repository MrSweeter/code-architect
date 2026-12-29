import { describe, expect, it } from 'vitest';
import { importSave } from '../../src/core/save/save';
import { saveDownload } from '../../src/ui/lib/save-file';
import { makeState, NOW } from '../helpers';

describe('save download', () => {
    it('is a .json file named by era and local date, holding the save', () => {
        const state = makeState({
            patch: { era: 4, money: 12, lore: ['p1_init', 'p1_fortran', 'p2_asm', 'p3_perl'] },
        });
        const file = saveDownload(state, '0.1.0', new Date(2026, 0, 5, 23, 30));
        expect(file).toMatchObject({ name: 'code-architect-era4-2026-01-05.json', mime: 'application/json' });
        expect(importSave(file.text, NOW)).toEqual(state);
    });
});
