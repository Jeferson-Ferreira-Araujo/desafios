import { makeId, uuidv4 } from '../id';

describe('uuidv4', () => {
  it('matches the RFC-4122 v4 shape', () => {
    const re = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    for (let i = 0; i < 200; i++) expect(uuidv4()).toMatch(re);
  });

  it('is unique across many calls', () => {
    const set = new Set(Array.from({ length: 5000 }, () => uuidv4()));
    expect(set.size).toBe(5000);
  });
});

describe('makeId', () => {
  it('applies the prefix and stays unique', () => {
    const a = makeId('p_');
    expect(a.startsWith('p_')).toBe(true);
    const set = new Set(Array.from({ length: 1000 }, () => makeId('e_')));
    expect(set.size).toBe(1000);
  });
});
