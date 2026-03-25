import React from "react";
import type { TemplateProps } from "@govtechsg/decentralized-renderer-react-components";
import { Certificate } from "../components/Certificate";
import type { CertificateData } from "../types";
import type { EcertDocument } from "./types";

function formatCompletionDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

/**
 * OpenAttestation embedded-renderer template: same visual as the standalone app,
 * fed by the signed document (TradeTrust / OpenCerts iframe).
 */
export function EcertTemplate({
  document,
  handleObfuscation: _handleObfuscation,
}: TemplateProps<EcertDocument>): React.ReactElement {
  const doc = document as EcertDocument;
  const issuerName = doc.issuers?.[0]?.name ?? doc.issuer?.name ?? "";
  const cert = doc.certificate;
  const data: CertificateData = {
    recipientName: doc.recipient?.name ?? "",
    courseName: doc.name ?? "",
    completionDate: formatCompletionDate(doc.issuedOn),
    hostName: cert?.hostName ?? issuerName,
    signerName: cert?.signerName ?? issuerName,
    signerTitle: cert?.signerTitle ?? "",
    verifyUrl: cert?.verifyUrl,
  };
  return (
    <div className="flex justify-center bg-[#e5e5e5] py-6 px-2">
      <Certificate data={data} />
    </div>
  );
}
