# Sending login codes with WhatsApp (Meta Cloud API)

Lamma can send its login code as a WhatsApp message through Meta's own API. It is much cheaper
than Twilio Verify (about $0.05 per login plus the channel fee; SMS to Saudi numbers is $0.10+).
Meta charges a per-message rate for "authentication" messages (roughly 1-6 US cents in Saudi
Arabia) and nothing extra. Always check the current price on Meta's WhatsApp pricing page.

Lamma creates and checks the codes itself; Meta only delivers the message. SMS stays available as a
fallback link only if you also keep Twilio configured.

## 1. Create the accounts

1. Go to business.facebook.com and create a **Meta Business portfolio** (name, your email, your
   business details).
2. Go to developers.facebook.com, log in, **My Apps -> Create App**. Choose use case **Other**,
   app type **Business**, and attach it to your portfolio.
3. In the app dashboard, **Add product -> WhatsApp -> Set up**. Meta creates a WhatsApp Business
   Account (WABA) for you.

## 2. Phone number

In **WhatsApp -> API Setup** you can use the free **test number** to try things out. It can only
message up to **5 recipient numbers** that you add and verify in that same screen ("To" field ->
Manage phone number list). Good enough to test the whole flow.

For real users, add your own number (**Add phone number**). It must **not** be registered in the
regular WhatsApp or WhatsApp Business app (delete that account first, or use a new SIM / landline).
It receives a verification call or SMS. Copy its **Phone number ID** (not the number itself): this is
`WHATSAPP_PHONE_NUMBER_ID`.

## 3. Permanent access token

The token on the API Setup page expires after 24 hours; do not use it in production.

1. Business Settings (business.facebook.com/settings) -> **Users -> System users -> Add**. Name it
   `lamma`, role **Admin**.
2. **Add assets** -> Apps -> your app (full control) and WhatsApp accounts -> your WABA (full control).
3. **Generate new token**: pick your app, expiry **Never**, permission **whatsapp_business_messaging**
   (add `whatsapp_business_management` if you want to manage templates through the API).
4. Copy the token. This is `WHATSAPP_TOKEN`. Treat it like a password.

## 4. Create the message template

Login codes must use a pre-approved **authentication template**.

1. WhatsApp Manager -> **Message templates -> Create template**.
2. Category **Authentication**. Name **`lamma_login`**. Language **Arabic (ar)**.
3. Choose the **Copy code** button. Leave "add security recommendation" on if you like. Set
   expiry text to 10 minutes (matches Lamma's code lifetime).
4. Submit. Approval usually takes minutes. If you use another name, set `WHATSAPP_TEMPLATE`.

Lamma sends the code both as the body parameter and as the copy-code button parameter, which is
Meta's required format for this template type.

## 5. Business verification and display name

- Test number: works immediately, with limits.
- Your own number: Meta needs the **display name** approved (it should match your brand, "Lamma") and,
  to send to people beyond the small initial limits, **business verification** (Business Settings ->
  Security Center -> Start verification; you upload a commercial registration or similar document).
  Allow a few days.

## 6. Pricing and country

Meta prices messages by the **recipient's country** and the business's location. The cheaper domestic
Saudi rate generally requires a Saudi-registered business; otherwise the international rate applies.
You need a payment method on the WABA (WhatsApp Manager -> Payment settings). Check the current rate
card before launch.

## 7. Configure Lamma

Set these in Vercel (Project -> Settings -> Environment Variables) and redeploy:

| Variable | Value |
| --- | --- |
| `OTP_PROVIDER` | `meta` |
| `WHATSAPP_TOKEN` | the system user token (step 3) |
| `WHATSAPP_PHONE_NUMBER_ID` | the Phone number ID (step 2) |
| `WHATSAPP_TEMPLATE` | optional, default `lamma_login` |
| `WHATSAPP_API_VERSION` | optional, default `v23.0` |

Keep the existing `TWILIO_*` variables if you want the "send by SMS" fallback; remove them and the
SMS link disappears. Then sign in with a test recipient and confirm the
message arrives with a copy-code button.

Common errors shown to users: number not on WhatsApp (they can tap the SMS link if available), a
recipient not in the test number's allowed list (error 131030), template not approved (check
WhatsApp Manager; server logs show Meta's error code).
