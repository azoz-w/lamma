import { arDigits } from "@/lib/bride-logic";

export const launch = {
  notFound: {
    title: "الصفحة غير موجودة",
    body: "ربما الرابط غير صحيح أو انتهت صلاحيته. تأكدي من الرابط الذي وصلك أو ارجعي للصفحة الرئيسية.",
    home: "الصفحة الرئيسية",
  },
  error: {
    title: "حدث خطأ غير متوقع",
    body: "لم نتمكن من إكمال طلبك. صورك وبياناتك بأمان. جرّبي مرة أخرى بعد لحظات.",
    retry: "حاولي مرة أخرى",
    home: "الصفحة الرئيسية",
  },
  loading: "جارٍ التحميل…",
  empty: {
    album: {
      title: "لا توجد صور بعد",
      body: "عندما تشارك العروس الصور مع مجموعتك ستظهر هنا. نترك لها الوقت لتختار أجمل اللحظات.",
    },
    review: {
      title: "كل شيء تمت مراجعته",
      body: "لا توجد صور بانتظار موافقتك الآن. عندما ترفع الضيفات صوراً جديدة ستظهر هنا.",
    },
    share: {
      title: "لا توجد صور موافَق عليها للمشاركة",
      body: "وافقي على بعض الصور أولاً ثم ارجعي هنا لاختيار المجموعات التي تشاهدها.",
    },
  },
  support: {
    link: "تواصلي معنا",
    whatsappText: "مرحباً، أحتاج مساعدة في لمّة",
  },
  invitePreview: {
    title: "دعوة لحضور حفل زفاف",
    description: "افتحي الدعوة لتأكيد الحضور ومشاركة صور الحفل بخصوصية تامة.",
    imageAlt: "لمّة",
  },
  admin: {
    title: "لوحة الإدارة",
    totals: "الإجمالي",
    weddings: "الأعراس",
    users: "المستخدمات",
    guests: "الضيفات",
    photos: "الصور",
    signups7: "تسجيلات آخر ٧ أيام",
    newUsers: "مستخدمات جديدات",
    newWeddings: "أعراس جديدة",
    storage: "التخزين",
    none: "لا توجد أعراس بعد",
    bride: "العروس",
    weddingDate: "تاريخ الزفاف",
    created: "أُنشئ",
    guestsJoined: "الضيفات المنضمّات",
    photosByStatus: "الصور حسب الحالة",
    lastActivity: "آخر نشاط",
    limit: "الحد الأعلى (جيجابايت)",
    raise: "تحديث الحد",
    saved: "تم تحديث الحد",
    invalid: "قيمة غير صحيحة",
    status: { PENDING: "بانتظار", APPROVED: "موافق عليها", REJECTED: "مرفوضة", UPLOADING: "قيد الرفع" } as Record<string, string>,
    gb: (n: number) => `${arDigits(Math.round(n * 10) / 10)} جيجابايت`,
    storageOf: (used: string, limit: string) => `${used} من ${limit}`,
    feedback: "الملاحظات",
    feedbackNone: "لا توجد ملاحظات بعد",
    visitor: "زائرة",
  },
};
