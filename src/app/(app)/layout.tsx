import { Shell } from "@/components/Shell";
import { requirePageSession } from "@/lib/server/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requirePageSession();
  return <Shell userName={session.name}>{children}</Shell>;
}
