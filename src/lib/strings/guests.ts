import { arDigits } from "@/lib/bride-logic";

const count = (n: number, zero: string, one: string, two: string, few: string, many: string) =>
  n === 0 ? zero : n === 1 ? one : n === 2 ? two : `${arDigits(n)} ${n <= 10 ? few : many}`;

export const guests = {
  title: "الضيفات",
  intro: "كل ضيفة انضمّت عبر روابط الدعوة. تقدرين تنقلينها لمجموعة ثانية أو تزيلينها.",
  back: "الرئيسية",
  open: "قائمة الضيفات",
  openHint: "نقل الضيفات بين المجموعات أو إزالتهن",
  filterLabel: "تصفية حسب المجموعة",
  all: "الكل",
  empty: "ما انضمّت أي ضيفة بعد.",
  noName: "ضيفة",
  groupLabel: "المجموعة",
  rsvp: { PENDING: "لم تردّ بعد", YES: "ستحضر", NO: "لن تحضر" } as Record<string, string>,
  uploads: (n: number) => count(n, "بدون صور", "صورة واحدة", "صورتان", "صور", "صورة"),
  move: "حفظ المجموعة",
  moved: "تم نقل الضيفة.",
  remove: "إزالة",
  removeConfirm: (name: string) =>
    `سيتم إزالة ${name} من الدعوة وحذف صورها التي لم تُعتمد بعد. صورها المعتمدة تبقى في ألبومك، ولا تقدر ترجع إلا عبر رابط دعوة. متأكدة؟`,
  removeYes: "نعم، أزيليها",
  cancel: "إلغاء",
  errGeneric: "تعذّر تنفيذ الطلب، حاولي مرة ثانية.",
  seeGuests: "عرض قائمة الضيفات",
};

export const me = {
  title: "حسابي",
  weddings: "أعراسي",
  invitations: "دعواتي",
  weddingOf: (name: string) => `زفاف ${name}`,
  group: (name: string) => `المجموعة: ${name}`,
  newWedding: "+ عرس جديد",
  none: "ما عندك أعراس ولا دعوات بعد. أنشئي عرسك الأول، أو افتحي رابط دعوة وصلك.",
};

export const feedback = {
  link: "ملاحظاتك تهمّنا",
  title: "ملاحظاتك تهمّنا",
  intro: "اكتبي لنا ما أعجبك أو ما صعب عليك، ونقرأ كل ملاحظة بعناية.",
  label: "ملاحظتك",
  placeholder: "اكتبي هنا…",
  send: "إرسال",
  errEmpty: "اكتبي ملاحظتك أولاً.",
  errLong: `الملاحظة طويلة، الحد الأقصى ${arDigits(2000)} حرف.`,
  errLimited: "أرسلتِ عدة ملاحظات خلال وقت قصير، جرّبي لاحقاً.",
  thanksTitle: "شكراً لك 🤍",
  thanksBody: "وصلتنا ملاحظتك وسنقرؤها.",
  back: "رجوع",
  charsLeft: (n: number) => `${arDigits(n)} حرف متبقٍّ`,
};