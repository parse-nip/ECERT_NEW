# E-Certs (batch)

This folder issues digital certificates and uploads them. **Follow the steps in order.**

---

## Step 1 — Install Bun

https://bun.sh  

Then check:

```bash
bun --version
```

---

## Step 2 — Install packages

Open a terminal **in this `ecerts` folder** and run:

```bash
bun install
```

---

## Step 3 — Config file

1. Copy `.env.example` to `.env` (same folder).
2. Open `.env` and fill in **every empty value**.  
3. Never commit `.env`.

**What matters:**

| Variable | Plain English |
|----------|----------------|
| `RENDERER_URL` | The **public website** where you deployed `certificate-generator` (no `/` at the end). Example: `https://certs.yoursite.com` |
| `R2_PUBLIC_BASE_URL` | **Recommended.** The public URL of your R2 bucket so links don’t expire. If you skip this, links are short-lived. |
| Everything else in `.env.example` | Required for signing and upload — fill them in. |

**DNS:** Your domain needs a TXT record so verifiers trust your issuer. When you **run the batch script**, it prints the **exact** host and TXT **value** to paste into your DNS (from `DNS_TXT_LOCATION` and `DOCUMENT_STORE_ADDRESS`).

---

## Step 4 — Deploy the certificate website first

The batch job **must** know `RENDERER_URL`. That URL is the built **`certificate-generator`** app (see `../certificate-generator/README.md`).

Deploy it anywhere you like (Cloudflare Pages, Vercel, Netlify, etc.). Put that **https** origin into `RENDERER_URL`.

---

## Step 5 — Your CSV file

- First row = column names.
- You **must** have a column named **`email`** (or **`e-mail`**).
- Optional: **`name`** (or `full_name`, `recipient`, `display_name`) for the person’s name.

Example:

```csv
email,name
alex@school.edu,Alex Martinez
```

There is a sample at `scripts/example-recipients.csv`.

---

## Step 6 — Run

From **this `ecerts` folder**:

```bash
bun run batch-certs -- path\to\your-file.csv
```

Optional: second argument = output CSV path.  
If you skip it, the script creates `your-file-with-certificate-links.csv` next to the input.

---

## What you get

The script adds these columns to your CSV:

| Column | Meaning |
|--------|---------|
| `certificate_download_url` | Link to the `.opencert.json` file |
| `certificate_verify_url` | Link to verify in TradeTrust |
| `certificate_tx_hash` | Blockchain transaction |
| `batch_status` | `ok`, `failed`, or `skipped` |
| `batch_error` | Error text if something failed |

---

## QR code (in the certificate design)

The **`certificate-generator`** template can show a **QR code** when the signed document includes a verify URL. That happens automatically if **`R2_PUBLIC_BASE_URL`** is set in `.env` (so the batch can embed the link before signing). If you don’t set it, the visual may not include a QR in the embedded renderer.

---

## Project files (short)

| Path | What it is |
|------|------------|
| `scripts/batch-certs-from-csv.ts` | The script you run |
| `src/lib/open-attestation.ts` | Create / wrap / issue documents |
| `src/lib/r2-put.ts` | Upload to R2 and build URLs |

---

## License

MIT
