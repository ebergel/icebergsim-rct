import { afterEach, expect, it, vi } from "vitest";
import { api, ApiValidationError } from "./api";

afterEach(() => vi.unstubAllGlobals());

it("removes internal references from the engine's error messages", async () => {
  const message = "all subgroup trials must share the same n_simulations (SPEC §12.1).";
  vi.stubGlobal("fetch", () =>
    Promise.resolve(
      new Response(
        JSON.stringify({
          errors: [{ type: "ValidationError", code: "c", message, path: "p", details: {} }],
        }),
        { status: 422 },
      ),
    ),
  );
  const error = await api.subgroups({}).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiValidationError);
  expect((error as ApiValidationError).errors[0].message).toBe(
    "all subgroup trials must share the same n_simulations.",
  );
});
