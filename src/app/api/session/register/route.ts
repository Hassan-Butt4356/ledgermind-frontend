import { startSession } from "@/lib/session-route";

export async function POST(request: Request) {
  return startSession(request, "/auth/register");
}
