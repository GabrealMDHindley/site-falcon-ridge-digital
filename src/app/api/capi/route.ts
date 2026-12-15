import { handleCapiRequest } from "@/lib/meta-capi";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return handleCapiRequest(request);
}
