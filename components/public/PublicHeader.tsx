import { getSession } from "@/lib/auth";
import SiteNav from "@/components/public/SiteNav";

export default async function PublicHeader() {
  const session = await getSession().catch(() => null);
  return <SiteNav signedIn={!!session?.user} />;
}
