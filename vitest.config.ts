import { defineConfig } from 'vitest/config';
import { qwikVite } from '@builder.io/qwik/optimizer';

export default defineConfig({
	plugins: [qwikVite()],
	test: { include: ['test/**/*.test.{ts,tsx}'], testTimeout: 60_000 }
});
