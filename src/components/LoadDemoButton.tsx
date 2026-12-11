"use client";

import { demoDataset, useStore } from "@/lib/store";
import { Button, useToast } from "./ui";

export default function LoadDemoButton({ variant = "secondary" }: { variant?: "primary" | "secondary" }) {
  const { dataset, setDataset } = useStore();
  const toast = useToast();
  return (
    <Button
      variant={variant}
      onClick={() => {
        if (dataset.prospects.length && !dataset.meta.isDemo && !confirm("Replace the current dataset in this browser with fictional demo data?")) return;
        setDataset(demoDataset());
        toast("Demo data loaded (fictional)");
      }}
    >
      Load demo data
    </Button>
  );
}
