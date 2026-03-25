#!/usr/bin/env bun
/**
 * Reads a CSV with an `email` column, issues one OpenCert per row on Stability,
 * uploads the wrapped document to Cloudflare R2 (S3-compatible API),
 * and writes a new CSV with download and verify links.
 *
 * Usage:
 *   bun run scripts/batch-certs-from-csv.ts <input.csv> [output.csv]
 *
 * Environment (see .env.example and README):
 *   ISSUER_PRIVATE_KEY, STABILITY_API_KEY, DOCUMENT_STORE_ADDRESS,
 *   DNS_TXT_LOCATION, R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
 *   RENDERER_URL
 */

import { S3Client } from "@aws-sdk/client-s3";
import {
  createOpenCertDocument,
  wrapOpenCertDocument,
  getMerkleRoot,
  issueDocumentOnChain,
  resetNonceCache,
  type OpenCertData,
} from "../src/lib/open-attestation";
import { putObjectAndGetDownloadUrl } from "../src/lib/r2-put";

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result.map((s) => s.trim());
}

function parseCsv(content: string): { headers: string[]; rows: Record<string, string>[] } {
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('CSV needs a header row and at least one data row.');
  }
  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const headerLc = headers.map((h) => h.toLowerCase());
  const emailIdx = headerLc.findIndex((h) => h === "email" || h === "e-mail");
  if (emailIdx === -1) {
    throw new Error('Add a column named "email" (or "e-mail") in the first row.');
  }
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, j) => {
      row[h] = (values[j] ?? "").trim();
    });
    rows.push(row);
  }
  return { headers, rows };
}

function escapeCsvField(s: string): string {
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function rowEmail(row: Record<string, string>): string {
  for (const [k, v] of Object.entries(row)) {
    const lk = k.toLowerCase();
    if (lk === "email" || lk === "e-mail") return v.trim();
  }
  return "";
}

function rowDisplayName(row: Record<string, string>, email: string): string {
  for (const [k, v] of Object.entries(row)) {
    const lk = k.toLowerCase();
    if (lk === "name" || lk === "full_name" || lk === "recipient" || lk === "display_name") {
      if (v.trim()) return v.trim();
    }
  }
  const local = email.split("@")[0] ?? email;
  return local || email;
}

function rowOptionalField(row: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    const want = key.toLowerCase();
    for (const [rk, rv] of Object.entries(row)) {
      if (rk.toLowerCase() === want && rv.trim()) return rv.trim();
    }
  }
  return "";
}

function formatCompletionDate(row: Record<string, string>, issuedIso: string): string {
  const v = rowOptionalField(row, "completion_date", "completed_on", "date");
  if (v) return v;
  try {
    return new Date(issuedIso).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return issuedIso.slice(0, 10);
  }
}

function buildTradetrustActionUrl(documentUri: string): string {
  const actionPayload = {
    type: "DOCUMENT",
    payload: {
      uri: documentUri,
      permittedActions: ["VIEW", "STORE"],
      redirect: "https://ref.tradetrust.io",
      chainId: "101010",
    },
  };
  return `https://actions.tradetrust.io/?q=${encodeURIComponent(JSON.stringify(actionPayload))}`;
}

/** Same path encoding as R2 public URL helper. */
function buildPublicUrlForKey(publicBase: string, key: string): string {
  const origin = publicBase.replace(/\/$/, "");
  const path = key.split("/").map((seg) => encodeURIComponent(seg)).join("/");
  return `${origin}/${path}`;
}

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v?.trim()) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return v.trim();
}

function safeStorageSegment(email: string): string {
  return email.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 80);
}

function createR2Client(): S3Client {
  const accountId = requireEnv("R2_ACCOUNT_ID");
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
    },
  });
}

