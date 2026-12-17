import { auth } from "@/auth";
import { getAuthHeader } from "@/utils/session";
import { UserStats } from "@/components/admin/resource.stats";
import UserTable from "@/components/admin/user.table";
import { sendRequest } from "@/utils/api";
import { toErrorText } from "@/utils/store";

interface IProps {
  params: { id: string };
  searchParams: Promise<{
    current?: string;
    pageSize?: string;
    search?: string;
    role?: string;
    status?: string;
  }>;
}

const toPositiveInt = (value: string | undefined, fallback: number) =>
  value && Number.isInteger(Number(value)) && Number(value) > 0
    ? Number(value)
    : fallback;

// Chỉ nhận giá trị hợp lệ để chuỗi lạ từ URL không đi vào query của backend
const ROLES = ["ADMIN", "USER"];
const STATUSES = ["active", "inactive", "disabled"];
const pick = (value: string | undefined, allowed: string[]) =>
  value && allowed.includes(value) ? value : undefined;

const ManageUserPage = async (props: IProps) => {
  const searchParams = await props.searchParams;

  const current = toPositiveInt(searchParams.current, 1);
  const pageSize = toPositiveInt(searchParams.pageSize, 10);
  const search =
    typeof searchParams.search === "string" ? searchParams.search.trim() : "";
  const role = pick(searchParams.role, ROLES);
  const status = pick(searchParams.status, STATUSES);
  const [authHeader, session] = await Promise.all([getAuthHeader(), auth()]);

  let res: IBackendRes<{ results: IUserRecord[]; meta: IPageMeta }> | undefined;
  let error: string | undefined;
  try {
    res = await sendRequest<
      IBackendRes<{ results: IUserRecord[]; meta: IPageMeta }>
    >({
      url: `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users`,
      method: "GET",
      queryParams: {
        current,
        pageSize,
        // Backend tự escape search và tìm trong cả tên lẫn email
        ...(search ? { search } : {}),
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
      },
      headers: authHeader,
      nextOption: {
        next: { tags: ["list-users"] },
      },
    });
    if (!res?.data?.results) {
      error = toErrorText(res?.message, "Yêu cầu tải người dùng thất bại.");
    }
  } catch {
    error = "Không kết nối được máy chủ. Vui lòng kiểm tra backend đang chạy.";
  }

  return (
    <div>
      <UserStats />
      <UserTable
        users={res?.data?.results ?? []}
        meta={res?.data?.meta ?? { current, pageSize, pages: 0, total: 0 }}
        currentUserId={session?.user?._id}
        error={error}
      />
    </div>
  );
};

export default ManageUserPage;
