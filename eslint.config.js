import config from '@bug-hunt/eslint-config';

export default [
  ...config,
  {
    files: ['apps/web/next-env.d.ts'],
    rules: {
      '@typescript-eslint/triple-slash-reference': 'off',
    },
  },
];
