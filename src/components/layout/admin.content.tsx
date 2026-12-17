"use client";

import { Layout } from "antd";

const AdminContent = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  const { Content } = Layout;

  return (
    // Màn hình nhỏ dùng khoảng đệm hẹp hơn để nội dung còn đủ chỗ
    <Content className="mx-2 mt-3 sm:mx-4 sm:mt-6">
      <div className="min-h-96 rounded-lg bg-gray-100 p-3 sm:p-6">{children}</div>
    </Content>
  );
};

export default AdminContent;
