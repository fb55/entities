import { describe, expect, it } from "vitest";

import entityMap from "../maps/entities.json" with { type: "json" };
import { DecodingMode, HtmlEntityDecoder } from "./decode.js";

describe("HtmlEntityDecoder callback", () => {
    it.each([1, Number.POSITIVE_INFINITY])(
        "should be called once per code point of every named entity (chunk size %d)",
        (chunkSize) => {
            const calls: [cp: number, consumed: number][] = [];
            const decoder = new HtmlEntityDecoder((cp, consumed) =>
                calls.push([cp, consumed]),
            );

            for (const [name, value] of Object.entries(entityMap)) {
                // The spaces let the decoder look names up in the input itself.
                const input = `${name};${" ".repeat(32)}`;
                calls.length = 0;
                decoder.startEntity(DecodingMode.Strict);
                let result = -1;
                for (
                    let index = 0;
                    index < input.length && result < 0;
                    index += chunkSize
                ) {
                    result = decoder.write(
                        input.slice(index, index + chunkSize),
                        0,
                    );
                }

                expect(result).toBe(name.length + 2);
                expect([name, ...calls]).toStrictEqual([
                    name,
                    ...Array.from(value, (char) => [
                        char.codePointAt(0),
                        name.length + 2,
                    ]),
                ]);
            }
        },
    );
});
