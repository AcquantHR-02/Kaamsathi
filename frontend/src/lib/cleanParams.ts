/** Drops unset and empty filters, so the request URL only carries what the user picked. */
export const cleanParams = <T extends object>(params: T) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ""));
