export interface Order {
  id: number;
  user_id: number;
  address_id: number;
  order_number: string;
  total_amount: number;
  discount_amount: number;
  shipping_cost: number;
  coupon_code: string | null;
  payment_method: string;
  order_status: string;
  created_at: string;
  items?: OrderItem[];
  first_name?: string;
  last_name?: string;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
  product_name: string;
  thumbnail: string | null;
}

export interface CartItem {
  id: number;
  product_id: number;
  variant_id: number | null;
  quantity: number;
  product_name: string;
  price: number;
  sale_price: number | null;
  thumbnail: string | null;
  effective_price?: number;
}

export interface Address {
  id: number;
  full_name: string;
  mobile: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  is_default: number;
}
