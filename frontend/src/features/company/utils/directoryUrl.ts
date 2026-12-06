import { ROUTES } from "@/config/constants";
import type { PublicCompaniesParams } from "../types/company.types";

// Company list state lives in the URL (/companies?q=tech&industry=…&industryName=IT&page=2): reload, back button
// and shared links show the same list. The industry keeps its name next to the id so the picker can show it
// without a lookup.

export const DIRECTORY_PAGE_SIZE = 12;

export interface DirectoryState {
  q: string;
  industryId?: string;
  industryName?: string;
  /** 0-based (URL shows 1-based). */
  page: number;
}

const text = (v: string | null) => v?.trim() || undefined;

export function parseDirectory(params: URLSearchParams): DirectoryState {
  const page = Number(params.get("page"));
  const industryId = text(params.get("industry"));
  return {
    q: text(params.get("q")) ?? "",
    industryId,
    industryName: industryId ? text(params.get("industryName")) : undefined,
    // A hand-edited URL never breaks the page.
    page: Number.isInteger(page) && page > 1 ? page - 1 : 0,
  };
}

export function directoryHref(state: DirectoryState): string {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.industryId) {
    params.set("industry", state.industryId);
    if (state.industryName) params.set("industryName", state.industryName);
  }
  if (state.page > 0) params.set("page", String(state.page + 1));
  const query = params.toString();
  return query ? `${ROUTES.COMPANIES}?${query}` : ROUTES.COMPANIES;
}

export const toDirectoryParams = (state: DirectoryState): PublicCompaniesParams => ({
  q: state.q || undefined,
  industryId: state.industryId,
  page: state.page,
  size: DIRECTORY_PAGE_SIZE,
});
