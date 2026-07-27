import { beforeEach } from 'vitest';

// Mock crypto.subtle.digest for auth tests
if (!globalThis.crypto) {
  globalThis.crypto = {};
}
if (!globalThis.crypto.subtle) {
  globalThis.crypto.subtle = {
    digest: async (algo, data) => {
      // Simple SHA-256 mock — returns a deterministic hex string
      // In real tests, we verify against known hash values
      const str = Array.from(new Uint8Array(data)).map(b => String.fromCharCode(b)).join('');
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0;
      }
      const hex = Math.abs(hash).toString(16).padStart(64, '0');
      return new Uint8Array(hex.match(/.{2}/g).map(b => parseInt(b, 16)));
    }
  };
}

// Clear localStorage + reset modules before each test
beforeEach(() => {
  localStorage.clear();
});
