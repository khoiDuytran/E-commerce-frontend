import { ProductStats } from "@/components/admin/resource.stats";
import { getAuthHeader } from "@/utils/session";
import ProductTable, {
  ICategoryOption,
  IProduct,
} from "@/components/admin/product.table";
import { sendRequest } from "@/utils/api";
import { pickParam } from "@/utils/query";

interface ProductListResponse {
  meta: {
    current: number;
    pageSize: number;
    pages: number;
    total: number;
  };
  results: IProduct[];
}

interface CategoryListResponse {
  results: ICategoryOption[];
}

interface IProps {
  searchParams: Promise<{
    current?: string;
    pageSize?: string;
    name?: string;
    category?: string;
    status?: string;
    stock?: string;
  }>;
}

const PRODUCT_STATUSES = ["active", "hidden"] as const;
const STOCK_STATUSES = ["in", "low", "out"] as const;

const ProductContent = async ({ searchParams }: IProps) => {
  const params = await searchParams;

  const current =
    typeof params.current === "string" && Number(params.current) > 0
      ? Number(params.current)
      : 1;

  const pageSize =
    typeof params.pageSize === "string" && Number(params.pageSize) > 0
      ? Number(params.pageSize)
      : 10;

  const name = typeof params.name === "string" ? params.name.trim() : "";
  // Chỉ nhận giá trị hợp lệ để chuỗi lạ từ URL không đi vào query của backend
  const category =
    typeof params.category === "string" &&
    /^[a-f\d]{24}$/i.test(params.category)
      ? params.category
      : "";
  const status = pickParam(params.status, PRODUCT_STATUSES);
  const stock = pickParam(params.stock, STOCK_STATUSES);

  const headers = await getAuthHeader();

  let productResponse: IBackendRes<ProductListResponse> | undefined;
  let categoryResponse: IBackendRes<CategoryListResponse> | undefined;
  let requestError: string | undefined;

  try {
    const [prodRes, catRes] = await Promise.all([
      sendRequest<IBackendRes<ProductListResponse>>({
        // Endpoint admin: kèm giá nhập
        url: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/product/admin/all`,
        method: "GET",
        queryParams: {
          current,
          pageSize,
          // Backend tự escape search trước khi tạo regex
          ...(name ? { search: name } : {}),
          ...(category ? { category } : {}),
          ...(status ? { isActive: status === "active" } : {}),
          ...(stock ? { stockStatus: stock } : {}),
          sort: "-createdAt",
        },
        headers,
        nextOption: {
          next: { tags: ["list-products"] },
        },
      }),
      sendRequest<IBackendRes<CategoryListResponse>>({
        url: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/category`,
        method: "GET",
        queryParams: { pageSize: 100 },
        headers,
        nextOption: {
          next: { tags: ["list-categories"] },
        },
      }),
    ]);

    productResponse = prodRes;
    categoryResponse = catRes;
  } catch (error) {
    requestError =
      error instanceof Error
        ? error.message
        : "Đã xảy ra lỗi khi kết nối với máy chủ.";
  }

  const categories = categoryResponse?.data?.results ?? [];

  if (requestError) {
    return (
      <ProductTable
        products={[]}
        categories={categories}
        error={requestError}
      />
    );
  }

  if (!productResponse?.data?.results || !productResponse.data.meta) {
    const responseError = Array.isArray(productResponse?.error)
      ? productResponse.error.join(", ")
      : productResponse?.error;
    return (
      <ProductTable
        products={[]}
        categories={categories}
        error={
          responseError ||
          productResponse?.message ||
          "Không thể tải danh sách sản phẩm từ hệ thống."
        }
      />
    );
  }

  return (
    <ProductTable
      products={productResponse.data.results}
      categories={categories}
      meta={productResponse.data.meta}
    />
  );
};

// Thẻ thống kê tự tải dữ liệu riêng nên không phụ thuộc các nhánh lỗi của bảng
const ManageProductPage = (props: IProps) => (
  <div>
    <ProductStats />
    <ProductContent {...props} />
  </div>
);

export default ManageProductPage;
