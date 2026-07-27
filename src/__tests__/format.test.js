import { describe, it, expect } from 'vitest';
import { formatRp, escapeHtml, getElapsedMinutes, formatDuration, formatTimeShort, formatDateShort } from '../format.js';

describe('formatRp', () => {
  it('formats positive numbers', () => {
    expect(formatRp(25000)).toBe('Rp 25.000');
  });
  it('formats zero', () => {
    expect(formatRp(0)).toBe('Rp 0');
  });
  it('handles undefined/null', () => {
    expect(formatRp(undefined)).toBe('Rp 0');
    expect(formatRp(null)).toBe('Rp 0');
  });
  it('rounds down negative to zero', () => {
    expect(formatRp(-100)).toBe('Rp 0');
  });
});

describe('escapeHtml', () => {
  it('escapes & < > " \'', () => {
    expect(escapeHtml('<script>alert("x&y")</script>'))
      .toBe('&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;');
  });
  it('returns empty string for null/undefined', () => {
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });
  it('passes through safe strings', () => {
    expect(escapeHtml('hello world')).toBe('hello world');
    expect(escapeHtml('')).toBe('');
  });
});

describe('getElapsedMinutes', () => {
  it('returns 0 for invalid date', () => {
    expect(getElapsedMinutes(null)).toBe(0);
    expect(getElapsedMinutes('')).toBe(0);
  });
  it('returns non-negative', () => {
    const future = new Date(Date.now() + 3600000).toISOString();
    expect(getElapsedMinutes(future)).toBe(0);
  });
});

describe('formatDuration', () => {
  it('formats minutes only', () => {
    expect(formatDuration(45)).toBe('45m');
  });
  it('formats hours and minutes', () => {
    expect(formatDuration(125)).toBe('2j 5m');
  });
  it('formats exact hour', () => {
    expect(formatDuration(60)).toBe('1j 0m');
  });
});

describe('formatTimeShort', () => {
  it('returns time string', () => {
    const result = formatTimeShort(new Date(2026, 0, 1, 14, 30).toISOString());
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });
});

describe('formatDateShort', () => {
  it('returns short date', () => {
    const result = formatDateShort('2026-07-27T12:00:00');
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });
});
