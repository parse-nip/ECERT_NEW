import React from "react";
import { Certificate } from "./components/Certificate";
import { buildTradetrustActionUrl } from "./lib/tradetrust-action-url";
import { CertificateData } from "./types";

const SAMPLE_DOCUMENT_URI =
  "https://your-bucket-public.example/ecerts/demo.opencert.json";

const sampleData: CertificateData = {
  recipientName: "Meow Meow Meow",
  courseName: "Web Application Development I",
  completionDate: "January 07, 2026",
  hostName: "Company Name",
  signerName: "Kai Kin",
  signerTitle: "President, Company Name",
  verifyUrl: buildTradetrustActionUrl(SAMPLE_DOCUMENT_URI),
};

/** Local preview of the layout (not the iframe / TradeTrust path). */
export const StandaloneDemo: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-200 p-8 flex flex-col items-center justify-center gap-8">
      <div className="scale-[0.4] sm:scale-[0.5] md:scale-[0.6] lg:scale-[0.8] xl:scale-100 origin-center transition-transform duration-300 ease-in-out shadow-2xl rounded-sm">
        <Certificate data={sampleData} />
      </div>
      <div className="text-gray-500 text-sm font-sans mt-4">
        <p>Local demo • Add ?demo=1 • Embedded renderer loads in TradeTrust iframe</p>
      </div>
    </div>
  );
};
