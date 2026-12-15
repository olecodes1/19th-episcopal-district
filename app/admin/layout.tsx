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

  // New sign-ups have no app_users record yet — block them until an admin provisions them.
  if (session.user.role === "pending") {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
        <div className="card max-w-md p-8 text-center space-y-3">
          <h1 className="text-xl font-bold text-gray-800">Account pending approval</h1>
          <p className="text-sm text-gray-500">
            Your account has been created. An administrator must assign your role and
            conference before you can use the portal.
          </p>
          <p className="text-xs text-gray-400">{session.user.email}</p>
        </div>
      </main>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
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
