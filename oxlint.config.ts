import { defineConfig } from "oxlint";

/**
 * Rules turned off (each group says why they do not fit this code).
 *
 * @param rules The names of the rules.
 * @returns The rules, each turned off.
 */
const off = (...rules: string[]): Record<string, "off"> =>
    Object.fromEntries(rules.map((rule) => [rule, "off"]));

export default defineConfig({
    plugins: [
        "eslint",
        "typescript",
        "unicorn",
        "oxc",
        "import",
        "jsdoc",
        "node",
        "promise",
        "vitest",
    ],
    // Enable these categories broadly and opt in to restriction rules individually.
    categories: {
        correctness: "error",
        suspicious: "error",
        pedantic: "error",
        perf: "error",
        style: "error",
    },
    options: { typeAware: true, reportUnusedDisableDirectives: "error" },
    // The benchmark is type-checked separately.
    ignorePatterns: ["scripts/benchmark/", "test/fixtures/html5lib-tests/"],
    rules: {
        eqeqeq: ["error", "smart"],
        "one-var": ["error", "never"],
        "func-style": ["error", "declaration", { allowArrowFunctions: true }],
        "prefer-arrow-callback": ["error", { allowNamedFunctions: true }],
        "prefer-destructuring": ["error", { object: true, array: false }],
        "capitalized-comments": [
            "error",
            "always",
            // (Lines continuing a comment continue its sentence.)
            { ignorePattern: "oxfmt-ignore", ignoreConsecutiveComments: true },
        ],
        yoda: ["error", "never"],
        "no-unused-vars": [
            "error",
            { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
        ],
        "unicorn/numeric-separators-style": [
            "error",
            { hexadecimal: { onlyIfContainsSeparator: true } },
        ],
        "typescript/explicit-member-accessibility": [
            "error",
            { accessibility: "no-public" },
        ],
        "typescript/explicit-function-return-type": [
            "error",
            { allowExpressions: true },
        ],
        "typescript/no-confusing-void-expression": [
            "error",
            { ignoreArrowShorthand: true },
        ],
        "typescript/no-unnecessary-condition": "error",
        "typescript/switch-exhaustiveness-check": [
            "error",
            { considerDefaultExhaustiveForUnions: true },
        ],
        "vitest/prefer-lowercase-title": ["error", { ignore: ["describe"] }],
        "vitest/consistent-test-filename": [
            "error",
            { pattern: String.raw`\.spec\.ts$` },
        ],
        "vitest/consistent-test-it": ["error", { fn: "it" }],

        // Opt in to individual restriction rules.
        "no-alert": "error",
        "no-console": "error",
        "no-div-regex": "error",
        "no-empty": "error",
        "no-empty-function": "error",
        "no-implicit-globals": "error",
        "no-proto": "error",
        "no-regex-spaces": "error",
        "no-restricted-globals": "error",
        "no-restricted-properties": "error",
        "no-sequences": "error",
        "no-var": "error",
        "no-void": "error",
        "unicode-bom": "error",
        "import/extensions": "error",
        "import/no-amd": "error",
        "import/no-commonjs": "error",
        "import/no-cycle": "error",
        "import/no-dynamic-require": "error",
        "import/no-webpack-loader-syntax": "error",
        "import/unambiguous": "error",
        "jsdoc/check-access": "error",
        "node/handle-callback-err": "error",
        "node/no-new-require": "error",
        "node/no-path-concat": "error",
        "node/no-process-env": "error",
        "oxc/bad-bitwise-operator": "error",
        "oxc/no-barrel-file": "error",
        "promise/catch-or-return": "error",
        "promise/spec-only": "error",
        "typescript/explicit-module-boundary-types": "error",
        "typescript/no-dynamic-delete": "error",
        "typescript/no-empty-object-type": "error",
        "typescript/no-explicit-any": "error",
        "typescript/no-import-type-side-effects": "error",
        "typescript/no-invalid-void-type": "error",
        "typescript/no-namespace": "error",
        "typescript/no-require-imports": "error",
        "typescript/no-restricted-types": "error",
        "typescript/no-var-requires": "error",
        "typescript/prefer-literal-enum-member": "error",
        "typescript/use-unknown-in-catch-callback-variable": "error",
        "unicorn/no-abusive-eslint-disable": "error",
        "unicorn/no-anonymous-default-export": "error",
        "unicorn/no-array-for-each": "error",
        "unicorn/no-document-cookie": "error",
        "unicorn/no-length-as-slice-end": "error",
        "unicorn/no-magic-array-flat-depth": "error",
        "unicorn/no-process-exit": "error",
        "unicorn/prefer-modern-math-apis": "error",
        "unicorn/prefer-module": "error",
        "unicorn/prefer-node-protocol": "error",
        "unicorn/prefer-number-properties": "error",

        // The entity tables pack code units, flags, and offsets into integers.
        ...off("no-magic-numbers", "id-length"),
        // Text is encoded in UTF-16 code units.
        ...off("unicorn/prefer-code-point"),
        // Code-unit regexes must match lone surrogates, including in the fixtures.
        ...off("require-unicode-regexp"),
        // `null` and `undefined` are part of the trie and lookup representations.
        ...off("unicorn/no-null", "unicorn/no-useless-undefined"),
        // Modern syntax and the runtime's features are fine.
        ...off(
            "no-continue",
            "no-ternary",
            "no-nested-ternary",
            "unicorn/no-nested-ternary",
            "no-await-in-loop",
            "promise/avoid-new",
            "promise/prefer-await-to-then",
            "node/no-sync",
            "import/no-nodejs-modules",
        ),
        // Async functions without `await` return their values and errors as promises.
        ...off("require-await", "typescript/require-await"),
        // Sizes, and orders that do not follow the code's structure.
        ...off(
            "max-params",
            "max-statements",
            "max-lines",
            "max-lines-per-function",
            "max-classes-per-file",
            "unicorn/max-nested-calls",
            "sort-keys",
            "no-inline-comments",
            "init-declarations",
        ),
        // Keep branch-heavy decoder and generator logic inline.
        ...off("max-depth", "curly", "no-multi-assign"),
        // Keep the existing import and export order and module structure.
        ...off(
            "sort-imports",
            "import/consistent-type-specifier-style",
            "import/no-named-export",
            "import/prefer-default-export",
            "import/group-exports",
            "import/exports-last",
        ),
        // The formatter writes hex digits in lowercase.
        ...off("unicorn/number-literal-case"),
        // Keep existing substring calls in the scanners.
        ...off("unicorn/prefer-string-slice"),
        // TypeScript has the types (and infers them for readonly values and assertions).
        ...off(
            "jsdoc/require-param-type",
            "jsdoc/require-returns-type",
            "jsdoc/require-returns",
            "jsdoc/require-yields-type",
            "jsdoc/require-throws-type",
            "typescript/prefer-readonly-parameter-types",
            "typescript/no-unsafe-type-assertion",
        ),
        // Method signatures, mapped types, `{}` and type aliases are chosen for how they check and infer.
        ...off(
            "typescript/method-signature-style",
            "typescript/consistent-indexed-object-style",
            "typescript/consistent-type-definitions",
            "typescript/ban-types",
            "no-redeclare",
        ),
        // Preserve existing constructor parameter properties and enum numbering.
        ...off(
            "typescript/parameter-properties",
            "typescript/prefer-enum-initializers",
        ),
        // Functions converting values declare the types they convert.
        ...off("unicorn/prefer-native-coercion-functions"),
        // Tests: tables of cases, assertions in helpers, and `toBe(true)` (stricter than `toBeTruthy()`).
        ...off(
            "vitest/prefer-expect-assertions",
            "vitest/no-conditional-in-test",
            "vitest/no-importing-vitest-globals",
            "vitest/require-hook",
            "vitest/max-expects",
            "vitest/prefer-describe-function-title",
            "vitest/prefer-to-be-truthy",
            "vitest/prefer-to-be-falsy",
        ),
    },
    overrides: [
        {
            // The published library runs in browsers and has no runtime dependencies.
            files: ["src/**/*.ts"],
            excludeFiles: ["**/*.spec.ts"],
            rules: {
                "import/no-nodejs-modules": "error",
                "no-restricted-imports": [
                    "error",
                    {
                        patterns: [
                            {
                                regex: "^[^.]",
                                message:
                                    "Use a relative import in the dependency-free library.",
                            },
                        ],
                    },
                ],
            },
        },
        {
            // The formatter preserves the generated literals as written.
            files: ["src/generated/**"],
            rules: off("import/no-anonymous-default-export"),
        },
        {
            // The legacy fallback has its own match length.
            files: ["src/decode.ts"],
            rules: {
                "no-shadow": ["error", { allow: ["length"] }],
            },
        },
        {
            // Declaration emit requires the explicit RegExp type.
            files: ["src/escape.ts"],
            rules: off("typescript/no-inferrable-types"),
        },
        {
            files: ["scripts/*.ts"],
            rules: off("no-console"),
        },
        {
            // The generator treats an empty alias as absent.
            files: ["scripts/write-encode-map.ts"],
            rules: {
                "typescript/strict-boolean-expressions": [
                    "error",
                    { allowNullableString: true },
                ],
            },
        },
        {
            // Test tables use namespace imports, inferred mocks and concise assertion callbacks.
            files: ["**/*.spec.ts"],
            rules: off(
                "typescript/explicit-function-return-type",
                "typescript/explicit-module-boundary-types",
                "typescript/strict-void-return",
                "import/no-namespace",
                "vitest/require-mock-type-parameters",
                "vitest/padding-around-test-blocks",
                "vitest/no-hooks",
                "vitest/require-top-level-describe",
                "vitest/prefer-called-once",
                "vitest/prefer-called-times",
                "vitest/no-conditional-expect",
            ),
        },
        {
            // Vendored tokenizer cases are registered dynamically, with different CI and local missing-fixture handling.
            files: ["src/html5lib.spec.ts"],
            rules: {
                ...off(
                    "vitest/prefer-each",
                    "vitest/no-conditional-tests",
                    "vitest/valid-title",
                    "vitest/expect-expect",
                    "vitest/prefer-todo",
                    "vitest/no-disabled-tests",
                    "node/no-process-env",
                    "no-console",
                    "prefer-named-capture-group",
                ),
                "typescript/strict-boolean-expressions": [
                    "error",
                    { allowNullableBoolean: true, allowNullableString: true },
                ],
            },
        },
    ],
});
