// One error shape for every storefront API route: { error: { status, message, field?, product?, reason? } }.
export function apiError(status: number, message: string, extra: { field?: string | null; product?: string | null; reason?: string | null } = {}) {
  return Response.json({ error: { status, message, ...extra } }, { status });
}
