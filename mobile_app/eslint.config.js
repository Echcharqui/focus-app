// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/KeyboardForm.tsx'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [
          { name: 'react-native', importNames: ['KeyboardAvoidingView'], message: 'Use the shared KeyboardForm.' },
          { name: 'react-native-keyboard-controller', message: 'Use the shared KeyboardForm.' },
        ],
      }],
    },
  },
]);
