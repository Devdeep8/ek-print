import { GenericResourceView } from "@/views/AdminCommerce/GenericResourceView";

export default function BannersPage() {
  return (
    <GenericResourceView
      resource="banners"
      title="Banners"
      description="Manage homepage and campaign promotional banners."
      fields={[
        { key: "title", label: "Title", required: true },
        { key: "subtitle", label: "Subtitle" },
        { key: "content", label: "Content", type: "html" },
        { key: "imageUrl", label: "Desktop banner image", required: true },
        { key: "mobileImageUrl", label: "Mobile banner image" },
        { key: "linkUrl", label: "Link URL" },
        { key: "placement", label: "Placement", type: "select", options: ["home", "category", "checkout", "popup"] },
        { key: "sortOrder", label: "Sort order", type: "number" },
        { key: "isActive", label: "Active", type: "checkbox", defaultValue: true },
        { key: "startsAt", label: "Starts at" },
        { key: "endsAt", label: "Ends at" }
      ]}
      tableFields={[
        { key: "title", label: "Title" },
        { key: "subtitle", label: "Subtitle" },
        { key: "placement", label: "Placement" },
        { key: "isActive", label: "Active", type: "checkbox" },
        { key: "sortOrder", label: "Sort order", type: "number" }
      ]}
      stagedImages={[
        { key: "imageUrl", label: "Desktop banner image", required: true },
        { key: "mobileImageUrl", label: "Mobile banner image" }
      ]}
    />
  );
}
