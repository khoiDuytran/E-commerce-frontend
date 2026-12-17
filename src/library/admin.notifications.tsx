"use client";

import { useNotifications } from "@/library/notifications";
import { createContext, useContext, useState } from "react";

// Đủ lấp khối thông báo trên màn hình cao; khối không cuộn nên phần dư chỉ được đếm
export const UNREAD_PANEL_LIMIT = 20;

type AdminNotifications = ReturnType<typeof useNotifications> & {
  // Bảng thông báo (popover của chuông); khối ở trang tổng quan cũng mở được
  isBoardOpen: boolean;
  setBoardOpen: (open: boolean) => void;
};

const AdminNotificationsContext = createContext<AdminNotifications | null>(
  null,
);

/**
 * Chuông trên header và khối "thông báo chưa đọc" dùng chung một state và một
 * kết nối WebSocket, nên đọc ở chỗ này thì chỗ kia cập nhật theo.
 */
export const AdminNotificationsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const notifications = useNotifications({ unreadLimit: UNREAD_PANEL_LIMIT });
  const [isBoardOpen, setBoardOpen] = useState(false);

  return (
    <AdminNotificationsContext.Provider
      value={{ ...notifications, isBoardOpen, setBoardOpen }}
    >
      {children}
    </AdminNotificationsContext.Provider>
  );
};

export const useAdminNotifications = () => {
  const value = useContext(AdminNotificationsContext);
  if (!value) {
    throw new Error(
      "useAdminNotifications phải dùng bên trong AdminNotificationsProvider",
    );
  }
  return value;
};
