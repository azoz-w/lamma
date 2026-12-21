import { db } from "@/lib/db";
import { arDigits, arRelativeTime } from "@/lib/bride-logic";
import { formatDate } from "@/lib/format";
import { launch } from "@/lib/strings/launch";
import { PageShell, Heading } from "@/components/ui";
import { setStorageLimit } from "./actions";
import { requireAdmin } from "./guard";

const GB = 1024 ** 3;
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
const day = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Riyadh" });

export default async function AdminPage() {
  await requireAdmin();
  const t = launch.admin;
  const since = daysAgo(7);
  const [weddings, photoGroups, lastPhotos, guestGroups, userCount, newUsers, newWeddings, feedbackItems] = await Promise.all([
    db.wedding.findMany({ orderBy: { createdAt: "desc" }, include: { bride: { select: { phone: true } } } }),
    db.photo.groupBy({ by: ["weddingId", "status"], _count: { _all: true } }),
    db.photo.groupBy({ by: ["weddingId"], _max: { createdAt: true } }),
    db.membership.groupBy({ by: ["weddingId"], where: { role: "GUEST" }, _count: { _all: true } }),
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: since } } }),
    db.wedding.count({ where: { createdAt: { gte: since } } }),
    db.feedback.findMany({ orderBy: { createdAt: "desc" }, take: 100, include: { user: { select: { name: true } } } }),
  ]);
  const photosBy = new Map<string, Record<string, number>>();
  let totalPhotos = 0;
  for (const g of photoGroups) {
    const m = photosBy.get(g.weddingId) ?? {};
    m[g.status] = g._count._all;
    photosBy.set(g.weddingId, m);
    totalPhotos += g._count._all;
  }
  const last = new Map(lastPhotos.map((l) => [l.weddingId, l._max.createdAt]));
  const guests = new Map(guestGroups.map((g) => [g.weddingId, g._count._all]));
  const totalGuests = [...guests.values()].reduce((a, b) => a + b, 0);
  const totalUsed = weddings.reduce((a, w) => a + Number(w.storageUsedBytes), 0);
  const stat = (k: string, v: string | number) => (
    <div key={k} className="rounded-xl border border-line bg-white p-3">
      <p className="text-xs text-muted">{k}</p>
      <p className="text-xl font-bold text-plum">{typeof v === "number" ? arDigits(v) : v}</p>
    </div>
  );

  return (
    <PageShell className="gap-4 px-5">
      <Heading className="text-[30px]">{t.title}</Heading>
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-bold">{t.totals}</h2>
        <div className="grid grid-cols-2 gap-2">
          {stat(t.weddings, weddings.length)}
          {stat(t.users, userCount)}
          {stat(t.guests, totalGuests)}
          {stat(t.photos, totalPhotos)}
          {stat(t.storage, t.gb(totalUsed / GB))}
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-bold">{t.signups7}</h2>
        <div className="grid grid-cols-2 gap-2">
          {stat(t.newUsers, newUsers)}
          {stat(t.newWeddings, newWeddings)}
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-bold">{t.weddings}</h2>
        {weddings.length === 0 && <p className="text-sm text-muted">{t.none}</p>}
        {weddings.map((w) => {
          const p = photosBy.get(w.id) ?? {};
          const act = last.get(w.id) ?? w.createdAt;
          return (
            <article key={w.id} className="flex flex-col gap-1.5 rounded-xl border border-line bg-white p-3 text-[13px]">
              <p className="text-base font-bold">{w.brideName}</p>
              <p className="text-muted" dir="ltr" style={{ textAlign: "right" }}>{w.bride.phone}</p>
              <p>{t.weddingDate}: {formatDate(w.date)}</p>
              <p>{t.created}: {day.format(w.createdAt)}</p>
              <p>{t.guestsJoined}: {arDigits(guests.get(w.id) ?? 0)}</p>
              <p>
                {t.photosByStatus}:{" "}
                {Object.keys(t.status).map((s) => `${t.status[s]} ${arDigits(p[s] ?? 0)}`).join(" · ")}
              </p>
              <p>{t.storage}: {t.storageOf(t.gb(Number(w.storageUsedBytes) / GB), t.gb(Number(w.storageLimitBytes) / GB))}</p>
              <p>{t.lastActivity}: {day.format(act)}</p>
              <form action={setStorageLimit} className="mt-1 flex items-center gap-2">
                <input type="hidden" name="id" value={w.id} />
                <label className="text-muted" htmlFor={`gb-${w.id}`}>{t.limit}</label>
                <input
                  id={`gb-${w.id}`}
                  name="gb"
                  type="number"
                  min={1}
                  max={500}
                  step="any"
                  defaultValue={Math.round((Number(w.storageLimitBytes) / GB) * 10) / 10}
                  dir="ltr"
                  className="min-h-10 w-20 rounded-lg border border-input-line px-2"
                />
                <button type="submit" className="min-h-10 rounded-lg bg-plum px-3 font-semibold text-white">{t.raise}</button>
              </form>
            </article>
          );
        })}
      </section>
      <section className="flex flex-col gap-3" data-testid="admin-feedback">
        <h2 className="text-base font-bold">{t.feedback}</h2>
        {feedbackItems.length === 0 && <p className="text-sm text-muted">{t.feedbackNone}</p>}
        {feedbackItems.map((f) => (
          <article key={f.id} className="flex flex-col gap-1.5 rounded-xl border border-line bg-white p-3 text-[13px]">
            <p className="text-sm leading-[1.7] whitespace-pre-wrap">{f.text}</p>
            <p className="text-muted">
              {f.user?.name ?? t.visitor} · <span dir="ltr">{f.path}</span> · {arRelativeTime(f.createdAt)}
            </p>
          </article>
        ))}
      </section>
    </PageShell>
  );
}
