import { describe, expect, it } from 'vitest';
import { runPoint } from '../../src/ui/lib/run-point';

const pane = { left: 100, right: 500, top: 200, bottom: 600 };
const line = (top: number, left = 120) => ({ left, right: left + 80, top, bottom: top + 20 });

describe('runPoint', () => {
    it('stays on a control in view', () => {
        expect(runPoint(line(300), pane)).toEqual({ x: 160, y: 300 });
        expect(runPoint(line(700))).toEqual({ x: 160, y: 700 });
    });

    it('stops at the edge of the pane the line is scrolled out of', () => {
        expect(runPoint(line(900), pane).y).toBe(588);
        expect(runPoint(line(-50), pane).y).toBe(256);
        expect(runPoint(line(300, -200), pane).x).toBe(100);
        expect(runPoint(line(300, 900), pane).x).toBe(500);
    });

    it('keeps the number of a line at the very edge inside the pane', () => {
        expect(runPoint(line(201), pane).y).toBe(256);
        expect(runPoint(line(599), pane).y).toBe(588);
    });

    it('stays inside a pane too short for its insets', () => {
        const short = { ...pane, bottom: 240 };
        expect(runPoint(line(900), short).y).toBe(228);
        expect(runPoint(line(-50), short).y).toBe(228);
    });
});
