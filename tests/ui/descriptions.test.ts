import { describe, expect, it } from 'vitest';
import { ANOMALIES } from '../../src/core/data/anomalies';
import { BALANCE } from '../../src/core/data/balance';
import { type AnomalyKind, SKILL_IDS, UPGRADE_IDS } from '../../src/core/types';
import {
    anomalyDescriptionParams,
    skillDescriptionParams,
    upgradeDescriptionParams,
} from '../../src/ui/lib/descriptions';
import { createFormatter } from '../../src/ui/lib/formatter';

const en = createFormatter('en');
const fr = createFormatter('fr');
const ANOMALY_KINDS = Object.keys(ANOMALIES) as AnomalyKind[];
const placeholder = /\{\w+\}/;

describe('descriptions', () => {
    it.each([en, fr])('leaves no placeholder in any instruction or skill ($locale)', (fmt) => {
        for (const id of UPGRADE_IDS) {
            expect(fmt.t(`upgrade.${id}`, upgradeDescriptionParams(fmt, id)), id).not.toMatch(placeholder);
        }
        for (const id of SKILL_IDS) {
            expect(fmt.t(`skill.${id}.description`, skillDescriptionParams(fmt, id)), id).not.toMatch(placeholder);
        }
    });

    it.each([en, fr])('leaves no placeholder in anomaly rewards and penalties ($locale)', (fmt) => {
        for (const kind of ANOMALY_KINDS) {
            const params = { ...anomalyDescriptionParams(fmt, kind), target: 'x', delta: '+1' };
            expect(fmt.t(`anomaly.${kind}.reward`, params), kind).not.toMatch(placeholder);
            expect(fmt.t(`anomaly.${kind}.penalty`, params), kind).not.toMatch(placeholder);
        }
    });

    it('shows the balance values', () => {
        expect(BALANCE.marqueePerLevel).toBe(0.2);
        expect(en.t('upgrade.marquee', upgradeDescriptionParams(en, 'marquee'))).toContain('+20%');
        expect(fr.t('upgrade.marquee', upgradeDescriptionParams(fr, 'marquee'))).toContain('+20 %');
        expect(en.t('upgrade.var_mult', upgradeDescriptionParams(en, 'var_mult'))).toContain('1 + 0.1 x');
        expect(fr.t('upgrade.var_mult', upgradeDescriptionParams(fr, 'var_mult'))).toContain('1 + 0,1 x');
        expect(en.t('upgrade.sleep_time', upgradeDescriptionParams(en, 'sleep_time'))).toContain('-1.5%');
        expect(fr.t('upgrade.simulate', upgradeDescriptionParams(fr, 'simulate'))).toContain('x1,4');
    });
});
