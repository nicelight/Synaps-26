export const defaultProjectMapStyleUrl = "/map/styles/synaps-mvp.json";

export interface MapProviderConfigInput {
  readonly styleUrl?: string | null;
  readonly providerName?: string | null;
  readonly tileEndpointTemplate?: string | null;
  readonly publicKey?: string | null;
}

export interface ProjectMapProviderConfig {
  readonly styleUrl: string;
  readonly providerName: string;
  readonly tileEndpointTemplate: string | null;
  readonly publicKey: string | null;
}

export type MapProviderConfigResult =
  | { readonly state: "available"; readonly config: ProjectMapProviderConfig }
  | { readonly state: "unavailable"; readonly reason: "style-url-invalid" };

export function createProjectMapProviderConfig(input: MapProviderConfigInput = {}): MapProviderConfigResult {
  const styleUrl = input.styleUrl ?? defaultProjectMapStyleUrl;
  if (!isProjectOwnedStyleUrl(styleUrl)) {
    return { state: "unavailable", reason: "style-url-invalid" };
  }

  return {
    state: "available",
    config: {
      styleUrl,
      providerName: input.providerName?.trim() || "maptiler-compatible",
      tileEndpointTemplate: input.tileEndpointTemplate ?? null,
      publicKey: input.publicKey ?? null
    }
  };
}

export function isProjectOwnedStyleUrl(styleUrl: string): boolean {
  if (!styleUrl.startsWith("/")) {
    return false;
  }
  if (styleUrl.startsWith("//")) {
    return false;
  }
  return styleUrl.endsWith(".json");
}
