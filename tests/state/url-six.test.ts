import { describe, expect, it } from 'vitest';
import { readUrl } from '../../src/state/url';

/* CHANGES-FROM-LEGACY.md, L97: a link carries a number past 99999, written plain; five digits and fewer as the catalogue writes them. */
describe('readUrl - the spacecraft', () => {
  it('reads one to six digits', () => {
    expect(readUrl('?sat=25544').sat).toBe('25544');
    expect(readUrl('?sat=1804').sat).toBe('01804');
    expect(readUrl('?sat=148493').sat).toBe('148493');
    expect(readUrl('?sat=012345').sat).toBe('12345');
    for (const s of ['1234567', 'A0000', '', '25544x']) expect(readUrl('?sat=' + s).sat).toBeUndefined();
  });
});
