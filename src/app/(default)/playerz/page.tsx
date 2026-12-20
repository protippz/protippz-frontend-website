import type { Metadata } from "next";
import InfinitePlayerList from "@/components/Playerz/Client/InfinitePlayerList";
import Teams from "@/components/Playerz/Teams";
import { getPlayers } from "@/lib/api/queries";
import { getServerToken } from "@/lib/api/server";
import { buildMetadata } from "@/lib/seo";
import { Suspense } from "react";

export const metadata: Metadata = buildMetadata({
  title: "Playerz – Tip Your Favorite Athletes",
  description:
    "Browse athletes on PROTIPPZ and send them digital tips. Support college and professional players directly and earn rewards as a fan.",
  path: "/playerz",
});

export interface PlayerTeam {
  _id?: string;
  name?: string;
  team_logo?: string;
  sport?: string;
  totalTips?: number;
  paidAmount?: number;
  dueAmount?: number;
  username?: string;
  email?: string;
  isStripeConnected?: boolean;
  isStripeReady?: boolean;
  isProfileClaimed?: boolean;
  [key: string]: any;
}

export interface PlayerLeague {
  _id?: string;
  name?: string;
  sport?: string;
  league_image?: string;
  [key: string]: any;
}

export interface Player {
  _id: string;
  user?: string;
  name: string;
  league?: PlayerLeague;
  team?: PlayerTeam;
  position?: string;
  player_image?: string;
  player_bg_image?: string;
  totalTips?: number;
  paidAmount?: number;
  dueAmount?: number;
  stripe_account_id?: string;
  stripAccountId?: string;
  isStripeConnected?: boolean;
  isStripeReady?: boolean;
  jerceyNumber?: number | string;
  experience?: string;
  username?: string;
  email?: string;
  bio?: string;
  intagram?: string;
  instagram?: string;
  twitter?: string;
  tiktok?: string;
  isProfileClaimed?: boolean;
  isBookmark?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface ParamsProps {
  searchParams: Promise<Record<string, string | undefined>>;
}

const PlayerZPage = async ({ searchParams }: ParamsProps) => {
  const { searchTerm, sort, page, team, limit } = await searchParams;

  const param = {
    searchTerm: searchTerm || undefined,
    sort: sort || undefined,
    page: page || "1",
    limit: limit || "20",
    team: team || undefined,
  };
  const token = await getServerToken();
  const { result: data, meta } = await getPlayers(param);

  return (
    <div className="max-w-355 mx-auto mt-2 sm:mt-3 px-2 sm:px-4 pb-14">
      <h1 className="sr-only">Playerz: find and tip your favorite athletes</h1>
      {/* Unified Master Container Card: Sticky shell with independent scrolling for sidebar and cards */}
      <div className="bg-white rounded-md border border-slate-200/90 overflow-hidden flex flex-col lg:flex-row divide-y lg:divide-y-0 lg:divide-x divide-slate-200 lg:sticky lg:top-[64px] h-[calc(100dvh-120px)] sm:h-[calc(100dvh-125px)] lg:h-[calc(100vh-125px)] min-h-[460px] sm:min-h-[520px] lg:min-h-[550px]">
        {/* Left Column: Team Filter Sidebar (shrink-0 on mobile/tablet, full height scrollable on desktop) */}
        <aside className="w-full shrink-0 lg:w-72 xl:w-80 lg:shrink-0 bg-white lg:h-full flex flex-col overflow-hidden">
          <Suspense
            fallback={
              <div className="w-full h-14 lg:h-full bg-white animate-pulse" />
            }
          >
            <Teams />
          </Suspense>
        </aside>

        {/* Right Column: Scrollable Players Area */}
        <main className="flex-1 min-w-0 flex flex-col h-full min-h-0 overflow-hidden bg-[#fafbfb]">
          {/* Cards Content Area: Independently Scrollable */}
          <div className="flex-1 overflow-y-auto custom-sidebar-scrollbar min-h-0">
            <InfinitePlayerList
              initialData={data || []}
              initialMeta={meta}
              token={token ?? undefined}
              searchTerm={searchTerm}
              sort={sort}
              team={team}
              limit={20}
            />
          </div>
        </main>
      </div>
    </div>
  );
};

export default PlayerZPage;
