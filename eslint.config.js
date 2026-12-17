import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** @type {import('eslint').Linter.Config[]} */
export default [
	js.configs.recommended,
	...tseslint.configs.recommended,
	...svelte.configs['flat/recommended'],
	{
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node
			}
		},
		rules: {
			// `_name` marks a binding that exists only to be left out of a rest spread.
			'@typescript-eslint/no-unused-vars': [
				'error',
				{ varsIgnorePattern: '^_', argsIgnorePattern: '^_' }
			]
		}
	},
	{
		// Rune modules (*.svelte.ts) are plain TypeScript, not Svelte markup, so
		// they need the TS parser rather than the svelte one.
		files: ['**/*.svelte.ts'],
		languageOptions: {
			parser: tseslint.parser
		}
	},
	{
		// Type information, for the rules below that need it. The files outside
		// every tsconfig.json fall back to the default project.
		files: ['**/*.ts', '**/*.svelte'],
		languageOptions: {
			parserOptions: {
				projectService: {
					allowDefaultProject: [
						'vitest.config.ts',
						'apps/*/playwright.config.ts',
						'apps/web/scripts/*.ts'
					]
				},
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.svelte']
			}
		},
		rules: {
			// A dependency update that deprecates something we call fails the lint.
			'@typescript-eslint/no-deprecated': 'error'
		}
	},
	{
		files: ['**/*.svelte'],
		languageOptions: {
			parserOptions: {
				parser: tseslint.parser
			}
		},
		rules: {
			// Static site: links are external or in-page fragments, so resolve() is not applicable.
			'svelte/no-navigation-without-resolve': 'off'
		}
	},
	prettier,
	{
		ignores: ['**/build/', '**/.svelte-kit/', '**/dist/', '**/node_modules/']
	}
];
