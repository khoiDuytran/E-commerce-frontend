import { OrderStats } from "@/components/admin/resource.stats";
import { getAuthHeader } from "@/utils/session";
import OrderTable from "@/components/admin/order.table";
import { IOrder } from "@/components/admin/order.detail.drawer";
import { sendRequest } from "@/utils/api";
import {
  parseDateParam,
  pickParam,
  startOfNextStoreDay,
  startOfStoreDay,
} from "@/utils/query";

// Khớp enum OrderStatus, PaymentStatus, PaymentMethod của backend
const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "SHIPPING",
  "DELIVERED",
  "CANCELLED",
  "DELIVERY_FAILED",
  "RETURN_REQUESTED",
  "RETURN_APPROVED",
  "RETURN_RECEIVED",
  "RETURN_REJECTED",
  "REFUNDED",
] as const;
const PAYMENT_STATUSES = ["UNPAID", "PAID", "REFUNDED"] as const;
const PAYMENT_METHODS = ["COD", "VNPAY"] as const;

interface OrderListResponse {
  meta: {
    current: number;
    pageSize: number;
    pages: number;
    total: number;
  };
  results: IOrder[];
}

interface IProps {
  searchParams: Promise<{
    current?: string;
    pageSize?: string;
    orderCode?: string;
    status?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    from?: string;
    to?: string;
  }>;
}

const OrdersContent = async ({ searchParams }: IProps) => {
  const params = await searchParams;

  const current =
    typeof params.current === "string" && Number(params.current) > 0
      ? Number(params.current)
      : 1;

  const pageSize =
    typeof params.pageSize === "string" && Number(params.pageSize) > 0
      ? Number(params.pageSize)
      : 10;

  const orderCode =
    typeof params.orderCode === "string" ? params.orderCode.trim() : "";
  // Chỉ nhận giá trị hợp lệ: backend trả 400 với enum sai, URL lạ thì coi như không lọc
  const status = pickParam(params.status, ORDER_STATUSES) ?? "";
  const paymentStatus = pickParam(params.paymentStatus, PAYMENT_STATUSES) ?? "";
  const paymentMethod = pickParam(params.paymentMethod, PAYMENT_METHODS) ?? "";

  // Ngày trên URL dạng YYYY-MM-DD; đổi khoảng ngược thành đúng chiều
  let from = parseDateParam(params.from);
  let to = parseDateParam(params.to);
  if (from && to && from > to) [from, to] = [to, from];

  const headers = await getAuthHeader();

  let response: IBackendRes<OrderListResponse> | undefined;
  let requestError: string | undefined;

  try {
    response = await sendRequest<IBackendRes<OrderListResponse>>({
      url: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/orders/admin/all`,
      method: "GET",
      queryParams: {
        current,
        pageSize,
        // Backend tự escape, không gửi regex
        ...(orderCode ? { search: orderCode } : {}),
        ...(from ? { createdFrom: startOfStoreDay(from) } : {}),
        ...(to ? { createdTo: startOfNextStoreDay(to) } : {}),
        ...(status ? { status } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        sort: "-createdAt",
      },
      headers,
      nextOption: {
        next: { tags: ["list-orders"] },
      },
    });
  } catch (error) {
    requestError =
      error instanceof Error
        ? error.message
        : "Đã xảy ra lỗi khi kết nối với máy chủ.";
  }

  if (requestError) {
    return <OrderTable orders={[]} error={requestError} />;
  }

  if (!response?.data?.results || !response.data.meta) {
    const responseError = Array.isArray(response?.error)
      ? response.error.join(", ")
      : response?.error;
    return (
      <OrderTable
        orders={[]}
        error={
          responseError ||
          response?.message ||
          "Không thể tải danh sách đơn hàng từ hệ thống."
        }
      />
    );
  }

  return (
    <OrderTable orders={response.data.results} meta={response.data.meta} />
  );
};

// Thẻ thống kê tự tải dữ liệu riêng nên không phụ thuộc các nhánh lỗi của bảng
const ManageOrdersPage = (props: IProps) => (
  <div>
    <OrderStats />
    <OrdersContent {...props} />
  </div>
);

export default ManageOrdersPage;
