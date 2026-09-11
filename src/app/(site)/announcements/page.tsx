import type { Metadata } from "next";
import { Megaphone } from "lucide-react";

import { listPublicAnnouncements } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { AnnouncementCard } from "@/components/site/AnnouncementCard";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = {
  title: "Announcements",
  description: "Official TRIALATHON updates: releases, shortlists, schedule changes and results.",
};

export default async function AnnouncementsPage() {
  const announcements = await listPublicAnnouncements();

  return (
    <>
      <PageHeader
        eyebrow="Updates"
        title="Announcements"
        description="This page is the authoritative source for schedule changes and releases."
      />
      <PageBody className="max-w-3xl">
        {announcements.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="size-6" />}
            title="No announcements yet."
            description="Updates will appear here as the competition progresses."
          />
        ) : (
          <div className="space-y-4">
            {announcements.map((announcement) => (
              <AnnouncementCard key={announcement.id} announcement={announcement} />
            ))}
          </div>
        )}
      </PageBody>
    </>
  );
}
