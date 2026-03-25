/**
 * Same URL shape as `ecerts/scripts/batch-certs-from-csv.ts` → `buildTradetrustActionUrl`.
 * Use `certificate_verify_url` from the batch CSV as `verifyUrl`, or build from a public document URI.
 */
export function buildTradetrustActionUrl(documentUri: string): string {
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
