import { revalidateTag } from "next/cache";
import { serverEnv } from "@/lib/env";
import { isAuthorized, tagsFor, webhookPayloadSchema } from "@/lib/revalidate";

// Called by the Strapi webhook "Storefront revalidate" (cms/src/storefront-webhook.js) on every
// create / update / delete / publish / unpublish. Expires the matching cache tags immediately,
// so the next visit renders what was just published.

const error = (status: number, message: string) => Response.json({ error: { status, message } }, { status });

export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("authorization"), serverEnv().REVALIDATE_SECRET)) {
    return error(401, "Unauthorized");
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error(400, "Body must be JSON");
  }
  const parsed = webhookPayloadSchema.safeParse(body);
  if (!parsed.success) return error(400, "Not a Strapi webhook payload");

  const tags = tagsFor(parsed.data);
  // { expire: 0 }: expire now (not stale-while-revalidate), so a Publish shows on the very next request.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  console.info(`[revalidate] ${parsed.data.event} ${parsed.data.model ?? "-"} → ${tags.join(", ") || "nothing"}`);

  return Response.json({ revalidated: tags.length > 0, tags });
}
