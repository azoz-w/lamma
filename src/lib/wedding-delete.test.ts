import { beforeEach, describe, expect, it, vi } from "vitest";

const deleted: string[] = [];
const h = vi.hoisted(() => ({
  findMany: vi.fn(),
  del: vi.fn(),
  fail: { key: "" },
}));
vi.mock("@/lib/db", () => ({ db: { photo: { findMany: h.findMany }, wedding: { delete: h.del } } }));
vi.mock("@/lib/storage", () => ({
  delete: async (k: string) => {
    if (k === h.fail.key) throw new Error("boom");
    deleted.push(k);
  },
}));

import { deleteWedding } from "./wedding-delete";

beforeEach(() => {
  deleted.length = 0;
  h.fail.key = "";
  h.del.mockReset();
  h.findMany.mockResolvedValue([
    { id: "p1", storageKey: "originals/w1/p1", displayKey: "display/w1/p1", thumbKey: "thumbs/w1/p1" },
    { id: "p2", storageKey: "incoming/w1/p2", displayKey: null, thumbKey: null },
  ]);
});

describe("deleteWedding", () => {
  it("deletes every stored object, then the wedding row", async () => {
    const r = await deleteWedding("w1");
    expect(deleted.sort()).toEqual(
      ["originals/w1/p1", "display/w1/p1", "thumbs/w1/p1", "incoming/w1/p1", "incoming/w1/p2"].sort(),
    );
    expect(r.objects).toBe(5);
    expect(h.del).toHaveBeenCalledWith({ where: { id: "w1" } });
  });
  it("keeps the DB rows when storage deletion fails so it can be retried", async () => {
    h.fail.key = "thumbs/w1/p1";
    await expect(deleteWedding("w1")).rejects.toThrow("boom");
    expect(h.del).not.toHaveBeenCalled();
  });
});
