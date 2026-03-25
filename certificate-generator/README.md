# Certificate generator (the website people see)

This is a **small website** that:

1. **Acts as the OpenAttestation “renderer”** — when someone verifies a certificate, TradeTrust loads this site in an iframe and shows your design.
2. **Can show a QR code** on the certificate when the issued document includes a `verifyUrl` (the batch puts that in when `R2_PUBLIC_BASE_URL` is set in `ecerts/.env`).

---

## Step 1 — Install

In **this folder**:

```bash
npm install
```

---

## Step 2 — Run locally (optional)

```bash
npm run dev
```

- Open the URL Vite prints (often `http://localhost:3000`).
- Add **`?demo=1`** to the URL to preview the certificate layout (fake sample data).

---

## Step 3 — Build for production

```bash
npm run build
```

Upload the **`dist/`** folder to any static host (Cloudflare Pages, Vercel, Netlify, S3 + CloudFront, etc.).

---

## Step 4 — Connect to the batch job

1. Copy your deployed site’s address, e.g. `https://certs.myschool.edu` (no trailing slash).
2. Put that value in **`ecerts/.env`** as **`RENDERER_URL`**.

Then run the batch from the `ecerts` folder. Issued files will point verifiers to **this** site.

---

## Notes

- **GEMINI_API_KEY** in `.env.local` is leftover from a template; you don’t need it for certificates unless you add AI features yourself.
