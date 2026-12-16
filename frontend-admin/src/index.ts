import { createAdminCharacterActionLabels } from "./features/characters/index.js";
import { createAdminChatSearchSummary } from "./features/chat-search/index.js";
import { createAdminGeoGroupedListRows, createAdminGeoMapActionLabels, type AdminGeoLocationsResponse } from "./features/geo/index.js";

export const adminAppShell = {
  contour: "web-admin",
  primaryUse: "operations-and-geo-admin",
  sourceOfTruth: "doc/ARCHITECTURE.md"
} as const;

export type AdminBrowserShellRoot = Pick<HTMLElement, "innerHTML">;

export interface AdminBrowserShellResult {
  readonly html: string;
  readonly groupedRows: readonly string[];
}

let adminAutoMounted = false;

export function describeAdminAppShell(): string {
  return `${adminAppShell.contour}:${adminAppShell.primaryUse}`;
}

export function renderAdminBrowserShell(): AdminBrowserShellResult {
  const locations = createDemoAdminLocations();
  const groupedRows = createAdminGeoGroupedListRows(locations);
  const geoActions = createAdminGeoMapActionLabels({ canMutate: true, selectedKind: "spot" });
  const characterActions = createAdminCharacterActionLabels({ nickname: "Helper", gender: "bot", enlightened: true });
  const chatSummary = createAdminChatSearchSummary({
    query: { reason_code: "safety_investigation", q: "demo", chat_type: ["glade", "district"] },
    matchCount: 2,
    contextCount: 4
  });
  const rowItems = groupedRows.map((row) => `<li>${escapeHtml(row)}</li>`).join("");
  const actionItems = [...geoActions, ...characterActions].map((action) => `<li>${escapeHtml(action)}</li>`).join("");

  return {
    groupedRows,
    html: `<style>${adminBrowserShellCss}</style><main class="synaps-admin-shell" data-shell="web-admin"><header><span>Synaps Admin</span><h1>Geo, roles and safety operations</h1><p>Dependency-free static shell over existing admin adapters.</p></header><section><h2>Grouped geo locations</h2><ol>${rowItems}</ol></section><section><h2>Available actions</h2><ol>${actionItems}</ol></section><aside data-testid="admin-chat-summary">${escapeHtml(chatSummary)}</aside></main>`
  };
}

export function mountAdminBrowserShell(root: AdminBrowserShellRoot): AdminBrowserShellResult {
  const result = renderAdminBrowserShell();
  root.innerHTML = "";
  root.innerHTML = result.html;
  return result;
}

function mountAdminBrowserShellFromDocument(): void {
  if (adminAutoMounted || typeof document === "undefined") {
    return;
  }
  const root = document.getElementById("app");
  if (!root) {
    return;
  }
  adminAutoMounted = true;
  mountAdminBrowserShell(root);
}

function createDemoAdminLocations(): AdminGeoLocationsResponse {
  return {
    totals: { cities: 1, districts: 1, spots: 2 },
    cities: [{
      city_id: "city-demo",
      public_name: "Moscow Demo",
      state: "active",
      districts: [{
        district_id: "district-demo",
        public_name: "Тестовый район",
        state: "active",
        spots: [{
          spot_id: "spot-social-demo",
          public_name: "Лавочка у сквера",
          spot_kind: "social",
          short_code: "SOC1",
          state: "active"
        }]
      }],
      unassigned_spots: [{
        spot_id: "spot-trash-demo",
        public_name: "Точка уборки",
        spot_kind: "trash",
        short_code: "TR01",
        state: "active"
      }]
    }]
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const adminBrowserShellCss = `
html,body,#app{margin:0;min-height:100%;background:#101418;color:#edf2f7}
*{box-sizing:border-box}.synaps-admin-shell{min-height:100svh;padding:32px;font:500 15px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:radial-gradient(circle at 20% 0,#27384f 0,#101418 42%,#07090c 100%)}
.synaps-admin-shell header{max-width:760px;margin-bottom:24px}.synaps-admin-shell span{color:#8ec5ff;text-transform:uppercase;letter-spacing:.14em;font-size:12px}.synaps-admin-shell h1{margin:8px 0;font-size:clamp(30px,5vw,56px);line-height:.95;letter-spacing:-.055em}.synaps-admin-shell p{margin:0;color:#aab6c2}.synaps-admin-shell section,.synaps-admin-shell aside{max-width:820px;margin-top:14px;border:1px solid rgba(237,242,247,.12);border-radius:20px;background:rgba(237,242,247,.06);padding:16px}.synaps-admin-shell h2{margin:0 0 10px;font-size:16px}.synaps-admin-shell ol{display:grid;gap:8px;margin:0;padding-left:20px}.synaps-admin-shell li{color:#dbe6ef}.synaps-admin-shell aside{color:#ffd98a}
`;

mountAdminBrowserShellFromDocument();

export * from "./features/characters/index.js";
export * from "./features/chat-search/index.js";
export * from "./features/geo/index.js";
