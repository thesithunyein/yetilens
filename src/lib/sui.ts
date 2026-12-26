import { SuiClient, getFullnodeUrl, type SuiMoveNormalizedModules } from "@mysten/sui/client";
import type { SuiNetwork } from "./types";

const PACKAGE_ID_REGEX = /^0x[0-9a-fA-F]{1,64}$/;

export function normalizePackageId(input: string): string {
  const trimmed = input.trim();
  if (!PACKAGE_ID_REGEX.test(trimmed)) {
    throw new Error(
      "Enter a valid Sui Package ID starting with 0x followed by hex characters (for example 0x2)."
    );
  }
  const hex = trimmed.slice(2).toLowerCase();
  return `0x${hex}`;
}

export function getExplorerUrl(packageId: string, network: SuiNetwork): string {
  const base =
    network === "mainnet"
      ? "https://suiscan.xyz/mainnet/object"
      : "https://suiscan.xyz/testnet/object";
  return `${base}/${packageId}`;
}

export async function fetchNormalizedModules(
  rawPackageId: string,
  network: SuiNetwork
): Promise<{
  packageId: string;
  modules: SuiMoveNormalizedModules;
  latencyMs: number;
}> {
  const packageId = normalizePackageId(rawPackageId);
  const client = new SuiClient({ url: getFullnodeUrl(network) });

  const start = performance.now();
  let modules: SuiMoveNormalizedModules;
  try {
    modules = await client.getNormalizedMoveModulesByPackage({ package: packageId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network request failed.";
    if (message.toLowerCase().includes("not found") || message.toLowerCase().includes("invalid")) {
      throw new Error(
        `No Move package found at ${packageId} on Sui ${network}. Double-check the ID or switch networks.`
      );
    }
    throw new Error(`Unable to reach Sui ${network} RPC: ${message}`);
  }

  const latencyMs = Math.round(performance.now() - start);
  const moduleNames = Object.keys(modules ?? {});
  if (moduleNames.length === 0) {
    throw new Error(
      `Object ${packageId} exists on ${network} or returned no Move modules. Verify it is a published package ID.`
    );
  }

  return { packageId, modules, latencyMs };
}
