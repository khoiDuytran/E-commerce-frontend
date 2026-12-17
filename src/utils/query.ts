// Tiện ích dựng query cho API list của backend từ giá trị trên URL

/** Escape ký tự đặc biệt khi đưa chuỗi người dùng gõ vào regex `/.../i` của aqp */
export const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** Lấy giá trị từ URL nếu nằm trong danh sách cho phép, ngược lại trả undefined */
export const pickParam = <T extends string>(
  value: unknown,
  allowed: readonly T[],
): T | undefined =>
  typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;

// Cửa hàng hoạt động ở Việt Nam: một ngày lọc tính theo giờ Việt Nam
const STORE_UTC_OFFSET = "+07:00";
const DAY_MS = 24 * 60 * 60 * 1000;

/** Nhận ngày dạng YYYY-MM-DD có thật (loại 2026-02-31), sai thì trả undefined */
export const parseDateParam = (value: unknown): string | undefined => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? value
    : undefined;
};

/** Thời điểm bắt đầu một ngày theo giờ cửa hàng, dạng ISO cho backend */
export const startOfStoreDay = (day: string) =>
  new Date(`${day}T00:00:00${STORE_UTC_OFFSET}`).toISOString();

/** Thời điểm bắt đầu ngày kế tiếp, dùng làm cận trên không tính */
export const startOfNextStoreDay = (day: string) =>
  new Date(
    new Date(`${day}T00:00:00${STORE_UTC_OFFSET}`).getTime() + DAY_MS,
  ).toISOString();
