import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import AdminHeader from "@/components/layout/AdminHeader";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/sign-in");

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar — receives { username, role } derived from BetterAuth user */}
      <Sidebar
        user={{
          username: session.user.name ?? session.user.email,
          role: session.user.role,
        }}
      />

      {/* Main content area */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <AdminHeader
          username={session.user.name ?? session.user.email}
          role={session.user.role}
        />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
