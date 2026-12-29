import type {
  SuiMoveAbility,
  SuiMoveNormalizedModule,
  SuiMoveNormalizedModules,
  SuiMoveNormalizedType,
  SuiMoveVisibility
} from "@mysten/sui/client";
import type { SuiNetwork } from "./types";

const PACKAGE_ID_REGEX = /^0x[0-9a-fA-F]{1,64}$/;

const GRAPHQL_ENDPOINTS: Record<SuiNetwork, string> = {
  mainnet: "https://graphql.mainnet.sui.io/graphql",
  testnet: "https://graphql.testnet.sui.io/graphql"
};

const MODULES_QUERY = `
query PackageModules($address: SuiAddress!, $after: String) {
  package(address: $address) {
    address
    version
    modules(first: 50, after: $after) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        name
        structs(first: 50) {
          nodes {
            name
            abilities
            fields {
              name
              type { repr }
            }
          }
        }
        functions(first: 50) {
          nodes {
            name
            visibility
            isEntry
            parameters { repr }
            return { repr }
            typeParameters { constraints }
          }
        }
      }
    }
  }
}
`;

type GqlField = { name: string; type?: { repr?: string } | null };
type GqlStruct = { name: string; abilities?: string[]; fields?: GqlField[] };
type GqlFn = {
  name: string;
  visibility?: string;
  isEntry?: boolean;
  parameters?: Array<{ repr?: string }>;
  return?: Array<{ repr?: string }>;
  typeParameters?: Array<{ constraints?: string[] }>;
};
type GqlModule = {
  name: string;
  structs?: { nodes?: GqlStruct[] };
  functions?: { nodes?: GqlFn[] };
};
type GqlResponse = {
  data?: {
    package?: {
      address: string;
      version: number;
      modules?: {
        pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
        nodes?: GqlModule[];
      };
    } | null;
  };
  errors?: Array<{ message?: string }>;
};

const PRIMITIVE_MAP: Record<string, SuiMoveNormalizedType> = {
  bool: "Bool",
  u8: "U8",
  u16: "U16",
  u32: "U32",
  u64: "U64",
  u128: "U128",
  u256: "U256",
  address: "Address",
  signer: "Signer"
};

function toAbility(raw: string): SuiMoveAbility {
  const lower = raw.toLowerCase();
  if (lower === "copy") return "Copy";
  if (lower === "drop") return "Drop";
  if (lower === "store") return "Store";
  return "Key";
}

function toVisibility(raw?: string): SuiMoveVisibility {
  const lower = (raw ?? "private").toLowerCase();
  if (lower === "public") return "Public";
  if (lower === "friend") return "Friend";
  return "Private";
}

function splitTopLevelCommas(input: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === "<") depth += 1;
    else if (ch === ">") depth -= 1;
    else if (ch === "," && depth === 0) {
      parts.push(input.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = input.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function parseReprType(raw?: string): SuiMoveNormalizedType {
  const s = (raw ?? "").trim();
  if (!s) return "Bool";
  if (s.startsWith("&mut ")) return { MutableReference: parseReprType(s.slice(5)) };
  if (s.startsWith("&")) return { Reference: parseReprType(s.slice(1)) };
  if (s.startsWith("vector<") && s.endsWith(">")) {
    return { Vector: parseReprType(s.slice(7, -1)) };
  }
  const prim = PRIMITIVE_MAP[s.toLowerCase()];
  if (prim) return prim;

  const genericStart = s.indexOf("<");
  const base = genericStart >= 0 ? s.slice(0, genericStart) : s;
  const genericBody =
    genericStart >= 0 && s.endsWith(">") ? s.slice(genericStart + 1, -1) : "";
  const typeArguments = genericBody ? splitTopLevelCommas(genericBody).map(parseReprType) : [];

  const segs = base.split("::");
  if (segs.length >= 3) {
    return {
      Struct: {
        address: segs[0],
        module: segs[1],
        name: segs.slice(2).join("::"),
        typeArguments
      }
    };
  }
  return { TypeParameter: 0 };
}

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
  const endpoint = GRAPHQL_ENDPOINTS[network];
  const start = performance.now();

  const modules: SuiMoveNormalizedModules = {};
  let after: string | null = null;
  let hasMore = true;
  let pageCount = 0;

  try {
    while (hasMore && pageCount < 4) {
      pageCount += 1;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: MODULES_QUERY,
          variables: { address: packageId, after }
        })
      });

      if (!res.ok) {
        throw new Error(`GraphQL HTTP ${res.status}`);
      }

      const json = (await res.json()) as GqlResponse;
      if (json.errors?.length) {
        throw new Error(json.errors[0]?.message || "GraphQL query failed.");
      }

      const pkg = json.data?.package;
      if (!pkg) {
        throw new Error(
          `No Move package found at ${packageId} on Sui ${network}. Double-check the ID or switch networks.`
        );
      }

      for (const mod of pkg.modules?.nodes ?? []) {
        const structs: SuiMoveNormalizedModule["structs"] = {};
        for (const st of mod.structs?.nodes ?? []) {
          structs[st.name] = {
            abilities: { abilities: (st.abilities ?? []).map(toAbility) },
            typeParameters: [],
            fields: (st.fields ?? []).map((f) => ({
              name: f.name,
              type: parseReprType(f.type?.repr)
            }))
          };
        }

        const exposedFunctions: SuiMoveNormalizedModule["exposedFunctions"] = {};
        for (const fn of mod.functions?.nodes ?? []) {
          exposedFunctions[fn.name] = {
            visibility: toVisibility(fn.visibility),
            isEntry: Boolean(fn.isEntry),
            typeParameters: (fn.typeParameters ?? []).map((tp) => ({
              abilities: (tp.constraints ?? []).map(toAbility)
            })),
            parameters: (fn.parameters ?? []).map((p) => parseReprType(p.repr)),
            return: (fn.return ?? []).map((r) => parseReprType(r.repr))
          };
        }

        modules[mod.name] = {
          fileFormatVersion: pkg.version ?? 6,
          address: pkg.address ?? packageId,
          name: mod.name,
          friends: [],
          structs,
          exposedFunctions
        };
      }

      const pageInfo = pkg.modules?.pageInfo;
      hasMore = Boolean(pageInfo?.hasNextPage && pageInfo?.endCursor);
      after = pageInfo?.endCursor ?? null;
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Network request failed.";
    if (message.toLowerCase().includes("no move package found")) {
      throw new Error(message);
    }
    throw new Error(`Unable to reach Sui ${network} GraphQL RPC: ${message}`);
  }

  const latencyMs = Math.round(performance.now() - start);
  if (Object.keys(modules).length === 0) {
    throw new Error(
      `Object ${packageId} exists on ${network} or returned no Move modules. Verify it is a published package ID.`
    );
  }

  return { packageId, modules, latencyMs };
}
