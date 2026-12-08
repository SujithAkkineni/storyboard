import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { Blob as NodeBlob } from 'node:buffer';

if (typeof globalThis.Blob !== 'undefined') {
  globalThis.Blob = NodeBlob;
}

