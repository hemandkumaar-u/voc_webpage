import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/**/*.test.ts'],
    testTimeout: 20000,
    hookTimeout: 20000,
    fileParallelism: false,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/voc_scout_group_test',
      JWT_SECRET: 'vitest_test_jwt_secret_key_for_voc_scouts',
      JWT_EXPIRES_IN: '1h',
      CORS_ORIGIN: '*',
    },
  },
});
