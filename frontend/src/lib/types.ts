export type Image = { id: number; url: string }
export type VariantStock = { size: string; stock: number }

export type Product = {
  id: number
  slug: string
  code: string
  name: string
  raga: string
  category_id: string
  mood: string
  price: number
  mrp: number | null
  tag: string
  swatch: string
  images: Image[]
  variants: VariantStock[]
  total_stock: number
  color: string
  material: string
  work: string
  pattern: string
  occasions: string[]
  created_at: string
}

export type ProductDetail = Product & { raga_note: string; details: string[]; care: string }
export type AdminProduct = ProductDetail & { active: boolean; sort: number }

export type Category = { id: string; name: string; sort: number; active: boolean }
export type AdminCategory = Category & { products: number }

export type User = { id: number; phone: string; name: string; email: string; is_admin: boolean }

export type Address = {
  id?: number
  name: string
  phone: string
  line1: string
  line2: string
  city: string
  state: string
  pincode: string
}

export type OrderStatus = "placed" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled"

export type OrderItem = {
  product_id: number | null
  name: string
  raga: string
  image: string
  size: string | null
  qty: number
  price: number
}

export type OrderSummary = {
  id: number
  order_no: string
  status: OrderStatus
  total: number
  created_at: string
  items: OrderItem[]
  item_count: number
}

export type AdminOrderRow = OrderSummary & {
  customer_name: string
  address: Address
  phone: string
  payment_method: string
  payment_status: string
  payment_ref?: string
}

export type OrderDetail = AdminOrderRow & {
  email: string
  address: Address
  subtotal: number
  shipping: number
  courier: string
  tracking_id: string
  note: string
  events: { status: OrderStatus; note: string; created_at: string }[]
}

export type Notice = {
  kind: "accepted" | "shipped" | "delivered" | "new_order"
  channel: "whatsapp" | "email"
  status: "sending" | "sent" | "tap" | "logged" | "skipped" | "failed"
  detail: string
  created_at: string
}

export type AdminOrderDetail = OrderDetail & { notifications: Notice[] }

export type Courier = { name: string; track_url: string }

export type DispatchResult = { order_id: number; order_no: string; ok: boolean; error: string; whatsapp_link: string }

export type ContactDetails = {
  contact_phone: string
  contact_whatsapp: string
  contact_email: string
  contact_address: string
  contact_hours: string
  instagram_url: string
  facebook_url: string
  youtube_url: string
}

export type StoreSettings = ContactDetails & { free_ship_above: number; ship_fee: number; low_stock_at?: number; couriers?: Courier[]; brand_theme?: "plum" | "cocoa"; upi_id?: string; upi_name?: string; online_payments?: "" | "razorpay" | "demo"; home_picks?: Partial<HomePicks> }

export type HomePicks = {
  just_in: (number | null)[]; edit: (number | null)[]; band: (number | null)[]; band_category: string; moods: Record<string, number>
  hero_image: string; hero_inset_image: string; hero_piece: number | null; feature_image: string; feature_piece: number | null
  text: Record<string, string>
}

export type Review = { id: number; rating: number; comment: string; name: string; city: string; created_at: string }
export type ReviewWithProduct = Review & { product: { name: string; slug: string; image: string } }
export type ReviewList<R = Review> = { average: number; count: number; reviews: R[] }
export type MyReview = { product_id: number; rating: number; comment: string }
export type AdminReview = ReviewWithProduct & { phone: string }
