import LegalDoc from "../../components/legal/legal-doc";
import { legalNoticeDoc } from "../../lib/legal-docs";

export const metadata = {
  title: legalNoticeDoc.metaTitle,
  description: legalNoticeDoc.metaDescription,
};

export default function LegalNoticePage() {
  return <LegalDoc doc={legalNoticeDoc} />;
}
