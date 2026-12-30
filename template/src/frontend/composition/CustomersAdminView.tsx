"use client";

import { CustomersView } from "@/frontend/features/customer-management/public";
import { CustomerHistory } from "@/frontend/features/appointment-management/public";

export function CustomersAdminView() {
  return (
    <CustomersView
      renderHistory={(customerId) => <CustomerHistory customerId={customerId} />}
    />
  );
}
