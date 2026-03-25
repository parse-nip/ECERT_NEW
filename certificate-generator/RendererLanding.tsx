import React from "react";

/** Shown when you open the deployed site directly (not inside TradeTrust’s iframe). */
export const RendererLanding: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-8">
      <div className="max-w-md rounded-lg bg-white shadow p-6 text-gray-800 font-sans text-sm leading-relaxed">
        <h1 className="text-lg font-bold text-black mb-2">ECERT embedded renderer</h1>
        <p className="mb-3">
          This app is the <strong>OpenAttestation embedded renderer</strong>: verifiers load it in an
          iframe and send your signed document here. Set{" "}
          <code className="bg-gray-100 px-1 rounded">RENDERER_URL</code> in{" "}
          <code className="bg-gray-100 px-1 rounded">ecerts/.env</code> to this site’s public URL (no
          trailing slash).
        </p>
        <p className="mb-3">
          Preview the template locally:{" "}
          <a className="text-blue-700 underline" href="?demo=1">
            ?demo=1
          </a>
        </p>
      </div>
    </div>
  );
};
