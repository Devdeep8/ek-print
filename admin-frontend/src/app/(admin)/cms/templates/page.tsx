import { GenericResourceView } from "@/views/AdminCommerce/GenericResourceView";

export default function MessageTemplatesPage() {
  return (
    <GenericResourceView
      resource="notification-templates"
      title="Message Templates"
      description="Manage event-based templates for email, SMS, WhatsApp and push in one place."
      filterParam="channelType"
      filterTabs={[
        { label: "Email", value: "email" },
        { label: "SMS", value: "sms" },
        { label: "WhatsApp", value: "whatsapp" },
        { label: "Push", value: "push" },
        { label: "All channels", value: "" }
      ]}
      fields={[
        { key: "eventKey", label: "Event key", required: true },
        { key: "channelType", label: "Channel", type: "select", options: ["email", "sms", "whatsapp", "push"], defaultValue: "email" },
        { key: "name", label: "Template name", required: true },
        { key: "subject", label: "Subject", visibleWhen: { field: "channelType", value: "email" } },
        {
          key: "body",
          label: "Content",
          type: "html",
          required: true,
          defaultValue: "",
          visibleWhen: { field: "channelType", value: "email" }
        },
        {
          key: "body",
          label: "Message body",
          type: "textarea",
          required: true,
          visibleWhen: { field: "channelType", value: "sms" }
        },
        {
          key: "body",
          label: "Message body",
          type: "textarea",
          required: true,
          visibleWhen: { field: "channelType", value: "whatsapp" }
        },
        {
          key: "body",
          label: "Message body",
          type: "textarea",
          required: true,
          visibleWhen: { field: "channelType", value: "push" }
        },
        { key: "providerTemplateId", label: "Provider template ID" },
        { key: "channelConfig", label: "Channel configuration (JSON)", type: "textarea" },
        { key: "isActive", label: "Active", type: "checkbox", defaultValue: true }
      ]}
      tableFields={[
        { key: "eventKey", label: "Event key" },
        { key: "channelType", label: "Channel" },
        { key: "name", label: "Template name" },
        { key: "subject", label: "Subject" },
        { key: "body", label: "Message body", type: "html" }
      ]}
    />
  );
}
