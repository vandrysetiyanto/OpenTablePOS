import { describe, it, expect, beforeEach } from 'vitest';
import { verifyPin, isDefaultPin, saveNewPin, toggleOwnerMode, resetPinAttempts } from '../services/auth.js';
import * as store from '../store.js';

beforeEach(() => {
  resetPinAttempts();
  store.setState({ isOwner: false });
  localStorage.clear();
});

describe('verifyPin', () => {
  it('accepts default PIN 1234', async () => {
    const result = await verifyPin('1234');
    expect(result).toBe(true);
    expect(store.getState().isOwner).toBe(true);
  });

  it('rejects wrong PIN', async () => {
    await expect(verifyPin('0000')).rejects.toThrow('PIN Salah');
  });

  it('rejects empty PIN', async () => {
    await expect(verifyPin('')).rejects.toThrow('PIN Salah');
  });

  it('locks after 5 failed attempts', async () => {
    for (let i = 0; i < 5; i++) {
      try { await verifyPin('wrong'); } catch (_) {}
    }
    await expect(verifyPin('1234')).rejects.toThrow('Terlalu banyak percobaan');
  });
});

describe('isDefaultPin', () => {
  it('returns true when default 1234 is stored', async () => {
    expect(await isDefaultPin()).toBe(true);
  });

  it('returns false after PIN change', async () => {
    await saveNewPin('5678');
    expect(await isDefaultPin()).toBe(false);
  });
});

describe('saveNewPin', () => {
  it('rejects PIN shorter than 4 chars', async () => {
    const result = await saveNewPin('123');
    expect(result).toBe(false);
  });

  it('saves and verifies new PIN', async () => {
    const result = await saveNewPin('9876');
    expect(result).toBe(true);
    const verifyResult = await verifyPin('9876');
    expect(verifyResult).toBe(true);
  });
});

describe('toggleOwnerMode', () => {
  it('returns logged_out when owner mode active', () => {
    store.setState({ isOwner: true });
    expect(toggleOwnerMode()).toBe('logged_out');
    expect(store.getState().isOwner).toBe(false);
  });

  it('returns show_pin_modal when not active', () => {
    expect(toggleOwnerMode()).toBe('show_pin_modal');
  });
});
