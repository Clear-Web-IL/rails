"use client";

import Link from "next/link";
import { site } from "@/frontend/config/site";

export function Brand() {
  return (
    <Link className="brand" href="/">
      {site.brand.logo ? (
        <img src={site.brand.logo} alt="" width={32} height={32} />
      ) : null}
      {site.name}
    </Link>
  );
}
