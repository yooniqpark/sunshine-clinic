import CorePage from "@yooniqpark/clinic-core/admin/events/[id]/page";
import { withAdminPage } from "@/lib/admin-guard.server";
export default withAdminPage(CorePage);
