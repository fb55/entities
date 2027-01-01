import { defineConfig } from "oxlint";

/**
 * Rules turned off (each group says why they do not fit this code).
 *
 * @param rules - The names of the rules.
 * @returns The rules, each turned off.
 */
function off(...rules: string[]): Record<string, "off"> {
    return Object.fromEntries(rules.map((rule) => [rule, "off"]));
}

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
        "func-style": ["error", "declaration", { allowTypeAnnotation: true }],
        // In a module, a function declared in a block is scoped to that block.
        "no-inner-declarations": [
            "error",
            "functions",
            { blockScopedFunctions: "allow" },
        ],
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
        // `null` is part of the trie and lookup representations.
        ...off("unicorn/no-null"),
        // Modern syntax and the runtime's features are fine.
        ...off(
            "no-continue",
            "no-nested-ternary",
            "node/no-sync",
            "import/no-nodejs-modules",
            // Contradicts unicorn/prefer-ternary.
            "no-ternary",
            // Contradicts oxfmt, which removes the parentheses this rule asks for.
            "unicorn/no-nested-ternary",
        ),
        // The type-aware rule below also accepts functions that return a promise.
        ...off("require-await"),
        "typescript/require-await": "error",
        // Sizes, and orders that do not follow the code's structure.
        ...off(
            "max-statements",
            "max-lines",
            "max-lines-per-function",
            "sort-keys",
            "no-inline-comments",
            "init-declarations",
        ),
        // Keep branch-heavy decoder and generator logic inline.
        ...off("curly", "no-multi-assign"),
        "import/consistent-type-specifier-style": [
            "error",
            "prefer-top-level-if-only-type-imports",
        ],
        // Contradicts oxfmt, which sorts the imports.
        ...off("sort-imports"),
        // The public API is named exports, declared where they are defined.
        ...off(
            "import/no-named-export",
            "import/prefer-default-export",
            "import/group-exports",
            "import/exports-last",
        ),
        // Contradicts oxfmt, which writes hex digits in lowercase.
        ...off("unicorn/number-literal-case"),
        // Keep existing substring calls in the scanners.
        ...off("unicorn/prefer-string-slice"),
        // TypeScript supplies the types and infers them for readonly parameters.
        ...off(
            "jsdoc/require-param-type",
            "jsdoc/require-returns-type",
            "jsdoc/require-yields-type",
            "jsdoc/require-throws-type",
            "typescript/prefer-readonly-parameter-types",
        ),
        // Method signatures are chosen for how they check and infer.
        ...off("typescript/method-signature-style"),
        // The enums number their members in order.
        ...off("typescript/prefer-enum-initializers"),
        // Tests: tables of cases, and assertions in helpers.
        ...off(
            "vitest/prefer-expect-assertions",
            "vitest/no-conditional-in-test",
            "vitest/require-hook",
            "vitest/max-expects",
            // Contradicts vitest/prefer-importing-vitest-globals.
            "vitest/no-importing-vitest-globals",
            // Contradicts vitest/valid-title.
            "vitest/prefer-describe-function-title",
            // Contradict vitest/prefer-strict-boolean-matchers.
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
            // The scripts document their purpose and data formats.
            files: ["scripts/*.ts"],
            rules: off("jsdoc/require-returns"),
        },
        {
            // Generators and fixtures treat an empty string as absent.
            files: ["scripts/write-encode-map.ts", "src/html5lib.spec.ts"],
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
                "typescript/strict-void-return",
                "import/no-namespace",
                "vitest/require-mock-type-parameters",
                // Contradicts vitest/prefer-called-times.
                "vitest/prefer-called-once",
                "vitest/no-conditional-expect",
            ),
        },
    ],
});
