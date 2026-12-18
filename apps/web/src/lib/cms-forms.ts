/**
 * The site's forms, posted from the visitor's browser straight to cms-core (its «پیام‌ها» and blog comments).
 *
 * Browser-side on purpose: the CMS rate-limits submissions per IP, and posting from this server would put
 * every visitor behind one address. The CMS allows this site's origin (site.url in its config) and validates
 * everything again; the checks here only give the visitor a Persian message before the round trip.
 */

const CMS_URL = (process.env.NEXT_PUBLIC_CMS_API_URL || "https://api.rahyad.com").replace(/\/+$/, "");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?\d{10,15}$/;

/** Persian (۰-۹) and Arabic-Indic (٠-٩) digits → ASCII */
const toLatinDigits = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (d) => {
    const c = d.charCodeAt(0);
    return String(c >= 0x06f0 ? c - 0x06f0 : c - 0x0660);
  });

/** An address to reply to: { email } or { phone }, or null when it is neither */
export function reachable(raw: string): { email: string } | { phone: string } | null {
  const value = raw.trim();
  if (EMAIL_RE.test(value)) return { email: value };
  const phone = toLatinDigits(value).replace(/[\s()\-.]/g, "");
  return PHONE_RE.test(phone) ? { phone } : null;
}

const field = (formData: FormData, name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);

type Result = { ok: true } | { ok: false; error: string };

async function post(path: string, body: unknown): Promise<Result> {
  try {
    const res = await fetch(`${CMS_URL}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return { ok: true };
    const data = (await res.json().catch(() => null)) as { message?: string } | null;
    return { ok: false, error: data?.message || "ارسال نشد؛ کمی بعد دوباره امتحان کنید." };
  } catch {
    return { ok: false, error: "ارسال نشد؛ اتصال را بررسی کنید و دوباره امتحان کنید." };
  }
}

/** The footer field: an address and nothing else (the CMS wants a name and a message, so they are filled in) */
export async function submitContact(contact: string) {
  const to = reachable(contact.slice(0, 200));
  if (!to) return { ok: false as const };
  const res = await post("/api/contact", {
    name: "فرم کوتاه پایین صفحه",
    ...to,
    subject: "درخواست تماس",
    message: `درخواست تماس از فرم پایین صفحه، به ${contact.trim()}`,
  });
  if (!res.ok) throw new Error(res.error);
  return res;
}

export type ContactFormResult = Result;

/** The /contact page's brief; its extra answers go into the message, labelled */
export async function submitContactForm(formData: FormData): Promise<ContactFormResult> {
  // Bots fill every field they find; a human never sees this one.
  if (field(formData, "website", 100)) return { ok: true };

  const name = field(formData, "name", 80);
  const contact = field(formData, "contact", 200);
  const message = field(formData, "message", 4000);
  const to = reachable(contact);

  if (name.length < 2) return { ok: false, error: "نام‌تان را بنویسید" };
  if (!to) return { ok: false, error: "ایمیل یا شماره‌ی موبایل معتبر نیست" };
  if (message.length < 10) return { ok: false, error: "کمی بیشتر درباره‌ی پروژه بنویسید" };

  const services = formData.getAll("services").map((v) => String(v).trim().slice(0, 60)).filter(Boolean).slice(0, 20);
  const extra: [string, string][] = [
    ["شماره‌ی تماس", field(formData, "phone", 40)],
    ["خدمت‌ها", services.join("، ")],
    ["بودجه", field(formData, "budget", 60)],
    ["زمان تحویل", field(formData, "timeline", 60)],
    ["آشنایی از", field(formData, "referrer", 120)],
  ];
  const details = extra.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);

  return post("/api/contact", {
    name,
    ...to,
    subject: field(formData, "subject", 120),
    message: details.length ? `${message}\n\n${details.join("\n")}` : message,
  });
}

export type CommentResult = Result;

/** A reader's comment; held until it is approved in the CMS */
export async function submitComment(slug: string, formData: FormData): Promise<CommentResult> {
  const author = field(formData, "author", 60);
  const email = field(formData, "email", 200);
  const body = field(formData, "body", 2000);
  if (author.length < 2) return { ok: false, error: "نام را بنویسید" };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "ایمیل معتبر نیست" };
  if (body.length < 3) return { ok: false, error: "متن نظر را بنویسید" };
  return post(`/api/blog/posts/slug/${encodeURIComponent(slug)}/comments`, {
    name: author,
    email,
    body,
    website: field(formData, "website", 200),
  });
}
