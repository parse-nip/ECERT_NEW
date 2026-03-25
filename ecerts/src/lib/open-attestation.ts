import { wrapDocument } from "@govtechsg/open-attestation";
import { ethers } from "ethers";
import { DocumentStore__factory } from "@govtechsg/document-store-ethers-v6";

export function createNewWallet(): { address: string; privateKey: string } {
  const wallet = ethers.Wallet.createRandom();
  return {
    address: wallet.address,
    privateKey: wallet.privateKey,
  };
}

export const STABILITY_RPC_READ = "https://free.stabilityprotocol.com";
export const STABILITY_CHAIN_ID = 101010;

export function getStabilityRpc(apiKey?: string): string {
  if (apiKey) {
    return `https://rpc.stabilityprotocol.com/zgt/${apiKey}`;
  }
  return STABILITY_RPC_READ;
}

export interface OpenCertData {
  id: string;
  name: string;
  issuedOn: string;
  recipient: {
    name: string;
  };
  issuer: {
    name: string;
    documentStore?: string;
    identityProof: {
      type: "DNS-TXT";
      location: string;
    };
  };
  /** Shown by the embedded decentralized renderer (certificate-generator template). */
  certificate?: {
    signerName: string;
    signerTitle: string;
    hostName?: string;
    /** TradeTrust Actions URL for QR; only when R2 public URL is known before wrap. */
    verifyUrl?: string;
  };
  transcript?: Array<{
    name: string;
    grade: string;
    courseCredit?: number;
  }>;
}

/**
 * Deploy `certificate-generator` (FramedDocumentRenderer) and set `RENDERER_URL` to its origin
 * (no trailing slash), e.g. `https://ecerts.example.com`.
 */
export const DEFAULT_RENDERER_URL = "";

export function createOpenCertDocument(data: OpenCertData, rendererUrl?: string) {
  const url = rendererUrl?.trim() || DEFAULT_RENDERER_URL;
  if (!url) {
    throw new Error(
      "Set RENDERER_URL in .env to your deployed certificate-generator origin (OpenAttestation embedded renderer URL)."
    );
  }
  const rawDocument = {
    $template: {
      name: "ECERT_CERTIFICATE",
      type: "EMBEDDED_RENDERER",
      url,
    },
      issuers: [
        {
          name: data.issuer.name,
          documentStore: data.issuer.documentStore,
          identityProof: data.issuer.identityProof,
          network: {
            chain: "ETH",
            chainId: "101010",
          },
        },
      ],
    id: data.id,
    name: data.name,
    issuedOn: data.issuedOn,
    recipient: data.recipient,
    ...(data.transcript && { transcript: data.transcript }),
    ...(data.certificate && { certificate: data.certificate }),
  };

  return rawDocument;
}

