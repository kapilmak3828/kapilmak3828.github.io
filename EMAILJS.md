# KIRA mail service (EmailJS)

When a visitor asks KIRA to contact Kapil, KIRA collects their name, email and question,
then sends two emails through EmailJS, straight from the site (no server):
1. **To Kapil** (kapilm3828@gmail.com): the visitor's details. Press Reply to answer them.
2. **To the visitor**: "Thanks for reaching out to Kapil" (English or Hindi).

Free plan: 200 emails a month (each message uses 2, so about 100 messages).

## 1. Account and email service
1. Sign up at emailjs.com.
2. **Email Services → Add New Service → Gmail**, connect kapilm3828@gmail.com. Copy the **Service ID**.

## 2. Template: message to Kapil
EmailJS's ready-made **Contact Us** template also works as-is: KIRA fills `{{name}}`, `{{email}}`, `{{title}}`, `{{time}}` and `{{message}}` too.
**Email Templates → Create New Template**, then fill in:
- **Subject:** `New message from {{from_name}} via KIRA`
- **To Email:** `kapilm3828@gmail.com`
- **From Name:** `KIRA`
- **Reply To:** `{{reply_to}}`
- **Content:**
  ```
  {{from_name}} ({{from_email}}) wrote via your portfolio:

  {{message}}

  Language: {{lang}} · {{sent_at}}
  Reply to this email to answer them directly.
  ```
Save, and copy its **Template ID**.

## 3. Template: thank-you to the visitor
Optional: without it, KIRA still sends the message to Kapil, just no thank-you to the visitor.
Create a second template:
- **Subject:** `{{subject}}`
- **To Email:** `{{to_email}}`
- **From Name:** `KIRA · Kapil Makhija`
- **Reply To:** `kapilm3828@gmail.com`
- **Content:**
  ```
  {{greeting}}

  {{body}}

  {{signature}}
  ```
Save, and copy its **Template ID**.

Keep double braces `{{ }}` everywhere: EmailJS then escapes the visitor's text, so nobody can inject HTML.

## 4. Security settings (Account → Security)
- Keep **"Allow EmailJS API for non-browser applications"** switched **off**, so scripts can't use your account.
- If your dashboard offers an allowed-domains (origin) list, add `kapilmak3828.github.io` and `localhost`.
- Optional: in each template's settings, set a rate limit to block floods.

## 5. Connect the site
**Account → General → Public Key**: copy it. These four values are public IDs, not secrets.
GitHub repo → Settings → Secrets and variables → Actions → **Variables**, add:

| Variable | Value |
|---|---|
| `VITE_EMAILJS_PUBLIC_KEY` | Public Key |
| `VITE_EMAILJS_SERVICE_ID` | Service ID |
| `VITE_EMAILJS_TEMPLATE_KAPIL` | Template ID from step 2 |
| `VITE_EMAILJS_TEMPLATE_THANKS` | Template ID from step 3 |

For local testing, put the same four lines (`NAME=value`) in `.env.local` and restart `npm run dev`.
