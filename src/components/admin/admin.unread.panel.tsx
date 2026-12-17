"use client";

import { useAdminNotifications } from "@/library/admin.notifications";
import { formatDateTime } from "@/utils/store";
import {
  BellOutlined,
  ExclamationCircleOutlined,
  RollbackOutlined,
  ShoppingCartOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { Empty, Spin } from "antd";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// Chiều cao cố định của một mục ở khối dọc (gồm khoảng cách giữa các mục), dùng để
// tính số mục vừa khít khối: khối không cuộn
const ITEM_HEIGHT = 92;
// Khối ngang (màn hình hẹp) chỉ hiện vài thông báo mới nhất
const STRIP_LIMIT = 3;

const TYPE_ICONS: Record<string, React.ReactNode> = {
  NEW_ORDER: <ShoppingCartOutlined className="text-blue-500!" />,
  REFUND_REQUESTED: <RollbackOutlined className="text-orange-500!" />,
  LOW_STOCK: <WarningOutlined className="text-amber-500!" />,
  MANUAL_REFUND_REQUIRED: <ExclamationCircleOutlined className="text-red-500!" />,
};

/** Dữ liệu và thao tác dùng chung cho khối dọc và khối ngang */
const useUnreadBlock = () => {
  const router = useRouter();
  const notifications = useAdminNotifications();

  const onOpen = (item: INotification) => {
    void notifications.markRead(item._id);
    if (item.link?.startsWith("/")) router.push(item.link);
  };

  return { ...notifications, onOpen };
};

const Heading = ({ count }: { count: number }) => (
  <h2 className="m-0 whitespace-nowrap text-base font-medium text-neutral-900">
    Thông báo chưa đọc ({count})
  </h2>
);

const OpenBoardButton = ({ onClick }: { onClick: () => void }) => (
  <button
    type="button"
    // Bảng thông báo đầy đủ là popover của chuông trên header
    onClick={onClick}
    className="cursor-pointer whitespace-nowrap text-[#1677ff] hover:text-[#4096ff]"
  >
    Mở bảng thông báo
  </button>
);

const EmptyState = ({ isLoading }: { isLoading: boolean }) =>
  isLoading ? (
    <Spin />
  ) : (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description="Không có thông báo chưa đọc"
    />
  );

const UnreadItem = ({
  item,
  onOpen,
  className = "",
}: {
  item: INotification;
  onOpen: (item: INotification) => void;
  className?: string;
}) => (
  <button
    type="button"
    onClick={() => onOpen(item)}
    className={`flex w-full cursor-pointer gap-3 overflow-hidden bg-neutral-50 px-4 py-2.5 text-left transition-colors hover:bg-neutral-100 ${className}`}
  >
    <span className="mt-0.5 text-base leading-6">
      {TYPE_ICONS[item.type] ?? <BellOutlined className="text-neutral-500!" />}
    </span>
    <span className="min-w-0 flex-1">
      <span className="block truncate font-semibold text-neutral-900">
        {item.title}
      </span>
      <span className="line-clamp-2 text-sm text-neutral-600">
        {item.message}
      </span>
      <span className="block text-xs text-neutral-400">
        {formatDateTime(item.createdAt)}
      </span>
    </span>
  </button>
);

/**
 * Khối dọc ở cột phải trang tổng quan (màn hình từ 1280px), dính ở đầu màn hình
 * khi cuộn trang. Không cuộn bên trong: chỉ hiện số mục vừa chiều cao khối; xem
 * hết qua "Mở bảng thông báo".
 */
const AdminUnreadPanel = ({ className = "" }: { className?: string }) => {
  const { unreadItems, unreadCount, isLoading, setBoardOpen, onOpen } =
    useUnreadBlock();
  const listRef = useRef<HTMLDivElement>(null);
  // null: chưa đo, tạm hiện hết (phần tràn bị overflow-hidden che)
  const [capacity, setCapacity] = useState<number | null>(null);

  useEffect(() => {
    const element = listRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setCapacity(Math.floor(entry.contentRect.height / ITEM_HEIGHT));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const visible =
    capacity === null ? unreadItems : unreadItems.slice(0, capacity);

  return (
    <aside
      aria-label="Thông báo chưa đọc"
      // display (flex/hidden) và chiều cao do nơi dùng quyết định qua className
      className={`flex-col overflow-hidden rounded-lg border border-neutral-200 bg-white ${className}`}
    >
      <div className="shrink-0 border-b border-neutral-200 px-4 py-3">
        <Heading count={unreadCount} />
      </div>

      <div ref={listRef} className="min-h-0 flex-1 overflow-hidden">
        {visible.length === 0 ? (
          <div className="flex h-full items-center justify-center px-4">
            <EmptyState isLoading={isLoading} />
          </div>
        ) : (
          <ul className="m-0 list-none p-0">
            {visible.map((item) => (
              <li
                key={item._id}
                style={{ height: ITEM_HEIGHT }}
                className="border-b-2 border-white"
              >
                <UnreadItem item={item} onOpen={onOpen} className="h-full" />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="shrink-0 border-t border-neutral-100 px-4 py-3">
        <OpenBoardButton onClick={() => setBoardOpen(true)} />
      </div>
    </aside>
  );
};

/**
 * Khối ngang thay cho khối dọc khi màn hình dưới 1280px, đặt ngay dưới hàng KPI.
 * Hiện vài thông báo mới nhất: 3 cột khi khối đủ rộng, xếp chồng khi hẹp.
 */
export const AdminUnreadStrip = ({ className = "" }: { className?: string }) => {
  const { unreadItems, unreadCount, isLoading, setBoardOpen, onOpen } =
    useUnreadBlock();
  const visible = unreadItems.slice(0, STRIP_LIMIT);

  return (
    <section
      aria-label="Thông báo chưa đọc"
      className={`@container overflow-hidden rounded-lg border border-neutral-200 bg-white ${className}`}
    >
      {/* Hẹp quá thì link xuống dòng thay vì làm vỡ tiêu đề */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-neutral-200 px-4 py-3">
        <Heading count={unreadCount} />
        <OpenBoardButton onClick={() => setBoardOpen(true)} />
      </div>

      {visible.length === 0 ? (
        <div className="flex min-h-28 items-center justify-center px-4 py-2">
          <EmptyState isLoading={isLoading} />
        </div>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-0.5 bg-white p-0 @min-[720px]:grid-cols-3">
          {visible.map((item) => (
            <li key={item._id} className="min-w-0">
              <UnreadItem item={item} onOpen={onOpen} className="h-full" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default AdminUnreadPanel;
