/** Subset of the raw OpenAttestation document fields used by the template. */
export type EcertDocument = {
  id: string;
  name: string;
  issuedOn: string;
  recipient: { name: string };
  $template: { name: string; type: string; url: string };
  issuers?: Array<{ name: string }>;
  issuer?: { name: string };
  certificate?: {
    signerName?: string;
    signerTitle?: string;
    hostName?: string;
    verifyUrl?: string;
  };
};
