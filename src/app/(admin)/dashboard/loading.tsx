import { Card, Skeleton } from "antd";

// Cùng bố cục với page.tsx (lưới theo container query) để trang không nhảy khi tải xong
const DashboardLoading = () => (
    <div aria-label="Đang tải thống kê" className="sm:p-4">
        <h1 className="m-0 mb-4 text-xl font-semibold text-neutral-900">
            Thống kê tổng quan
        </h1>
        <div className="flex items-start gap-4">
            <div className="@container min-w-0 flex-1">
                <div className="grid grid-cols-1 gap-4 @min-[480px]:grid-cols-2 @min-[600px]:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <Card key={i}>
                            <Skeleton active paragraph={{ rows: 1 }} />
                        </Card>
                    ))}
                </div>
                <Card className="mt-4">
                    <Skeleton active paragraph={{ rows: 8 }} />
                </Card>
            </div>
            <Card className="hidden h-[calc(100vh-12rem)] w-80 shrink-0 xl:block">
                <Skeleton active paragraph={{ rows: 6 }} />
            </Card>
        </div>
    </div>
);

export default DashboardLoading;
