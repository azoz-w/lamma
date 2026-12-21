import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  const tx = {
    photo: { findMany: vi.fn(), deleteMany: vi.fn() },
    wedding: { update: vi.fn() },
    membership: { deleteMany: vi.fn() },
  };
  return {
    tx,
    db: {
      membership: { findFirst: vi.fn(), updateMany: vi.fn() },
      group: { findFirst: vi.fn() },
      $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
    },
    deleteObjects: vi.fn(),
    storageDelete: vi.fn(async () => {}),
  };
});
vi.mock("@/lib/db", () => ({ db: h.db }));
vi.mock("@/lib/photo-storage", () => ({ deletePhotoObjects: h.deleteObjects }));
vi.mock("@/lib/storage", () => ({ delete: h.storageDelete }));

import { getGuestMembership, isManageableGuest } from "./authz";
import { moveGuest, removeGuest } from "./guests";

const photo = (id: string, bytes: number) => ({ id, bytes, storageKey: `k/${id}`, displayKey: null, thumbKey: null });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("isManageableGuest", () => {
  it("accepts a guest of the same wedding only", () => {
    expect(isManageableGuest({ weddingId: "w1", role: "GUEST" }, "w1")).toBe(true);
    expect(isManageableGuest({ weddingId: "w2", role: "GUEST" }, "w1")).toBe(false);
    expect(isManageableGuest({ weddingId: "w1", role: "BRIDE" }, "w1")).toBe(false);
    expect(isManageableGuest(null, "w1")).toBe(false);
  });
});

describe("guest membership lookup", () => {
  it("scopes by wedding and the GUEST role, so other weddings' ids and the bride never match", async () => {
    h.db.membership.findFirst.mockResolvedValue(null);
    await getGuestMembership("w1", "m1");
    expect(h.db.membership.findFirst).toHaveBeenCalledWith({ where: { id: "m1", weddingId: "w1", role: "GUEST" } });
  });
});

describe("removeGuest", () => {
  it("rejects an id from another wedding or the bride's own membership without touching anything", async () => {
    h.db.membership.findFirst.mockResolvedValue(null);
    expect(await removeGuest("w1", "someone-elses")).toBe(false);
    expect(h.db.$transaction).not.toHaveBeenCalled();
    expect(h.tx.membership.deleteMany).not.toHaveBeenCalled();
  });

  it("deletes pending/uploading photos, decrements storage by their bytes, drops the membership and files", async () => {
    h.db.membership.findFirst.mockResolvedValue({ id: "m1", userId: "u1", weddingId: "w1", role: "GUEST" });
    h.tx.photo.findMany.mockResolvedValue([photo("a", 100), photo("b", 250), photo("c", 50)]);
    // "c" was approved by the bride in the meantime: not deleted, so not counted.
    h.tx.photo.deleteMany.mockImplementation(async ({ where }: { where: { id: string } }) => ({ count: where.id === "c" ? 0 : 1 }));

    expect(await removeGuest("w1", "m1")).toBe(true);

    expect(h.tx.photo.findMany.mock.calls[0][0].where).toMatchObject({
      weddingId: "w1",
      uploaderId: "u1",
      status: { in: ["PENDING", "UPLOADING"] },
    });
    expect(h.tx.wedding.update).toHaveBeenCalledWith({ where: { id: "w1" }, data: { storageUsedBytes: { decrement: 350 } } });
    expect(h.tx.membership.deleteMany).toHaveBeenCalledWith({ where: { id: "m1", weddingId: "w1", role: "GUEST" } });
    expect(h.deleteObjects).toHaveBeenCalledTimes(2);
  });

  it("does not touch the quota when she has nothing pending", async () => {
    h.db.membership.findFirst.mockResolvedValue({ id: "m1", userId: "u1", weddingId: "w1", role: "GUEST" });
    h.tx.photo.findMany.mockResolvedValue([]);
    expect(await removeGuest("w1", "m1")).toBe(true);
    expect(h.tx.wedding.update).not.toHaveBeenCalled();
    expect(h.tx.membership.deleteMany).toHaveBeenCalled();
  });
});

describe("moveGuest", () => {
  it("moves within the wedding", async () => {
    h.db.membership.findFirst.mockResolvedValue({ id: "m1", weddingId: "w1", role: "GUEST" });
    h.db.group.findFirst.mockResolvedValue({ id: "g2" });
    expect(await moveGuest("w1", "m1", "g2")).toBe(true);
    expect(h.db.group.findFirst).toHaveBeenCalledWith({ where: { id: "g2", weddingId: "w1" }, select: { id: true } });
    expect(h.db.membership.updateMany).toHaveBeenCalledWith({
      where: { id: "m1", weddingId: "w1", role: "GUEST" },
      data: { groupId: "g2" },
    });
  });
  it("rejects a group of another wedding or a foreign membership", async () => {
    h.db.membership.findFirst.mockResolvedValue({ id: "m1", weddingId: "w1", role: "GUEST" });
    h.db.group.findFirst.mockResolvedValue(null);
    expect(await moveGuest("w1", "m1", "other-wedding-group")).toBe(false);
    h.db.membership.findFirst.mockResolvedValue(null);
    h.db.group.findFirst.mockResolvedValue({ id: "g2" });
    expect(await moveGuest("w1", "bride-membership", "g2")).toBe(false);
    expect(h.db.membership.updateMany).not.toHaveBeenCalled();
  });
});