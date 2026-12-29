import { describe, expect, it, vi } from "vitest";

import entityMap from "../maps/entities.json" with { type: "json" };
import xmlMap from "../maps/xml.json" with { type: "json" };
import {
    DecodingMode,
    decodeHTML,
    decodeXML,
    HtmlEntityDecoder,
    XmlEntityDecoder,
} from "./decode.js";

/**
 * Decode `&name;` through a streaming decoder in `chunkSize`-char writes.
 * @param Decoder - The decoder class to use.
 * @param input - Full entity text, starting at the `&`.
 * @param chunkSize - Characters per write call.
 */
function streamEntity(
    Decoder: typeof HtmlEntityDecoder | typeof XmlEntityDecoder,
    input: string,
    chunkSize: number,
): { output: string; consumed: number } {
    let output = "";
    const decoder = new Decoder((cp) => {
        output += String.fromCodePoint(cp);
    });
    decoder.startEntity(DecodingMode.Legacy);
    let consumed = -1;
    for (let pos = 1; pos < input.length && consumed < 0; pos += chunkSize) {
        consumed = decoder.write(input.slice(pos, pos + chunkSize), 0);
    }
    if (consumed < 0) consumed = decoder.end();
    return { output, consumed };
}

describe("Streaming entity decoders", () => {
    it.each([DecodingMode.Strict, DecodingMode.Attribute])(
        "should reject overlong HTML names before a terminator in mode %i",
        (mode) => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);
            decoder.startEntity(mode);

            expect(decoder.write("CounterClockwiseContourIntegral", 0)).toBe(
                -1,
            );
            expect(decoder.write("x", 0)).toBe(0);
            expect(callback).not.toHaveBeenCalled();

            decoder.startEntity(mode);

            expect(
                decoder.write(
                    `CounterClockwiseContourIntegral${"x".repeat(4096)}`,
                    0,
                ),
            ).toBe(0);
            expect(callback).not.toHaveBeenCalled();
        },
    );

    it("should preserve legacy matches when a buffered HTML name becomes too long", () => {
        const callback = vi.fn();
        const missingSemicolonAfterCharacterReference = vi.fn();
        const decoder = new HtmlEntityDecoder(callback, {
            missingSemicolonAfterCharacterReference,
            absenceOfDigitsInNumericCharacterReference: vi.fn(),
            validateNumericCharacterReference: vi.fn(),
        });
        decoder.startEntity(DecodingMode.Legacy);

        expect(decoder.write("amp", 0)).toBe(-1);
        expect(decoder.write("x".repeat(4096), 0)).toBe(4);
        expect(callback).toHaveBeenCalledExactlyOnceWith(38, 4);
        expect(missingSemicolonAfterCharacterReference).toHaveBeenCalledOnce();

        decoder.startEntity(DecodingMode.Attribute);

        expect(decoder.write("amp", 0)).toBe(-1);
        expect(decoder.write("x".repeat(4096), 0)).toBe(0);
        expect(callback).toHaveBeenCalledOnce();
    });

    it.each([1, 4096])(
        "should reject an impossible XML continuation of length %i",
        (length) => {
            const callback = vi.fn();
            const decoder = new XmlEntityDecoder(callback);
            decoder.startEntity(DecodingMode.Strict);

            expect(decoder.write("quot", 0)).toBe(-1);
            expect(decoder.write("x".repeat(length), 0)).toBe(0);
            expect(callback).not.toHaveBeenCalled();

            decoder.startEntity(DecodingMode.Strict);

            expect(decoder.write("quot", 0)).toBe(-1);
            expect(decoder.write(";", 0)).toBe(6);
            expect(callback).toHaveBeenCalledExactlyOnceWith(34, 6);
        },
    );

    it("should decode long entities split across chunks (char-by-char)", () => {
        const callback = vi.fn();
        const decoder = new HtmlEntityDecoder(callback);

        const entity = "&CounterClockwiseContourIntegral;";
        const codepoint = 8755; // ∳

        decoder.startEntity(DecodingMode.Strict);

        // Feed char by char starting after '&'
        for (let index = 1; index < entity.length; index++) {
            const char = entity[index];
            const result = decoder.write(char, 0);

            if (index < entity.length - 1) {
                expect(result).toBe(-1);
            } else {
                expect(result).toBe(entity.length);
            }
        }

        expect(callback).toHaveBeenCalledWith(codepoint, entity.length);
    });

    it("should decode distinct chunks", () => {
        const callback = vi.fn();
        const decoder = new HtmlEntityDecoder(callback);

        const part1 = "&CounterClockwise";
        const part2 = "ContourIntegral;";

        decoder.startEntity(DecodingMode.Strict);

        expect(decoder.write(part1.substring(1), 0)).toBe(-1);
        expect(decoder.write(part2, 0)).toBe(33);

        expect(callback).toHaveBeenCalledWith(8755, 33);
    });

    it("should not over-consume a legacy compact-run entity (e.g. `&Egrave`)", () => {
        const callback = vi.fn();
        const decoder = new HtmlEntityDecoder(callback);

        /*
         * `&Egrave` is a legacy (semicolon-optional) entity. When it is
         * terminated by the next character, only its 7 characters (`&Egrave`)
         * should be consumed -- the following `&` must remain available to
         * start the next entity.
         */
        decoder.startEntity(DecodingMode.Legacy);

        expect(decoder.write("&Egrave&CHcy", 1)).toBe(7);
        expect(callback).toHaveBeenCalledWith(0xc8, 7); // È
    });

    it("should decode xml entities (single chunk)", () => {
        const callback = vi.fn();
        const decoder = new XmlEntityDecoder(callback);

        const data = "&amp;&gt;&amp&lt;&copy;&#x61;&#x62&#99;&#100&#101";

        for (let index = 0; index < data.length; index++) {
            if (data.charAt(index) !== "&") {
                continue;
            }

            decoder.startEntity(DecodingMode.Strict);
            const offset = decoder.write(data, index + 1);

            if (offset === -1) {
                break;
            }

            if (offset > 0) {
                index += offset - 1; // -1 because of the for loop increment
            }
        }

        decoder.end();

        expect(callback).toHaveBeenNthCalledWith(1, 38, 5); // &amp;
        expect(callback).toHaveBeenNthCalledWith(2, 62, 4); // &gt;
        // NOT &amp
        expect(callback).toHaveBeenNthCalledWith(3, 60, 4); // &lt;
        // NOT &copy;
        expect(callback).toHaveBeenNthCalledWith(4, 97, 6); // &#x61;
        // NOT &#x62
        expect(callback).toHaveBeenNthCalledWith(5, 99, 5); // &#99;
        /*
         * NOT &#100
         * NOT &#101
         */

        expect(callback).toHaveBeenCalledTimes(5);
    });

    it("should decode xml entities (char-by-char)", () => {
        const callback = vi.fn();
        const decoder = new XmlEntityDecoder(callback);

        const data = "&amp;&gt;&amp&lt;&copy;&#x61;&#x62&#99;&#100&#101";

        let isInEntity = false;
        for (let index = 0; index < data.length; index++) {
            const char = data[index];

            if (!isInEntity) {
                if (char === "&") {
                    decoder.startEntity(DecodingMode.Strict);
                    isInEntity = true;
                }
                continue;
            }

            const offset = decoder.write(char, 0);

            if (offset === -1) {
                if (char === "&") {
                    isInEntity = false;
                    index -= 1; // Reprocess '&' as a new entity start.
                }
                continue;
            }

            isInEntity = false;

            if (offset === 0) {
                index -= 1; // Reprocess current char outside the failed entity.
            }
        }

        decoder.end();

        expect(callback).toHaveBeenNthCalledWith(1, 38, 5); // &amp;
        expect(callback).toHaveBeenNthCalledWith(2, 62, 4); // &gt;
        // NOT &amp
        expect(callback).toHaveBeenNthCalledWith(3, 60, 4); // &lt;
        // NOT &copy;
        expect(callback).toHaveBeenNthCalledWith(4, 97, 6); // &#x61;
        // NOT &#x62
        expect(callback).toHaveBeenNthCalledWith(5, 99, 5); // &#99;
        /*
         * NOT &#100
         * NOT &#101
         */

        expect(callback).toHaveBeenCalledTimes(5);
    });

    /*
     * A legacy entity must report exactly its own length as consumed
     * (`&Aacute` → 7, not 8). One extra consumed character here makes a
     * streaming parser swallow the character following the entity.
     */
    describe("consumed count for legacy entities", () => {
        const entity = "&Aacute"; // 7 chars.
        const codepoint = 0xc1; // Á

        it("should report 7 consumed when terminated by another char", () => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);

            decoder.startEntity(DecodingMode.Legacy);

            expect(decoder.write(`${entity} x`, 1)).toBe(entity.length);
            expect(callback).toHaveBeenCalledWith(codepoint, entity.length);
        });

        it("should report 7 consumed at the end of input", () => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);

            decoder.startEntity(DecodingMode.Legacy);

            expect(decoder.write(entity, 1)).toBe(-1);
            expect(decoder.end()).toBe(entity.length);
            expect(callback).toHaveBeenCalledWith(codepoint, entity.length);
        });

        it("should report 7 consumed when written char-by-char", () => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);

            decoder.startEntity(DecodingMode.Legacy);
            for (let index = 1; index < entity.length; index++) {
                expect(decoder.write(entity[index], 0)).toBe(-1);
            }

            expect(decoder.write(" ", 0)).toBe(entity.length);
            expect(callback).toHaveBeenCalledWith(codepoint, entity.length);
        });

        it("should still include the semicolon when present", () => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);

            decoder.startEntity(DecodingMode.Legacy);

            expect(decoder.write(`${entity};`, 1)).toBe(entity.length + 1);
            expect(callback).toHaveBeenCalledWith(codepoint, entity.length + 1);
        });

        it("should reject in attribute mode when followed by `=`", () => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);

            decoder.startEntity(DecodingMode.Attribute);

            expect(decoder.write(`${entity}=`, 1)).toBe(0);
            expect(callback).not.toHaveBeenCalled();
        });
    });

    describe("exhaustive full-map agreement with the sync decoders", () => {
        it.each([
            ["HTML", HtmlEntityDecoder, entityMap],
            ["XML", XmlEntityDecoder, xmlMap],
        ] as const)(
            "should reuse a %s decoder across every name split",
            (_name, Decoder, map) => {
                let output = "";
                const decoder = new Decoder((cp) => {
                    output += String.fromCodePoint(cp);
                });
                for (const [name, value] of Object.entries(map)) {
                    for (let split = 1; split <= name.length; split++) {
                        output = "";
                        decoder.startEntity(DecodingMode.Strict);

                        expect(
                            decoder.write(`pad${name.slice(0, split)}`, 3),
                        ).toBe(-1);
                        expect(decoder.write(`${name.slice(split)};`, 0)).toBe(
                            name.length + 2,
                        );
                        expect(output).toBe(value);
                    }
                    output = "";
                    decoder.startEntity(DecodingMode.Strict);

                    expect(decoder.write("#65;", 0)).toBe(5);
                    expect(output).toBe("A");
                }
            },
        );

        const chunkSizes = [
            ["whole", Number.MAX_SAFE_INTEGER],
            ["char-by-char", 1],
        ] as const;

        it.each(chunkSizes)(
            "should decode every HTML entity (%s)",
            (_name, chunkSize) => {
                for (const name of Object.keys(entityMap)) {
                    const input = `&${name};`;
                    const result = streamEntity(
                        HtmlEntityDecoder,
                        input,
                        chunkSize,
                    );

                    expect(result.output).toBe(decodeHTML(input));
                    expect(result.consumed).toBe(input.length);
                }
            },
        );

        it.each(chunkSizes)(
            "should decode every XML entity (%s)",
            (_name, chunkSize) => {
                for (const name of Object.keys(xmlMap)) {
                    const input = `&${name};`;
                    const result = streamEntity(
                        XmlEntityDecoder,
                        input,
                        chunkSize,
                    );

                    expect(result.output).toBe(decodeXML(input));
                    expect(result.consumed).toBe(input.length);
                }
            },
        );
    });

    it("should report a missing semicolon for in-chunk legacy matches", () => {
        // Long enough to take the in-chunk fast path (> 16 chars available).
        const callback = vi.fn();
        const errors = {
            missingSemicolonAfterCharacterReference: vi.fn(),
            absenceOfDigitsInNumericCharacterReference: vi.fn(),
            validateNumericCharacterReference: vi.fn(),
        };
        const decoder = new HtmlEntityDecoder(callback, errors);
        decoder.startEntity(DecodingMode.Legacy);

        expect(decoder.write("ampampampampampampamp", 0)).toBe(4);
        expect(callback).toHaveBeenCalledWith(38, 4);
        expect(
            errors.missingSemicolonAfterCharacterReference,
        ).toHaveBeenCalledTimes(1);
    });

    /*
     * Chunk-boundary invariants: a legacy entity whose characters arrive
     * across multiple chunks must still be resolved by a subsequent
     * `end()` (or rejection in the next chunk) with the right consumed
     * count — the decoder buffers the partial name between writes.
     */
    describe("legacy matches at chunk boundaries", () => {
        it("should emit a match buffered across chunks via end()", () => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);

            decoder.startEntity(DecodingMode.Legacy);

            expect(decoder.write("no", 0)).toBe(-1);
            expect(decoder.write("t", 0)).toBe(-1);
            expect(decoder.end()).toBe(4);
            expect(callback).toHaveBeenCalledWith(0xac, 4); // ¬
        });

        it("should emit a multi-chunk legacy match via end()", () => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);

            decoder.startEntity(DecodingMode.Legacy);

            expect(decoder.write("Aac", 0)).toBe(-1);
            expect(decoder.write("ute", 0)).toBe(-1);
            expect(decoder.end()).toBe(7);
            expect(callback).toHaveBeenCalledWith(0xc1, 7); // Á
        });

        it("should not record strict-only matches at a chunk end", () => {
            const callback = vi.fn();
            const decoder = new HtmlEntityDecoder(callback);

            decoder.startEntity(DecodingMode.Strict);

            expect(decoder.write("amp", 0)).toBe(-1);
            expect(decoder.end()).toBe(0);
            expect(callback).not.toHaveBeenCalled();
        });

        it("should apply attribute terminator rules across a chunk boundary", () => {
            const callback = vi.fn();
            const rejecting = new HtmlEntityDecoder(callback);
            rejecting.startEntity(DecodingMode.Attribute);

            expect(rejecting.write("Aacute", 0)).toBe(-1);
            expect(rejecting.write("=", 0)).toBe(0);
            expect(callback).not.toHaveBeenCalled();

            const accepting = new HtmlEntityDecoder(callback);
            accepting.startEntity(DecodingMode.Attribute);

            expect(accepting.write("Aacute", 0)).toBe(-1);
            expect(accepting.write(" ", 0)).toBe(7);
            expect(callback).toHaveBeenCalledWith(0xc1, 7);
        });
    });

    it.each([1, 5])(
        "should return the length of an XML entity whose callback starts the next one (%i-char writes)",
        (chunkSize) => {
            const decoder = new XmlEntityDecoder(() =>
                decoder.startEntity(DecodingMode.Strict),
            );
            decoder.startEntity(DecodingMode.Strict);

            let consumed = -1;
            for (let index = 0; index < 5; index += chunkSize) {
                consumed = decoder.write(
                    "quot;".slice(index, index + chunkSize),
                    0,
                );
            }

            expect(consumed).toBe(6);
        },
    );

    it.each([
        [
            "in-chunk short exact",
            DecodingMode.Strict,
            `amp;${" ".repeat(20)}`,
            5,
        ],
        [
            "in-chunk long class",
            DecodingMode.Strict,
            `CounterClockwiseContourIntegral;${" ".repeat(5)}`,
            33,
        ],
        ["in-chunk legacy", DecodingMode.Legacy, `amp${" ".repeat(20)}`, 4],
        ["buffered exact", DecodingMode.Strict, "amp;", 5],
        ["buffered legacy", DecodingMode.Legacy, "amp ", 4],
    ] as const)(
        "should return the length of an HTML entity whose callback starts the next one (%s)",
        (_name, mode, input, expected) => {
            const decoder = new HtmlEntityDecoder(() =>
                decoder.startEntity(DecodingMode.Strict),
            );
            decoder.startEntity(mode);

            expect(decoder.write(input, 0)).toBe(expected);
        },
    );

    it("should return the length of a legacy HTML entity ended at EOF whose callback starts the next one", () => {
        const decoder = new HtmlEntityDecoder(() =>
            decoder.startEntity(DecodingMode.Strict),
        );
        decoder.startEntity(DecodingMode.Legacy);

        expect(decoder.write("amp", 0)).toBe(-1);
        expect(decoder.end()).toBe(4);
    });

    it.each([
        ["buffered", "NotEqualTilde;"],
        ["in-chunk", `NotEqualTilde;${" ".repeat(20)}`],
    ] as const)(
        "should preserve consumed count across both callbacks of a two-code-point HTML entity (%s)",
        (_name, input) => {
            const calls: [number, number][] = [];
            const decoder = new HtmlEntityDecoder((cp, consumed) => {
                calls.push([cp, consumed]);
                decoder.startEntity(DecodingMode.Strict);
            });
            decoder.startEntity(DecodingMode.Strict);

            expect(decoder.write(input, 0)).toBe(15);
            expect(calls).toStrictEqual([
                [0x22_42, 15],
                [0x03_38, 15],
            ]);
        },
    );

    it.each([
        ["HTML", "#65;", HtmlEntityDecoder, DecodingMode.Strict, 5, 65],
        ["HTML", "#x41;", HtmlEntityDecoder, DecodingMode.Strict, 6, 65],
        ["XML", "#65;", XmlEntityDecoder, DecodingMode.Strict, 5, 65],
        ["XML", "#x41;", XmlEntityDecoder, DecodingMode.Strict, 6, 65],
    ] as const)(
        "should preserve consumed count and numeric value when a %s callback starts the next entity (%s)",
        (_label, input, Decoder, mode, expected, expectedCode) => {
            const validateNumericCharacterReference = vi.fn();
            const decoder = new Decoder(
                () => decoder.startEntity(DecodingMode.Strict),
                {
                    missingSemicolonAfterCharacterReference: vi.fn(),
                    absenceOfDigitsInNumericCharacterReference: vi.fn(),
                    validateNumericCharacterReference,
                },
            );
            decoder.startEntity(mode);

            expect(decoder.write(input, 0)).toBe(expected);
            expect(
                validateNumericCharacterReference,
            ).toHaveBeenCalledExactlyOnceWith(expectedCode);
        },
    );

    it("should preserve consumed count and numeric value for a legacy numeric entity ended at EOF", () => {
        const validateNumericCharacterReference = vi.fn();
        const decoder = new HtmlEntityDecoder(
            () => decoder.startEntity(DecodingMode.Strict),
            {
                missingSemicolonAfterCharacterReference: vi.fn(),
                absenceOfDigitsInNumericCharacterReference: vi.fn(),
                validateNumericCharacterReference,
            },
        );
        decoder.startEntity(DecodingMode.Legacy);

        expect(decoder.write("#65", 0)).toBe(-1);
        expect(decoder.end()).toBe(4);
        expect(
            validateNumericCharacterReference,
        ).toHaveBeenCalledExactlyOnceWith(65);
    });

    it("should not remap C1 numeric references when using the XML decoder", () => {
        const callback = vi.fn();
        const decoder = new XmlEntityDecoder(callback);

        decoder.startEntity(DecodingMode.Strict);

        expect(decoder.write("#x80;", 0)).toBe(6);
        expect(callback).toHaveBeenCalledWith(0x80, 6);
    });

    it("should remap C1 numeric references when using the HTML decoder", () => {
        const callback = vi.fn();
        const decoder = new HtmlEntityDecoder(callback);

        decoder.startEntity(DecodingMode.Strict);

        expect(decoder.write("#x80;", 0)).toBe(6);
        expect(callback).toHaveBeenCalledWith(0x20_ac, 6);
    });
});
