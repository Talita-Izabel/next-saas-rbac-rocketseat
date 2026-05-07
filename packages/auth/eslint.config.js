import library from '@saas/eslint-config/library';

export default [
  ...library,
  {
    ignores: ['dist', 'node_modules', 'build'],
  },
];
