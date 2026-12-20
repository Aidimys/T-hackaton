import { timingSafeEqual } from "node:crypto";

export function hasAdminToken(request: Request) {
  const expected = process.env.ADMIN_TOKEN;
  const provided = request.headers.get("x-admin-token");
  if (!expected || !provided) return false;

  const expectedBytes = Buffer.from(expected);
  const providedBytes = Buffer.from(provided);
  return (
    expectedBytes.length === providedBytes.length &&
    timingSafeEqual(expectedBytes, providedBytes)
  );
}
