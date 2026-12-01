"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { Segmented } from "@/components/ui-extra/segmented";

/** Switch between server-rendered panels with a short crossfade. */
export function ProfileTabs({
  tabs,
}: {
  tabs: { value: string; label: string; content: ReactNode }[];
}) {
  const [active, setActive] = useState(tabs[0]?.value ?? "");
  const current = tabs.find((t) => t.value === active);
  return (
    <div>
      <Segmented
        label="Profile sections"
        value={active}
        onChange={setActive}
        options={tabs}
        className="mb-8"
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active}
          role="tabpanel"
          initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -4, filter: "blur(4px)" }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        >
          {current?.content}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
