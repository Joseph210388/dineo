import LegalDoc from "../../components/legal/legal-doc";
import { cookiesDoc } from "../../lib/legal-docs";

export const metadata = {
  title: cookiesDoc.metaTitle,
  description: cookiesDoc.metaDescription,
};

export default function CookiesPage() {
  return <LegalDoc doc={cookiesDoc} />;
}