async function main() {
  const [, , inputPath, outputArg] = process.argv;
  if (!inputPath) {
    console.error("Usage: bun run scripts/batch-certs-from-csv.ts <input.csv> [output.csv]");
    process.exit(1);
  }

  const privateKey = requireEnv("ISSUER_PRIVATE_KEY");
  const apiKey = requireEnv("STABILITY_API_KEY");
  const documentStore = requireEnv("DOCUMENT_STORE_ADDRESS");
  const dnsLocation = requireEnv("DNS_TXT_LOCATION");
  const issuerName = process.env.ISSUER_NAME?.trim() || "SMU Ellipsis";
  const documentName =
    process.env.CERT_DOCUMENT_NAME?.trim() || "Certificate of Completion";
  const rendererUrl = requireEnv("RENDERER_URL");
  const publicBase = process.env.R2_PUBLIC_BASE_URL?.trim();

  const bucket = process.env.R2_BUCKET?.trim() || "auto";
  const s3 = createR2Client();

  const courseDefault =
    process.env.CERT_VISUAL_COURSE_NAME?.trim() || documentName;
  const hostName = process.env.CERT_HOST_NAME?.trim() || issuerName;
  const signerName = process.env.CERT_SIGNER_NAME?.trim() || issuerName;
  const signerTitle =
    process.env.CERT_SIGNER_TITLE?.trim() || "Authorized Signatory";

  const dnsTxtValue = `openatts net=ethereum netId=101010 addr=${documentStore}`;
  console.log(`
--- DNS TXT record (put this in your DNS for ${dnsLocation}) ---
  Record type:  TXT
  Host / name:  ${dnsLocation}
  Value:        ${dnsTxtValue}
(Verifiers use this to match your issuer to the document store on Stability.)
-------------------------------------------------------------------
`);

  const raw = await Bun.file(inputPath).text();
  const { headers, rows } = parseCsv(raw);

  const extraHeaders = [
    "certificate_download_url",
    "certificate_verify_url",
    "certificate_tx_hash",
    "batch_status",
    "batch_error",
  ];

  const outHeaders = [...headers, ...extraHeaders];
  const outLines: string[] = [outHeaders.map(escapeCsvField).join(",")];

  resetNonceCache();
  const delayMs = Number(process.env.BATCH_TX_DELAY_MS || "500");

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const email = rowEmail(row);
    let downloadUrl = "";
    let verifyUrl = "";
    let txHash = "";
    let status = "ok";
    let errMsg = "";

    if (!email) {
      status = "skipped";
      errMsg = "empty email";
    } else {
      try {
        const recipientName = rowDisplayName(row, email);
        const issuedOn = new Date().toISOString();
        const courseName =
          rowOptionalField(row, "course_name", "course", "class") ||
          courseDefault;
        const docUuid = crypto.randomUUID();
        const id = `urn:uuid:${docUuid}`;
        const objectPath = `ecerts/${docUuid}-${safeStorageSegment(email)}.opencert.json`;

        const certificate: NonNullable<OpenCertData["certificate"]> = {
          signerName,
          signerTitle,
          hostName,
        };
        if (publicBase) {
          certificate.verifyUrl = buildTradetrustActionUrl(
            buildPublicUrlForKey(publicBase, objectPath)
          );
        }

        const data: OpenCertData = {
          id,
          name: courseName,
          issuedOn,
          recipient: { name: recipientName },
          issuer: {
            name: issuerName,
            documentStore,
            identityProof: { type: "DNS-TXT", location: dnsLocation },
          },
          certificate,
        };

        const rawDoc = createOpenCertDocument(data, rendererUrl);
        const wrapResult = wrapOpenCertDocument(rawDoc);
        if (!wrapResult.success) {
          throw new Error(wrapResult.error || "wrap failed");
        }

        const merkleRoot = getMerkleRoot(wrapResult.document);
        if (!merkleRoot) {
          throw new Error("no merkle root");
        }

        const issueResult = await issueDocumentOnChain(
          documentStore,
          merkleRoot,
          privateKey,
          apiKey
        );
        if (!issueResult.success) {
          throw new Error(issueResult.error || "chain issue failed");
        }
        txHash = issueResult.txHash || "";

        const docPayload = {
          ...(wrapResult.document as object),
          ...(txHash ? { txHash } : {}),
        };
        const body = JSON.stringify(docPayload);

        downloadUrl = await putObjectAndGetDownloadUrl(
          s3,
          bucket,
          objectPath,
          body,
          "application/json"
        );
        verifyUrl = buildTradetrustActionUrl(downloadUrl);

        console.log(`[${i + 1}/${rows.length}] ${email} -> R2 JSON uploaded`);
      } catch (e) {
        status = "failed";
        errMsg = e instanceof Error ? e.message : String(e);
        console.error(
          `[${i + 1}/${rows.length}] ${email || "(no email)"} -> ${errMsg}`
        );
      }
    }

    const extended = { ...row };
    extended["certificate_download_url"] = downloadUrl;
    extended["certificate_verify_url"] = verifyUrl;
    extended["certificate_tx_hash"] = txHash;
    extended["batch_status"] = status;
    extended["batch_error"] = errMsg;
    outLines.push(outHeaders.map((h) => escapeCsvField(extended[h] ?? "")).join(","));

    if (i < rows.length - 1 && delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  const outputPath =
    outputArg || inputPath.replace(/\.csv$/i, "") + "-with-certificate-links.csv";
  await Bun.write(outputPath, outLines.join("\n") + "\n");
  console.log(`\nDone. Wrote: ${outputPath}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
