import type { Metadata } from "next";
import { ViewTransition } from "react";
import { SettingsView } from "@/features/settings/settings-view";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      <div className="mx-auto max-w-[1400px] px-5 pt-28 md:px-10 md:pt-36">
        <h1 className="font-display mb-10 text-[clamp(3.5rem,9vw,7.5rem)]">Settings</h1>
        <SettingsView />
      </div>
    </ViewTransition>
  );
}
