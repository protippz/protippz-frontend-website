import { serverFetch } from "@/lib/api/server";
import type { Paginated } from "@/types/api";
import { mapBackendItemToPost, type CommunityPostBackendItem } from "@/types/community";
import CommunityFeed from "./CommunityFeed";

// Public feed: refresh the server-rendered first page every 5 minutes.
export const revalidate = 300;

/**
 * Server shell for the community feed. The first page of published posts is
 * rendered into the HTML so search engines (and slow devices) see real content;
 * the client feed then takes over for likes, filters and infinite scroll.
 */
export default async function CommunityPageRoute() {
  const res = await serverFetch<Paginated<CommunityPostBackendItem>>("/community-post/get-all", {
    auth: false,
    revalidate,
    params: { page: 1, limit: 10, status: "Published" },
  });
  const initialPosts = (res.data?.result ?? []).map(mapBackendItemToPost);

  return <CommunityFeed initialPosts={initialPosts} />;
}
