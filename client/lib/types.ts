export type Customer = { id: string; name: string; phone: string };

export type Status = "quoted" | "scheduled" | "done";

export const STATUS_LABELS: Record<Status, string> = {
  quoted: "Quoted",
  scheduled: "Scheduled",
  done: "Done",
};

export type Job = {
  id: string;
  title: string;
  address: string;
  status: Status;
  price: number | null;
  imageUrl: string | null;
  customer: Customer | null;
};

export function formatPrice(price: number | null) {
  if (price === null) return "No price yet";
  return price.toLocaleString("en-US", { style: "currency", currency: "USD" });
}
