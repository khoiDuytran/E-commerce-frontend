import RefundTable from "@/components/admin/refund.table";
import { sendRequest } from "@/utils/api";
import {
  parseDateParam,
  pickParam,
  startOfNextStoreDay,
  startOfStoreDay,
} from "@/utils/query";
import { getAuthHeader } from "@/utils/session";

interface RefundListResponse {
  meta: IPageMeta;
  results: IRefundRecord[];
}

interface IProps {
  searchParams: Promise<{
    current?: string;
    pageSize?: string;
    orderCode?: string;
    status?: string;
    paymentMethod?: string;
    from?: string;
    to?: string;
  }>;
}

const PAYMENT_METHODS = ["COD", "VNPAY"] as const;

const REFUND_STATUSES: RefundStatus[] = [
  "REQUESTED",
  "APPROVED",
  "RECEIVED",
  "REFUNDED",
  "REJECTED",
];

const toPositiveInt = (value: string | undefined, fallback: number) =>
  value && Number.isInteger(Number(value)) && Number(value) > 0
    ? Number(value)
    : fallback;

const ManageRefundsPage = async ({ searchParams }: IProps) => {
  const params = await searchParams;
  const current = toPositiveInt(params.current, 1);
  const pageSize = toPositiveInt(params.pageSize, 10);
  const orderCode =
    typeof params.orderCode === "string" ? params.orderCode.trim() : "";
  // Chỉ nhận đúng giá trị enum để không đưa chuỗi tùy ý vào filter
  const status = REFUND_STATUSES.find((value) => value === params.status);
  const paymentMethod = pickParam(params.paymentMethod, PAYMENT_METHODS);
  // Ngày trên URL dạng YYYY-MM-DD; đổi khoảng ngược thành đúng chiều
  let from = parseDateParam(params.from);
  let to = parseDateParam(params.to);
  if (from && to && from > to) [from, to] = [to, from];
  const emptyMeta: IPageMeta = { current, pageSize, pages: 0, total: 0 };
  const filters = { orderCode, status, paymentMethod };

  let response: IBackendRes<RefundListResponse> | undefined;
  try {
    response = await sendRequest<IBackendRes<RefundListResponse>>({
      url: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/refunds/admin/all`,
      method: "GET",
      queryParams: {
        current,
        pageSize,
        sort: "-createdAt",
        // Backend tự escape search trước khi tạo regex
        ...(orderCode ? { search: orderCode } : {}),
        ...(status ? { status } : {}),
        ...(paymentMethod ? { paymentMethod } : {}),
        ...(from ? { createdFrom: startOfStoreDay(from) } : {}),
        ...(to ? { createdTo: startOfNextStoreDay(to) } : {}),
      },
      headers: await getAuthHeader(),
      nextOption: { next: { tags: ["list-refunds"] } },
    });
  } catch (error) {
    return (
      <RefundTable
        refunds={[]}
        meta={emptyMeta}
        filters={filters}
        error={
          error instanceof Error
            ? error.message
            : "Đã xảy ra lỗi khi kết nối máy chủ."
        }
      />
    );
  }

  if (!response?.data?.results || !response.data.meta) {
    const responseError = Array.isArray(response?.error)
      ? response.error.join(", ")
      : response?.error;
    return (
      <RefundTable
        refunds={[]}
        meta={emptyMeta}
        filters={filters}
        error={
          responseError ||
          response?.message ||
          `Yêu cầu tải danh sách hoàn hàng thất bại (HTTP ${response?.statusCode ?? "không xác định"}).`
        }
      />
    );
  }

  return (
    <RefundTable
      refunds={response.data.results}
      meta={response.data.meta}
      filters={filters}
    />
  );
};

export default ManageRefundsPage;
