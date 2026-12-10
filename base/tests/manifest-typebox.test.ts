import { describe, expect, test } from "bun:test";
import { Type } from "typebox";
import { Value } from "typebox/value";
import { manifest } from "../src/manifest";

describe("manifest schemas are typebox 1.x", () => {
  test("package settings are a typebox 1.x object", () => {
    expect(Type.IsObject(manifest.settings)).toBe(true);
    expect(Value.Default(manifest.settings, {})).toEqual({});
  });

  test("every tool input is a typebox 1.x object or union", () => {
    for (const [name, tool] of Object.entries(manifest.tools ?? {})) {
      expect({ tool: name, ok: Type.IsObject(tool.input) || Type.IsUnion(tool.input) }).toEqual({ tool: name, ok: true });
    }
  });

  test("every implementation's settings are a typebox 1.x object", () => {
    for (const implementation of manifest.implements ?? []) {
      expect({ implementation: implementation.title, ok: Type.IsObject(implementation.settings) }).toEqual({ implementation: implementation.title, ok: true });
    }
  });
});
