import { NextResponse } from "next/server";
import { MangaDexError, type MdErrorKind } from "./types";

const ANSWERS: Record<MdErrorKind, { error: string; status: number }> = {
  not_found: { error: "Not found on MangaDex", status: 404 },
  rate_limited: { error: "MangaDex is busy, try again in a moment", status: 429 },
  unavailable: { error: "MangaDex can't be reached right now", status: 502 },
};

// The answer of a route that saves something from MangaDex, when it fails.
export function mdErrorResponse(route: string, err: unknown): NextResponse {
  if (err instanceof MangaDexError) {
    const { error, status } = ANSWERS[err.kind];
    return NextResponse.json({ error }, { status });
  }
  console.error(`[${route}]`, err);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}
