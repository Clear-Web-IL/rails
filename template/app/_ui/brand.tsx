"use client";

import Link from "next/link";
import { site } from "@/content/site";

export function Brand() {
  return (
    <Link className="brand" href="/">
      {site.name}
    </Link>
  );
}
