import { AppUsers } from "@/views/AppUsers";

export default function CustomersPage() {
  return (
    <AppUsers
      title="Customers"
      description="Manage customer accounts from the ecommerce app and view their activity."
      addButtonLabel="New customer"
    />
  );
}
