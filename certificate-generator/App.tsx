import React from "react";
import {
  FramedDocumentRenderer,
  utils,
} from "@govtechsg/decentralized-renderer-react-components";
import { templateRegistry } from "./renderer/registry";
import { RendererLanding } from "./RendererLanding";
import { StandaloneDemo } from "./StandaloneDemo";

/**
 * - Default (top window): short explanation + link to ?demo=1
 * - ?demo=1: visual preview
 * - Inside TradeTrust iframe: FramedDocumentRenderer + ECERT_CERTIFICATE template
 */
const App: React.FC = () => {
  const search = typeof window !== "undefined" ? window.location.search : "";
  const params = new URLSearchParams(search);
  if (params.get("demo") === "1") {
    return <StandaloneDemo />;
  }
  if (typeof window !== "undefined" && !utils.inIframe()) {
    return <RendererLanding />;
  }
  return <FramedDocumentRenderer templateRegistry={templateRegistry} />;
};

export default App;
