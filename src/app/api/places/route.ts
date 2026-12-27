import { searchPlaces } from "@/lib/places-search";

export function GET(request: Request) {
  const places = searchPlaces(new URL(request.url).searchParams.get("q") ?? "");
  return Response.json(places, { headers: { "Cache-Control": "public, max-age=86400" } });
}
