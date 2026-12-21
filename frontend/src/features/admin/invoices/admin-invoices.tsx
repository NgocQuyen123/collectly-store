"use client";

import { useState } from "react";
import { AdminPageHeader } from "../components/admin-page-header";
import { StatusTabs } from "../components/status-tabs";
import { IssuedInvoices } from "./components/issued-invoices";
import { PendingInvoices } from "./components/pending-invoices";

/** Quản lý hóa đơn bán hàng: sổ đã phát hành và các đơn chờ phát hành. */
export function AdminInvoices() {
  const [tab, setTab] = useState("issued");

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Hóa đơn"
        description="Hóa đơn đã phát hành được lưu nguyên nội dung; sai thì huỷ và phát hành lại."
      />
      <StatusTabs
        tabs={[
          { value: "issued", label: "Đã phát hành" },
          { value: "pending", label: "Chờ phát hành" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === "issued" ? <IssuedInvoices /> : <PendingInvoices />}
    </div>
  );
}
