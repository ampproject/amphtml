const tsPlugin = require('@typescript-eslint/eslint-plugin');
const tsParser = require('@typescript-eslint/parser');
const chaiExpectPlugin = require('eslint-plugin-chai-expect');
const eslintPluginPlugin = require('eslint-plugin-eslint-plugin').default;
const importPlugin = require('eslint-plugin-import');
const jsdocPlugin = require('eslint-plugin-jsdoc');
const moduleResolverPlugin = require('eslint-plugin-module-resolver');
const prettierPlugin = require('eslint-plugin-prettier');
const reactPlugin = require('eslint-plugin-react');
const reactHooksPlugin = require('eslint-plugin-react-hooks');
const sortDestructureKeysPlugin = require('eslint-plugin-sort-destructure-keys');
const fs = require('fs');
const globals = require('globals');

const {
  getImportResolver,
} = require('./build-system/babel-config/import-resolver');
const {isCiBuild} = require('./build-system/common/ci');
const localPlugin = require('./build-system/eslint-rules');
const {
  ignoreFile,
  splitIgnoreListByHeader,
} = require('./build-system/tasks/check-ignore-lists');
const {
  forbiddenTermsGlobal,
  forbiddenTermsSrcInclusive,
} = require('./build-system/test-configs/forbidden-terms');

const importAliases = getImportResolver().alias;

/**
 * Dynamically extracts experiment globals from the config file.
 *
 * @return {!Object}
 */
function getExperimentGlobals() {
  const experiments = Object.keys(
    JSON.parse(
      fs.readFileSync(
        'build-system/global-configs/experiments-const.json',
        'utf8'
      )
    )
  );
  const experimentGlobals = {};
  experiments.forEach(
    (experiment) => (experimentGlobals[experiment] = 'readonly')
  );
  return experimentGlobals;
}

/**
 * Reads the `# [GLOBALLY IGNORED]` section of `.gitignore` into flat-config
 * ignore globs so ESLint stays in sync with `.gitignore` and `amp clean`.
 *
 * @return {!Array<string>}
 */
