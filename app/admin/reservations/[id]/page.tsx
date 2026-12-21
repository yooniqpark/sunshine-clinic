import CorePage from "@yooniqpark/clinic-core/admin/reservations/[id]/page";
import { withAdminPage } from "@/lib/admin-guard.server";
export default withAdminPage(CorePage);
