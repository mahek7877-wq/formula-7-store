/** Sample data for the admin "demo preview" (local dev without Supabase only). */
import type { Order, SupportTicket } from "@/types/store";

const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const DEMO_ORDERS: Order[] = [
  {
    id: "d1", order_number: "F7-261213-48213", customer_name: "Rahul Sharma", phone: "9876543210", email: "rahul@example.com",
    address: "Flat 302, Shanti Heights, Baner Road", city: "Pune", state: "Maharashtra", pincode: "411045",
    items: [{ product_id: "stamina-prash-125gm", name: "Stamina Prash 125GM", price: 1499, qty: 1 }, { product_id: "shilajit-resin", name: "Shilajit Resin Formula 7", price: 999, qty: 1 }],
    subtotal: 2498, shipping: 0, total: 2498, payment_status: "paid", status: "new", razorpay_order_id: "order_DEMO1", razorpay_payment_id: "pay_DEMO1a2b3c",
    courier_name: "", tracking_number: "", tracking_url: "", admin_notes: "", paid_at: ago(2), created_at: ago(2), updated_at: ago(2),
  },
  {
    id: "d2", order_number: "F7-261212-10577", customer_name: "Imran Khan", phone: "9123456780", email: "imran@example.com",
    address: "12 MG Road, Near City Mall", city: "Indore", state: "Madhya Pradesh", pincode: "452001",
    items: [{ product_id: "joint-pain-massage-oil", name: "Joint Pain Massage Oil", price: 465, qty: 1 }],
    subtotal: 465, shipping: 60, total: 525, payment_status: "unverified", status: "packed", razorpay_order_id: null, razorpay_payment_id: "pay_DEMO4d5e6f",
    courier_name: "", tracking_number: "", tracking_url: "", admin_notes: "Customer asked for evening delivery", paid_at: ago(26), created_at: ago(26), updated_at: ago(20),
  },
  {
    id: "d3", order_number: "F7-261210-77310", customer_name: "Suresh Patil", phone: "9988776655", email: "suresh@example.com",
    address: "House 5, Shivaji Nagar", city: "Nashik", state: "Maharashtra", pincode: "422001",
    items: [{ product_id: "power-plus-capsules", name: "Power Plus Capsules", price: 899, qty: 2 }],
    subtotal: 1798, shipping: 0, total: 1798, payment_status: "paid", status: "shipped", razorpay_order_id: "order_DEMO3", razorpay_payment_id: "pay_DEMO7g8h9i",
    courier_name: "Delhivery", tracking_number: "1234567890123", tracking_url: "https://www.delhivery.com/track/package/1234567890123", admin_notes: "", paid_at: ago(72), created_at: ago(72), updated_at: ago(30),
  },
  {
    id: "d4", order_number: "F7-261213-90021", customer_name: "Vikas", phone: "9000011111", email: "vikas@example.com",
    address: "Sector 21", city: "Noida", state: "Uttar Pradesh", pincode: "201301",
    items: [{ product_id: "men-powerup-manual-pump", name: "Men Powerup Manual Pump", price: 1250, qty: 1 }],
    subtotal: 1250, shipping: 0, total: 1250, payment_status: "pending", status: "new", razorpay_order_id: null, razorpay_payment_id: null,
    courier_name: "", tracking_number: "", tracking_url: "", admin_notes: "", paid_at: null, created_at: ago(5), updated_at: ago(5),
  },
];

export const DEMO_TICKETS: SupportTicket[] = [
  { id: "t1", name: "Amit", phone: "9876500000", topic: "Product Guidance", message: "Which product is better for daily stamina — Prash or Shilajit?", preferred_time: "Evening (4–8pm)", order_number: "", status: "open", internal_notes: "", created_at: ago(1), resolved_at: null },
  { id: "t2", name: "Deepak", phone: "9811122233", topic: "Order / Delivery Help", message: "When will my order ship?", preferred_time: "Anytime", order_number: "F7-261212-10577", status: "resolved", internal_notes: "Shared tracking on WhatsApp", created_at: ago(30), resolved_at: ago(28) },
];
