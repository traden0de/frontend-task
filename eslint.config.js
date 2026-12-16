import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
    { ignores: ['**/dist/**'] },
    js.configs.recommended,
    ...ts.configs.recommended,
    {
        files: ['**/*.{js,ts,tsx}'],
        languageOptions: { globals: { ...globals.browser, ...globals.node, ...globals.worker } },
    },
    {
        files: ['**/*.tsx'],
        plugins: { 'react-hooks': hooks },
        rules: hooks.configs.recommended.rules,
    },
);
