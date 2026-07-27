import { describe, it, expect } from 'vitest';
import { getData, setData, removeData, clearAll } from '../storage.js';

describe('getData / setData', () => {
  it('returns default when key not found', () => {
    expect(getData('nonexistent', [])).toEqual([]);
  });
  it('stores and retrieves values', () => {
    setData('test_key', { a: 1, b: 'hello' });
    expect(getData('test_key', {})).toEqual({ a: 1, b: 'hello' });
  });
  it('handles JSON parse errors gracefully', () => {
    localStorage.setItem('bad_json', '{not valid}');
    expect(getData('bad_json', 'fallback')).toBe('fallback');
  });
});

describe('removeData', () => {
  it('removes key', () => {
    setData('temp', 'value');
    removeData('temp');
    expect(getData('temp', null)).toBeNull();
  });
});

describe('clearAll', () => {
  it('clears all localStorage data', () => {
    setData('a', 1);
    setData('b', 2);
    clearAll();
    expect(getData('a', null)).toBeNull();
    expect(getData('b', null)).toBeNull();
  });
});
