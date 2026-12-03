import { GenericResourceView } from "@/views/AdminCommerce/GenericResourceView";

export default function MessageTemplatesPage() {
  return (
    <GenericResourceView
      resource="notification-templates"
      title="Message Templates"
      description="Manage event-based templates for email, SMS, WhatsApp and push in one place."
      fields={[
        { key: "eventKey", label: "Event key", required: true },
        { key: "channelType", label: "Channel", type: "select", options: ["email", "sms", "whatsapp", "push"] },
        { key: "name", label: "Template name", required: true },
        { key: "subject", label: "Subject (email only)" },
        { key: "body", label: "Message body", type: "textarea", required: true },
        { key: "providerTemplateId", label: "Provider template ID" },
        { key: "channelConfig", label: "Channel configuration (JSON)", type: "textarea" },
        { key: "isActive", label: "Active", type: "checkbox" }
      ]}
    />
  );
}
