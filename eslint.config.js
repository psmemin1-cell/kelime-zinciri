// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const TR_MSG = 'Türkçe İ/I için yanlış sonuç verir. src/words/normalize.ts içindeki toUpperTr/toLowerTr kullanın.';

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'android/*', 'ios/*', 'release/*', 'scripts/sources/*', '.expo/*'] },
  {
    rules: {
      'no-restricted-properties': [
        'error',
        { property: 'toUpperCase', message: TR_MSG },
        { property: 'toLowerCase', message: TR_MSG },
        { property: 'toLocaleUpperCase', message: TR_MSG },
        { property: 'toLocaleLowerCase', message: TR_MSG },
        { property: 'localeCompare', message: 'compareTr (TR_ALPHABET indeksi) kullanın.' },
      ],
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'react-native', importNames: ['TextInput'], message: 'Cihaz klavyesi açılmamalı; özel Keyboard bileşenini kullanın.' },
          ],
        },
      ],
    },
  },
]);