function getGlobalIgnorePatterns() {
  const [, below] = splitIgnoreListByHeader(
    fs.readFileSync(ignoreFile, 'utf8')
  );
  return below
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .flatMap((line) => {
      if (!line.includes('/')) {
        return [`**/${line}`, `**/${line}/**`];
      }
      const normalized = line.replace(/^\//, '');
      return [normalized, `${normalized}/**`];
    });
}

const testGlobals = {
  'it': 'readonly',
  'chai': 'readonly',
  'expect': 'readonly',
  'describe': 'readonly',
  'beforeEach': 'readonly',
  'afterEach': 'readonly',
  'before': 'readonly',
  'after': 'readonly',
  'assert': 'readonly',
  'describes': 'writable',
  'allowConsoleError': 'readonly',
  'expectAsyncConsoleError': 'readonly',
  'restoreAsyncErrorThrows': 'readonly',
  'stubAsyncErrorThrows': 'readonly',
  'Key': 'readonly',
};

const jsdocOffRules = {
  'jsdoc/check-param-names': 0,
  'jsdoc/check-tag-names': 0,
  'jsdoc/check-types': 0,
  'jsdoc/require-jsdoc': 0,
  'jsdoc/require-param': 0,
  'jsdoc/require-param-name': 0,
  'jsdoc/require-param-type': 0,
  'jsdoc/require-returns': 0,
  'jsdoc/require-returns-type': 0,
};

module.exports = [
  {
    ignores: [
      '**/node_modules/**',
      'build-system/babel-plugins/**/fixtures/**/*.js',
      'build-system/babel-plugins/**/fixtures/**/*.mjs',
      'build-system/compile/json-schema/test/output/**/*.js',
      'build-system/tasks/make-extension/template/**/*',
      'examples/amp-script/todomvc.ssr.js',
      'examples/amp-script/vue-todomvc.js',
      'extensions/amp-a4a/0.1/test/testdata/**',
      'src/purifier/noop.js',
      'testing/local-amp-chrome-extension/**',
      'third_party/**',
      'validator/**',
      ...getGlobalIgnorePatterns(),
    ],
  },
  {
    files: ['**/*.{js,jsx,mjs,cjs,ts,tsx}'],
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
      globals: {
        ...globals.es2015,
        ...globals.browser,
        ...getExperimentGlobals(),
        'IS_ESM': 'readonly',
        'IS_SSR_CSS': 'readonly',
        'IS_SXG': 'readonly',
        'IS_MINIFIED': 'readonly',
        'IS_PROD': 'readonly',
        'INTERNAL_RUNTIME_VERSION': 'readonly',
        'AMP_STORY_SUPPORTED_LANGUAGES': 'readonly',
        'AMP': 'readonly',
        'context': 'readonly',
        'global': 'readonly',
        'globalThis': 'readonly',
      },
    },
    plugins: {
      'chai-expect': chaiExpectPlugin,
      'import': importPlugin,
      'jsdoc': jsdocPlugin,
      'local': localPlugin,
      'module-resolver': moduleResolverPlugin,
      'prettier': prettierPlugin,
      'react': reactPlugin,
      'react-hooks': reactHooksPlugin,
      'sort-destructure-keys': sortDestructureKeysPlugin,
      '@typescript-eslint': tsPlugin,
    },
    settings: {
      'jsdoc': {
        'tagNamePreference': {
          'augments': 'extends',
          'constant': 'const',
          'class': 'constructor',
          'file': 'fileoverview',
          'returns': 'return',
        },
        'allowOverrideWithoutParam': true,
      },
      'react': {
        'pragma': 'Preact',
      },
      'import/resolver': {
        // This makes it possible to eventually enable the built-in import linting
        // rules to detect invalid imports, imports of things that aren't
        // exported, etc.
        [require.resolve('./build-system/babel-config/import-resolver')]:
          getImportResolver(),
      },
      'import/extensions': ['.js', '.jsx'],
      'import/external-module-folders': ['node_modules', 'third_party'],
      'import/ignore': [
        'node_modules',
        // Imports of `CSS` from JSS files are created at build time
        '\\.jss\\.js',
      ],
    },
    rules: {
      'chai-expect/missing-assertion': 2,
      'chai-expect/no-inner-compare': 2,
      'chai-expect/terminating-properties': 2,
      'curly': 2,

      // Rules restricting/standardizing import statements
      'import/no-unresolved': [
        'error',
        {
          // Ignore unresolved imports of build files
          'ignore': ['(\\./|#)build/.*'],
        },
      ],
      'import/named': 2,
      'import/namespace': 2,
      'import/no-useless-path-segments': ['error', {'noUselessIndex': true}],
      'import/no-absolute-path': 2,
      'import/export': 2,
      'import/no-deprecated': 2,
      'import/first': 2,
      'import/extensions': [
        'error',
        {
          'js': 'never',
          'mjs': 'always',
          'css': 'always',
          'jss': 'always',
        },
      ],
      // TODO(rcebulko): enable
      'import/no-mutable-exports': 0,
      'import/no-default-export': 0,

      // Rules validating JSDoc syntax, separate from type-checking
      'jsdoc/check-param-names': 2,
      'jsdoc/check-tag-names': [
        2,
        {
          'definedTags': [
            'closurePrimitive',
            'deprecated',
            'dict',
            'export',
            'final',
            'nocollapse',
            'package',
            'record',
            'restricted',
            'struct',
            'suppress',
            'template',
            'visibleForTesting',
            'jsx',
            'jsxFrag',
          ],
          'inlineTags': [
            'code',
            'see',
            'link',
            'linkcode',
            'linkplain',
            'tutorial',
            'inheritDoc',
            'label',
            'include',
            'includeCode',
          ],
        },
      ],
      'jsdoc/check-types': [
        2,
        {
          'noDefaults': true,
        },
      ],
      'jsdoc/require-jsdoc': [
        2,
        {
          'require': {
            'FunctionDeclaration': true,
            'MethodDefinition': true,
            'ClassDeclaration': false,
            'ArrowFunctionExpression': false,
            'FunctionExpression': false,
          },
        },
      ],
      'jsdoc/require-param': 2,
      'jsdoc/require-param-name': 2,
      'jsdoc/require-param-type': 2,
      'jsdoc/require-returns': [2, {forceReturnsWithAsync: true}],
      'jsdoc/require-returns-type': 2,

      // Custom repo rules defined in build-system/eslint-rules
      'local/await-expect': 2,
      'local/camelcase': 2,
      'local/closure-type-primitives': 2,
      'local/core-dom-jsx': 2,
      'local/enums': 2,
      'local/get-mode-usage': 2,
      'local/html-template': 2,
      'local/is-experiment-on': 2,
      'local/json-configuration': 2,
      'local/jss-animation-name': 2,
      'local/no-arrow-on-register-functions': 2,
      'local/no-bigint': 2,
      'local/no-deep-destructuring': 2,
      'local/no-duplicate-import': 2,
      'local/no-dynamic-import': 2,
      'local/no-es2015-number-props': 2,
      'local/no-export-side-effect': 2,
      'local/no-forbidden-terms': [
        2,
        forbiddenTermsGlobal,
        forbiddenTermsSrcInclusive,
      ],
      'local/no-function-async': 2,
      'local/no-function-generator': 2,
      'local/no-global': 0,
      'local/no-has-own-property-method': 2,
      'local/no-import': 2,
      'local/no-import-meta': 2,
      'local/no-import-rename': 2,
      'local/no-invalid-this': 2,
      'local/no-log-array': 2,
      'local/no-mixed-interpolation': 2,
      'local/no-mixed-operators': 2,
      'local/no-module-exports': 2,
      'local/no-style-display': 2,
      'local/no-style-property-setting': 2,
      'local/no-swallow-return-from-allow-console-error': 2,
      'local/no-unload-listener': 2,
      'local/objstr-literal': 2,
      'local/preact': 2,
      'local/prefer-deferred-promise': 0,
      'local/prefer-destructuring': 2,
      'local/prefer-spread-props': 2,
      'local/prefer-unnested-spread-objects': 2,
      'local/private-prop-names': 2,
      'local/query-selector': 2,
      'local/restrict-this-access': [
        2,
        {
          className: 'PreactBaseElement',
          allowed: [
            'api',
            'element',
            'getProp',
            'loadable',
            'mutateElement',
            'mutateProps',
            'registerApiAction',
            'triggerEvent',
            'usesLoading',
            'usesShadowDom',
            'win',
          ],
        },
      ],
      'local/todo-format': 0,
      'local/unused-private-field': 2,
      'local/vsync': 0,
      'local/window-property-name': 2,

      'module-resolver/use-alias': ['error', {'alias': importAliases}],
      'no-alert': 2,
      'no-cond-assign': 2,
      'no-debugger': 2,
      'no-div-regex': 2,
      'no-dupe-keys': 2,
      'no-eval': 2,
      'no-extend-native': 2,
      'no-extra-bind': 2,
      'no-global-assign': 2,
      'no-implicit-coercion': [
        2,
        {
          'boolean': false,
        },
      ],
      'no-implied-eval': 2,
      'no-iterator': 2,
      'no-lone-blocks': 2,
      'no-redeclare': 2,
      'no-restricted-globals': [2, 'error', 'event', 'Animation'],
      'no-restricted-syntax': [
        2,
        // Ban all TS features that don't have a direct ECMAScript equivalent.
        {
          'selector': 'TSEnumDeclaration',
          'message': 'Enums are banned.',
        },
        {
          'selector': 'TSModuleDeclaration',
          'message': 'Namespaces are banned.',
        },
        {
          'selector': 'TSParameterProperty',
          'message': 'Parameter properties are banned.',
        },
        {
          'selector': 'Decorator',
          'message': 'Decorators are banned.',
        },
        {
          'selector': 'PropertyDefinition[declare="false"]:not([value])',
          'message':
            'Class properties should be declared or initialized. ' +
            'See https://github.com/ampproject/amphtml/pull/37387#discussion_r791232943',
        },
      ],
      'no-script-url': 2,
      'no-self-compare': 2,
      'no-sequences': 2,
      'no-throw-literal': 2,
      'no-unused-expressions': 0,
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        2,
        {
          'argsIgnorePattern': '^(var_args$|opt_|unused)',
          'caughtErrors': 'none',
          'varsIgnorePattern': '(AmpElement|Def|Interface)$',
        },
      ],
      'no-useless-call': 2,
      'no-useless-concat': 2,
      'no-undef': 2,
      'no-var': 2,
      'object-shorthand': [
        2,
        'properties',
        {
          'avoidQuotes': true,
        },
      ],
      'prefer-const': 2,
      'prettier/prettier': 2,
      'radix': 2,
      'react/jsx-uses-react': 2,
      'react/jsx-uses-vars': 2,
      'react-hooks/rules-of-hooks': 2,
      'react-hooks/exhaustive-deps': 2,
      'sort-destructure-keys/sort-destructure-keys': 2,
      'import/order': [
        2,
        {
          // Split up imports groups with exactly one newline
          'newlines-between': 'always',
          // Sort imports within each group alphabetically, ignoring case
          'alphabetize': {
            'order': 'asc',
            'caseInsensitive': true,
          },

          'pathGroups': [
            // Define each import alias (#core, #preact, etc.) as its own group.
            ...Object.keys(importAliases).map((alias) => ({
              // Group imports from `#alias/foobar` and `#alias` together.
              'pattern': `${alias}{,/**}`,
              'group': 'internal',
              'position': 'before',
            })),
          ],
          'pathGroupsExcludedImportTypes': Object.keys(importAliases),

          // Order the input groups first as builtins, then #internal, followed by
          // same-directory and submodule imports, then relative imports that
          // reach into parent directories.
          'groups': [
            // import * as Preact from '#preact/index'
            ['builtin', 'external'],
            'internal',
            ['index', 'sibling'],
            'parent',
          ],
        },
      ],
      'sort-imports': [
        2,
        {
          'allowSeparatedGroups': true,
          'ignoreDeclarationSort': true,
        },
      ],
    },
  },
  // TypeScript files
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      'jsdoc/require-jsdoc': 0,
      'jsdoc/require-param': 0,
      'jsdoc/require-param-type': 0,
      'jsdoc/require-returns': 0,
      'no-undef': 0,
      'import/no-unresolved': 0,
    },
  },
  // Test files
  {
    files: [
      'test/**/*.js',
      'extensions/**/test/**/*.js',
      'extensions/**/test-e2e/*.js',
      'ads/**/test/**/*.js',
      'testing/**/*.js',
      'build-system/**/test/*.js',
    ],
    languageOptions: {
      globals: testGlobals,
    },
    rules: {
      ...jsdocOffRules,
      'local/always-call-chai-methods': 2,
      'local/enums': 0,
      'local/no-bigint': 0,
      'local/no-dynamic-import': 0,
      'local/no-function-async': 0,
      'local/no-function-generator': 0,
      'local/no-import-meta': 0,
      'local/no-invalid-this': 0,
    },
  },
  {
    files: ['**/test-*', '**/*_test.js', '**/testing/**'],
    rules: {
      'local/no-forbidden-terms': [2, forbiddenTermsGlobal],
    },
  },
  {
    files: ['**/storybook/*.js'],
    settings: {
      'import/core-modules': [
        '@storybook/addon-knobs',
        '@storybook/addon-a11y',
        '@ampproject/storybook-addon',
      ],
    },
    rules: {
      'local/no-forbidden-terms': [2, forbiddenTermsGlobal],
      'jsdoc/require-jsdoc': 0,
    },
  },
  {
    files: [
      'eslint.config.js',
      'amp.js',
      'babel.config.js',
      'package-scripts.js',
    ],
    languageOptions: {
      globals: {
        'module': 'readonly',
        'process': 'readonly',
        'require': 'readonly',
      },
    },
    rules: {
      'local/no-forbidden-terms': 0,
      'local/no-module-exports': 0,
    },
  },
  {
    files: ['**/*.extern.js', '**/*.type.js'],
    rules: {
      'no-var': 0,
      'no-undef': 0,
      '@typescript-eslint/no-unused-vars': 0,
      'prefer-const': 0,
      'jsdoc/require-jsdoc': 0,
      'jsdoc/check-tag-names': 0,
      'local/closure-type-primitives': 0,
      'local/camelcase': 0,
    },
  },
  {
    files: ['**/rollup.config.js'],
    settings: {
      'import/core-modules': [
        '@rollup/plugin-alias',
        'rollup-plugin-babel',
        'rollup-plugin-cleanup',
      ],
    },
  },
  {
    files: ['extensions/**/1.0/**', 'src/preact/**', '**/storybook/**'],
    rules: {'local/preact-preferred-props': 2},
  },
  {
    // src/preact can directly import from 'preact' without issue.
    files: ['src/preact/**'],
    rules: {'local/no-import': 0},
  },
  {
    // Files that use JSX for plain DOM nodes instead of Preact
    files: [
      'extensions/amp-story/**',
      'extensions/amp-story-*/**',
      // Extensions whose version is lower than 1.0 do not use Preact
      'extensions/*/0.*/**',
    ],
    rules: {'local/preact': [2, '#core/dom/jsx']},
  },
  // Subdirectory overrides (migrated from per-directory .eslintrc.js files)
  {
    files: ['3p/**'],
    rules: {
      'local/no-style-display': 0,
    },
  },
  {
    files: ['ads/**'],
    rules: {
      'local/no-style-display': 0,
      'local/no-module-exports': 0,
      'local/query-selector': 0,
    },
  },
  {
    files: ['ads/google/a4a/**'],
    rules: {
      'local/no-style-display': 2,
    },
  },
  {
    files: ['src/**'],
    rules: {
      'local/no-global': 2,

      // These rules should apply to all AMP code. For now, they apply only to src
      'import/newline-after-import': 2,
      'import/no-dynamic-require': 2,
      'import/no-unused-modules': 2,
      'import/no-commonjs': 2,
      'import/no-amd': 2,
      'import/no-nodejs-modules': 2,
      'import/no-import-module-exports': 2,

      'import/no-restricted-paths': [
        'error',
        {
          'zones': [
            {
              // Disallow importing AMP dependencies into core
              'target': 'src/core',
              'from': 'src',
              'except': ['./core'],
            },
            {
              // Disallow importing AMP dependencies into preact/Bento
              'target': 'src/preact',
              'from': 'src',
              'except': ['./core', './preact'],
            },
            {
              // Disallow importing non-core dependencies into polyfills
              'target': 'src/polyfills',
              'from': 'src',
              'except': ['./core', './polyfills'],
            },
          ],
        },
      ],
    },
  },
  // Exclusions in src/ where imports are necessary or have not yet been migrated;
  // Do not add to this list
  {
    files: [
      'src/polyfills/fetch.js',
      // TEMPORARY, follow tracking issue #33631
      'src/preact/component/3p-frame.js',
    ],
    rules: {'import/no-restricted-paths': isCiBuild() ? 0 : 1},
  },
  {
    files: [
      'src/polyfills/custom-elements.extern.js',
      'src/experiments/shame.extern.js',
      'src/bento/components/**/*.js',
    ],
    rules: {'local/no-global': 0},
  },
  {
    files: ['src/base-element.js'],
    rules: {
      'local/no-private-props': 2,
    },
  },
  {
    files: ['src/**/storybook/*.js', 'src/**/rollup.config.js'],
    rules: {'import/no-nodejs-modules': 0},
  },
  {
    files: ['testing/**'],
    rules: {
      'local/no-export-side-effect': 0,
      'local/no-module-exports': 0,
      'local/no-style-property-setting': 0,
      'local/no-spread': 0,
      'local/query-selector': 0,
    },
  },
  {
    files: ['examples/**'],
    rules: {
      ...jsdocOffRules,
      'local/no-bigint': 0,
      'local/no-deep-destructuring': 0,
      'local/no-dynamic-import': 0,
      'local/no-es2015-number-props': 0,
      'local/no-export-side-effect': 0,
      'local/no-forbidden-terms': 0,
      'local/no-function-async': 0,
      'local/no-function-generator': 0,
      'local/no-global': 0,
      'local/no-has-own-property-method': 0,
      'local/no-import-meta': 0,
      'local/no-import-rename': 0,
      'local/no-import': 0,
      'local/no-invalid-this': 0,
      'local/no-log-array': 0,
      'local/no-mixed-operators': 0,
      'local/no-module-exports': 0,
      'local/no-style-display': 0,
      'local/no-style-property-setting': 0,
      'local/no-unload-listener': 0,
      'local/preact': 0,
      'local/prefer-deferred-promise': 0,
      'local/prefer-destructuring': 0,
      'local/prefer-spread-props': 0,
      'local/prefer-unnested-spread-objects': 0,
      'local/private-prop-names': 0,
      'local/query-selector': 0,
    },
  },
  {
    files: ['examples/**'],
    ignores: ['examples/visual-tests/**/*.js'],
    rules: {
      'no-undef': 0,
      'no-unused-vars': 0,
      'no-var': 0,
    },
  },
  {
    files: ['examples/visual-tests/**/*.js'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['build-system/**'],
    languageOptions: {
      globals: {
        ...globals.node,
        'require': 'readonly',
        'process': 'readonly',
        'exports': 'readonly',
        'it': 'readonly',
        'chai': 'readonly',
        'expect': 'readonly',
        'describe': 'readonly',
        'beforeEach': 'readonly',
        'afterEach': 'readonly',
        'before': 'readonly',
        'after': 'readonly',
        'assert': 'readonly',
        'describes': 'writable',
        'Key': 'readonly',
      },
    },
    rules: {
      'import/no-unresolved': 0,
      'import/order': 0,
      'local/enums': 0,
      'local/no-bigint': 0,
      'local/no-dynamic-import': 0,
      'local/no-export-side-effect': 0,
      'local/no-function-async': 0,
      'local/no-function-generator': 0,
      'local/no-has-own-property-method': 0,
      'local/no-import-meta': 0,
      'local/no-invalid-this': 0,
      'local/no-module-exports': 0,
      'module-resolver/use-alias': 0,
    },
  },
  {
    files: ['build-system/babel-config/**'],
    rules: {
      'local/prefer-spread-props': 0,
    },
  },
  {
    ...eslintPluginPlugin.configs.recommended,
    files: ['build-system/eslint-rules/**'],
    rules: {
      ...eslintPluginPlugin.configs.recommended.rules,
      'jsdoc/check-param-names': 0,
      'jsdoc/check-tag-names': 0,
      'jsdoc/check-types': 0,
      'jsdoc/require-param': 0,
      'jsdoc/require-param-name': 0,
      'jsdoc/require-param-type': 0,
      'jsdoc/require-returns-type': 0,
      // Rules newly added to eslint-plugin/recommended in v7
      'eslint-plugin/prefer-message-ids': 0,
      'eslint-plugin/require-meta-default-options': 0,
      'eslint-plugin/require-meta-schema': 0,
      'eslint-plugin/require-meta-schema-description': 0,
      'eslint-plugin/require-meta-type': 0,
    },
  },
  {
    files: ['build-system/test-configs/forbidden-terms.js'],
    rules: {
      // The terms referenced by this rule are defined in this file.
      'local/no-forbidden-terms': 0,
      // Ensures that allowlists in file are up-to-date.
      'local/forbidden-terms-config': 2,
    },
  },
  {
    // Allow sinon stub for release tagger tests
    files: ['build-system/release-tagger/test/**'],
    rules: {'local/no-forbidden-terms': 0},
  },
  {
    // Jest setup file for `amp babel-plugin-tests`.
    files: ['build-system/babel-plugins/testSetupFile.js'],
    languageOptions: {
      globals: globals.jest,
    },
  },
];
