/** Row shapes mirror the Supabase tables (snake_case) so no mapping is needed. */

export const CATEGORIES = ["All", "Stamina & Vitality", "Herbal Oils", "Wellness Devices", "Joint Care"] as const;
export type CategoryFilter = (typeof CATEGORIES)[number];

export interface Product {
  id: string;
  name: string;
  price: number;
  mrp: number | null;
  badge: string;
  hindi_tagline: string;
  category: string;
  short_description: string;
  description: string;
  ingredients: string[];
  how_to_use: string;
  net_quantity: string;
  images: string[];
  is_active: boolean;
  in_stock: boolean;
  featured: boolean;
  sort_order: number;
}

export interface HeroStat {
  value: string;
  label: string;
}

export interface VideoItem {
  title: string;
  /** YouTube link (watch / shorts / youtu.be) or an uploaded video file URL */
  url: string;
  kind: "youtube" | "file";
  /** Optional cover image for uploaded videos */
  poster: string;
}

export interface AboutBlock {
  emoji: string;
  title: string;
  intro: string;
  points: string[];
  outro: string;
}

export interface StoreSettings {
  id: number;
  store_name: string;
  razorpay_key_id: string;
  free_shipping_threshold: number;
  shipping_fee: number;
  delivery_estimate: string;
  whatsapp_primary: string;
  whatsapp_secondary: string;
  phone_primary: string;
  phone_secondary: string;
  support_email: string;
  store_address: string;
  gstin: string;
  label_sender_name: string;
  label_contents_text: string;
  primary_color: string;
  accent_color: string;
  background_color: string;
  text_color: string;
  logo_url: string;
  announcement_text: string;
  announcement_bg: string;
  announcement_fg: string;
  hero_badge: string;
  hero_headline: string;
  hero_highlight: string;
  hero_subheadline: string;
  hero_image_url: string;
  hero_stats: HeroStat[];
  hero_enabled: boolean;
  // Big promo banner + ticker
  banner_enabled: boolean;
  banner_image_url: string;
  banner_mobile_image_url: string;
  banner_link: string;
  ticker_items: string[];
  // Awareness videos + description
  videos_title: string;
  videos: VideoItem[];
  about_blocks: AboutBlock[];
  policy_privacy: string;
  policy_terms: string;
  policy_refund: string;
  footer_disclaimer: string;
}

export type CertSection = "guarantee" | "certified";

export interface Certification {
  id: string;
  title: string;
  description: string;
  icon: string;
  image_url: string;
  /** Certificate file (PDF or image). Clicking the badge opens it. */
  pdf_url: string;
  section: CertSection;
  sort_order: number;
  is_active: boolean;
}

export interface OrderItem {
  product_id: string;
  name: string;
  price: number;
  qty: number;
}

export type PaymentStatus = "pending" | "unverified" | "paid" | "failed" | "refunded";
export type OrderStatus = "new" | "packed" | "shipped" | "delivered" | "cancelled";

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  payment_status: PaymentStatus;
  status: OrderStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  courier_name: string;
  tracking_number: string;
  tracking_url: string;
  admin_notes: string;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupportTicket {
  id: string;
  name: string;
  phone: string;
  topic: string;
  message: string;
  preferred_time: string;
  order_number: string;
  status: "open" | "resolved";
  internal_notes: string;
  created_at: string;
  resolved_at: string | null;
}

export interface TrackResult {
  order_number: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  courier_name: string;
  tracking_number: string;
  tracking_url: string;
  item_count: number;
  total: number;
  created_at: string;
  updated_at: string;
}

export const ORDER_STEPS: { key: OrderStatus; label: string }[] = [
  { key: "new", label: "Order Placed" },
  { key: "packed", label: "Packed Discreetly" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];
