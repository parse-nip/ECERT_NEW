export interface CertificateData {
  recipientName: string;
  courseName: string;
  completionDate: string;
  hostName: string;
  signerName: string;
  signerTitle: string;
  /**
   * TradeTrust Actions URL (same string as `certificate_verify_url` from the batch CSV).
   * Encoded in the QR; scanning opens verification for the hosted .opencert.json.
   */
  verifyUrl?: string;
}

export interface OwlProps {
  className?: string;
}
