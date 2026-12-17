import { CouponStats } from "@/components/admin/resource.stats";
import { getAuthHeader } from "@/utils/session";
import CouponTable from "@/components/admin/coupon.table";
import { sendRequest } from "@/utils/api";
import { pickParam } from "@/utils/query";

interface Coupon {
  _id: string;
  code: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  minOrderValue?: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

interface CouponListResponse {
  meta: {
    current: number;
    pageSize: number;
    pages: number;
    total: number;
  };
  results: Coupon[];
}

interface IProps {
  searchParams: Promise<{
    current?: string;
    pageSize?: string;
    code?: string;
    status?: string;
    type?: string;
  }>;
}

const COUPON_STATUSES = ["running", "upcoming", "ended", "disabled"] as const;
const DISCOUNT_TYPES = ["PERCENT", "FIXED"] as const;

const CouponsContent = async ({ searchParams }: IProps) => {
  const params = await searchParams;
  const current =
    params.current &&
    Number.isInteger(Number(params.current)) &&
    Number(params.current) > 0
      ? Number(params.current)
      : 1;
  const pageSize =
    params.pageSize &&
    Number.isInteger(Number(params.pageSize)) &&
    Number(params.pageSize) > 0
      ? Number(params.pageSize)
      : 10;
  const code = typeof params.code === "string" ? params.code.trim() : "";
  // Chỉ nhận giá trị hợp lệ để chuỗi lạ từ URL không đi vào query của backend
  const status = pickParam(params.status, COUPON_STATUSES);
  const type = pickParam(params.type, DISCOUNT_TYPES);
  const authHeader = await getAuthHeader();

  let response: IBackendRes<CouponListResponse> | undefined;
  let requestError: string | undefined;
  try {
    response = await sendRequest<IBackendRes<CouponListResponse>>({
      url: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/coupon`,
      method: "GET",
      queryParams: {
        current,
        pageSize,
        // Tìm gần đúng; backend tự escape trước khi tạo regex
        ...(code ? { search: code } : {}),
        ...(status ? { status } : {}),
        ...(type ? { discountType: type } : {}),
      },
      headers: authHeader,
      nextOption: {
        next: { tags: ["list-coupons"] },
      },
    });
  } catch (error) {
    requestError =
      error instanceof Error
        ? error.message
        : "Đã xảy ra lỗi khi kết nối máy chủ.";
  }

  if (requestError) {
    return <CouponTable coupons={[]} error={requestError} />;
  }

  if (!response?.data?.results || !response.data.meta) {
    const responseError = Array.isArray(response?.error)
      ? response.error.join(", ")
      : response?.error;
    return (
      <CouponTable
        coupons={[]}
        error={
          responseError ||
          response?.message ||
          `Yêu cầu tải coupon thất bại (HTTP ${response?.statusCode ?? "không xác định"}).`
        }
      />
    );
  }

  return (
    <CouponTable coupons={response.data.results} meta={response.data.meta} />
  );
};

// Thẻ thống kê tự tải dữ liệu riêng nên không phụ thuộc các nhánh lỗi của bảng
const ManageCouponsPage = (props: IProps) => (
  <div>
    <CouponStats />
    <CouponsContent {...props} />
  </div>
);

export default ManageCouponsPage;
