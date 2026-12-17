// Khoảng ngày cho RangePicker của bộ lọc admin, đọc/ghi qua URL dạng YYYY-MM-DD.
// Trang server đổi ngày sang mốc giờ Việt Nam bằng startOfStoreDay/startOfNextStoreDay.
import dayjs, { type Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

// Cần cho dayjs(value, format, true) kiểm tra đúng định dạng ngày trên URL
dayjs.extend(customParseFormat);

export const DATE_PARAM_FORMAT = "YYYY-MM-DD";

export type DateRange = [Dayjs | null, Dayjs | null] | null;

const parseDay = (value: string | null) => {
  const day = value ? dayjs(value, DATE_PARAM_FORMAT, true) : null;
  return day?.isValid() ? day : null;
};

/** Khoảng ngày từ tham số from/to trên URL; bỏ qua giá trị sai định dạng */
export const toDateRange = (
  from: string | null,
  to: string | null,
): DateRange => {
  const start = parseDay(from);
  const end = parseDay(to);
  return start || end ? [start, end] : null;
};

/** Tham số from/to để ghi lên URL, null nghĩa là xoá khỏi URL */
export const toDateParams = (range: DateRange) => ({
  from: range?.[0]?.format(DATE_PARAM_FORMAT) ?? null,
  to: range?.[1]?.format(DATE_PARAM_FORMAT) ?? null,
});

/** Không cho chọn ngày trong tương lai */
export const isFutureDay = (day: Dayjs) => day.isAfter(dayjs(), "day");
