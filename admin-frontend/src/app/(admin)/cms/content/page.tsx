import { GenericResourceView } from "@/views/AdminCommerce/GenericResourceView";

export default function ContentPage() {
  return (
    <GenericResourceView
      resource="content-pages"
      title="Content Pages"
      description="Create policies, FAQs and editable website content."
      fields={[
        { key: "title", label: "Title", required: true },
        { key: "slug", label: "Slug" },
        { key: "content", label: "Content", type: "html", required: true },
        { key: "status", label: "Status", type: "select", options: ["draft", "published", "archived"] },
        { key: "metaTitle", label: "Meta title" },
        { key: "metaDescription", label: "Meta description", type: "textarea" }
      ]}
      tableFields={[
        { key: "title", label: "Title" },
        { key: "slug", label: "Slug" },
        { key: "status", label: "Status" },
        { key: "metaTitle", label: "Meta title" }
      ]}
    />
  );
}
