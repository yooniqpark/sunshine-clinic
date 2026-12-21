import CorePage from "@yooniqpark/clinic-core/admin/reservations/page";
import { withAdminPage } from "@/lib/admin-guard.server";
export default withAdminPage(CorePage);
export const dynamic = "force-dynamic";
