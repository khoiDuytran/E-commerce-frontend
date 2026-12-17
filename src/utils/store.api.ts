import { sendRequest } from "./api";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

interface IListResult<T> {
  results: T[];
  meta?: IPageMeta;
  failed: boolean;
}

// Catalog được cache ở Data Cache của Next để mỗi lượt xem không phải gọi backend.
// Admin sửa dữ liệu thì action gọi updateTag với cùng tag nên cửa hàng cập nhật ngay.
// Tồn kho thay đổi do khách đặt hàng không xoá cache, nên có thể lệch tối đa
// CATALOG_REVALIDATE giây; backend vẫn kiểm tra lại tồn kho khi tạo đơn.
// Next chỉ cache response 200, nên lúc backend lỗi sẽ không bị cache.
const CATALOG_REVALIDATE = 60;

const catalogCache = (tags: string[]) => ({
  next: { revalidate: CATALOG_REVALIDATE, tags },
});

// Backend lỗi thì trang vẫn hiển thị được
const fetchList = async <T>(
  path: string,
  queryParams: object,
  tags: string[],
): Promise<IListResult<T>> => {
  try {
    const res = await sendRequest<
      IBackendRes<{ results: T[]; meta: IPageMeta }>
    >({
      url: `${BACKEND_URL}/api/${path}`,
      method: "GET",
      queryParams,
      nextOption: catalogCache(tags),
    });
    if (!res?.data?.results) return { results: [], failed: true };
    return { results: res.data.results, meta: res.data.meta, failed: false };
  } catch {
    return { results: [], failed: true };
  }
};

// Sản phẩm populate category nên cũng phải làm mới khi danh mục đổi
const PRODUCT_TAGS = ["list-products", "list-categories"];

export const getStoreProducts = (query: object) =>
  fetchList<IStoreProduct>(
    "product",
    { isActive: true, ...query },
    PRODUCT_TAGS,
  );

export const getStoreProductBySlug = async (slug: string) => {
  const { results } = await fetchList<IStoreProduct>(
    "product",
    {
      isActive: true,
      slug,
      pageSize: 1,
    },
    PRODUCT_TAGS,
  );
  return results[0] ?? null;
};

export const getStoreVariants = async (productId: string) => {
  const { results } = await fetchList<IStoreVariant>(
    "product-variants",
    { isActive: true, product: productId, pageSize: 100 },
    [`product-variants-${productId}`],
  );
  return results;
};

export const getStoreCategories = async () => {
  const { results } = await fetchList<IStoreCategory>(
    "category",
    { isActive: true, pageSize: 100 },
    ["list-categories"],
  );
  return results;
};

// Banner trang chủ; backend lỗi thì trả rỗng để trang chủ dùng ảnh mặc định
export const getStoreBanners = async (): Promise<IStoreBanner[]> => {
  try {
    const res = await sendRequest<IBackendRes<IStoreBanner[]>>({
      url: `${BACKEND_URL}/api/banner/active`,
      method: "GET",
      nextOption: catalogCache(["list-banners"]),
    });
    return Array.isArray(res?.data) ? res.data : [];
  } catch {
    return [];
  }
};
