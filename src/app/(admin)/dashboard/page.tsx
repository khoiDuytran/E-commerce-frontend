import { getAuthHeader } from "@/utils/session";
import AdminUnreadPanel, { AdminUnreadStrip } from "@/components/admin/admin.unread.panel";
import DashboardStats, { IDashboardStats } from "@/components/admin/dashboard.stats";
import { sendRequest } from "@/utils/api";

const loadStats = async (): Promise<
  { data: IDashboardStats } | { error: string }
> => {
  const headers = await getAuthHeader();

  let response: IBackendRes<IDashboardStats> | undefined;
  try {
    response = await sendRequest<IBackendRes<IDashboardStats>>({
      url: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/dashboard/stats`,
      method: "GET",
      headers,
      nextOption: {
        next: { tags: ["dashboard-stats"], revalidate: 60 },
      },
    });
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Đã xảy ra lỗi khi kết nối với máy chủ.",
    };
  }

  if (!response?.data?.kpi) {
    const responseError = Array.isArray(response?.error)
      ? response.error.join(", ")
      : response?.error;
    return {
      error:
        responseError ||
        response?.message ||
        "Không thể tải dữ liệu thống kê từ hệ thống.",
    };
  }

  return { data: response.data };
};

const DashboardPage = async () => {
  const stats = await loadStats();

  return (
    <div className="sm:p-4">
      <h1 className="m-0 mb-4 text-xl font-semibold text-neutral-900">
        Thống kê tổng quan
      </h1>
      {/* Cột lớn (trái): các khối thống kê. Cột nhỏ (phải): thông báo chưa đọc.
          Cả hai bắt đầu ngay dưới tiêu đề nên khối thông báo thẳng hàng với hàng KPI */}
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          {/* Dưới 1280px khối dọc bị ẩn, thay bằng khối ngang ngay dưới hàng KPI */}
          {"data" in stats ? (
            <DashboardStats
              data={stats.data}
              afterKpi={<AdminUnreadStrip className="mt-4 xl:hidden" />}
            />
          ) : (
            <DashboardStats
              error={stats.error}
              afterKpi={<AdminUnreadStrip className="mt-4 xl:hidden" />}
            />
          )}
        </div>
        {/* Chỉ hiện từ 1280px; dưới mức đó dùng khối ngang ở trên.
            12rem = phần phía trên khối khi chưa cuộn (header, khoảng đệm, tiêu đề)
            cộng lề dưới, để khối luôn nằm gọn trong màn hình */}
        <AdminUnreadPanel className="sticky top-4 hidden h-[calc(100vh-12rem)] w-80 shrink-0 xl:flex" />
      </div>
    </div>
  );
};

export default DashboardPage;
