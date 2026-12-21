import { describe, expect, it } from 'vitest';
import { navActive } from '../../src/ui/lib/nav';

describe('phone nav', () => {
    it('lights no item for the debug panel', () => {
        expect(navActive('panel', 'debug')).toBeNull();
        expect(navActive('script', 'debug')).toBe('script');
        expect(navActive('panel', 'git')).toBe('git');
    });
});
