import type { TemplateRegistry } from "@govtechsg/decentralized-renderer-react-components";
import type { EcertDocument } from "./types";
import { EcertTemplate } from "./EcertTemplate";

/** Must match `$template.name` in issued documents (`ECERT_CERTIFICATE` in `ecerts`). */
export const templateRegistry: TemplateRegistry<EcertDocument> = {
  ECERT_CERTIFICATE: [
    {
      id: "default",
      label: "Certificate",
      template: EcertTemplate,
    },
  ],
};
