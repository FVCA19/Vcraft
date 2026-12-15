// Cấu hình ESLint cho backend (lệnh: npm run lint).
import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'uploads/'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    rules: {
      // Tham số bắt đầu bằng _ là cố ý không dùng (ví dụ _res trong middleware)
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
];