export function wrapOpenCertDocument(rawDocument: ReturnType<typeof createOpenCertDocument>) {
  try {
    const wrappedDocument = wrapDocument(rawDocument as Parameters<typeof wrapDocument>[0]);
    return { success: true, document: wrappedDocument };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

export function getMerkleRoot(wrappedDocument: unknown): string | null {
  const doc = wrappedDocument as { signature?: { merkleRoot?: string } };
  return doc?.signature?.merkleRoot || null;
}

let pendingNonce: { [address: string]: number } = {};

export async function issueDocumentOnChain(
  documentStoreAddress: string,
  merkleRoot: string,
  privateKey: string,
  apiKey?: string
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  try {
    const rpcUrl = getStabilityRpc(apiKey);
    const wallet = new ethers.Wallet(privateKey);
    
    const documentStore = DocumentStore__factory.connect(documentStoreAddress, wallet);
    const calldata = documentStore.interface.encodeFunctionData("issue", [`0x${merkleRoot}`]);
    
    const onChainNonce = await rpcCall(rpcUrl, "eth_getTransactionCount", [wallet.address, "pending"]) as string;
    const onChainNonceNum = parseInt(onChainNonce, 16);
    
    const currentPendingNonce = pendingNonce[wallet.address] ?? onChainNonceNum;
    const nonceToUse = Math.max(onChainNonceNum, currentPendingNonce);
    pendingNonce[wallet.address] = nonceToUse + 1;
    
    let gasEstimate: string;
    try {
      gasEstimate = await rpcCall(rpcUrl, "eth_estimateGas", [{
        from: wallet.address,
        to: documentStoreAddress,
        data: calldata,
      }]) as string;
    } catch {
      gasEstimate = "0x30000";
    }
    
    const tx = {
      nonce: nonceToUse,
      maxFeePerGas: 0n,
      maxPriorityFeePerGas: 0n,
      gasLimit: BigInt(Math.ceil(parseInt(gasEstimate, 16) * 1.5)),
      data: calldata,
      chainId: STABILITY_CHAIN_ID,
      type: 2,
      to: documentStoreAddress,
      value: 0n,
    };
    
    const signedTx = await wallet.signTransaction(tx);
    const txHash = await rpcCall(rpcUrl, "eth_sendRawTransaction", [signedTx]) as string;
    
    let receipt = null;
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 1000));
      try {
        receipt = await rpcCall(rpcUrl, "eth_getTransactionReceipt", [txHash]) as {
          status?: string;
        } | null;
        if (receipt) break;
      } catch {
        continue;
      }
    }
    
    if (!receipt) {
      return { success: true, txHash, error: "Tx sent but receipt not confirmed yet" };
    }
    
    if (receipt.status === "0x0") {
      return { success: false, error: "Transaction reverted on-chain" };
    }

    return {
      success: true,
      txHash,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: errorMessage };
  }
}

export function resetNonceCache() {
  pendingNonce = {};
}

export async function checkIfIssued(
  documentStoreAddress: string,
  merkleRoot: string
): Promise<boolean> {
  try {
    const provider = new ethers.JsonRpcProvider(STABILITY_RPC_READ, {
      chainId: STABILITY_CHAIN_ID,
      name: "stability",
    });
    const documentStore = DocumentStore__factory.connect(documentStoreAddress, provider);
    const isIssued = await documentStore.getFunction("isIssued(bytes32)")(`0x${merkleRoot}`);
    return isIssued;
  } catch {
    return false;
  }
}

async function rpcCall(rpcUrl: string, method: string, params: unknown[]): Promise<unknown> {
  const response = await fetch(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method,
      params,
    }),
  });
  const json = (await response.json()) as {
    error?: { message?: string };
    result?: unknown;
  };
  if (json.error) {
    throw new Error(json.error.message || JSON.stringify(json.error));
  }
  return json.result;
}

export async function deployDocumentStore(
  name: string,
  adminAddress: string,
  privateKey: string,
  apiKey: string
): Promise<{ success: boolean; address?: string; txHash?: string; error?: string }> {
  if (!apiKey) {
    return { success: false, error: "Stability API key is required for write operations. Get one free at https://portal.stabilityprotocol.com" };
  }
  
  try {
    const rpcUrl = getStabilityRpc(apiKey);
    const wallet = new ethers.Wallet(privateKey);
    const factory = new DocumentStore__factory(wallet);
    const deployTx = await factory.getDeployTransaction(name, adminAddress);
    
    const nonce = await rpcCall(rpcUrl, "eth_getTransactionCount", [wallet.address, "latest"]) as string;
    
    const tx = {
      nonce: parseInt(nonce, 16),
      maxFeePerGas: 0n,
      maxPriorityFeePerGas: 0n,
      gasLimit: 3000000n,
      data: deployTx.data,
      chainId: STABILITY_CHAIN_ID,
      type: 2,
      to: null,
      value: 0n,
    };
    
    const signedTx = await wallet.signTransaction(tx);
    const txHash = await rpcCall(rpcUrl, "eth_sendRawTransaction", [signedTx]) as string;
    
    let receipt = null;
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      receipt = await rpcCall(rpcUrl, "eth_getTransactionReceipt", [txHash]) as {
        contractAddress?: string;
        status?: string;
      } | null;
      if (receipt) break;
    }
    
    if (!receipt || !receipt.contractAddress) {
      return { success: false, error: "Deployment failed - no contract address returned" };
    }
    
    return {
      success: true,
      address: receipt.contractAddress,
      txHash,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return { success: false, error: errorMessage };
  }
}
