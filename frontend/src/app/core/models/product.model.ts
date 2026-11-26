export interface Product {
  id: number;
  category_id: number;
  brand_id: number;
  product_name: string;
  sku: string;
  description: string;
  short_description: string;
  product_type?: 'garment' | 'cosmetic' | string;
  price: number;
  sale_price: number | null;
  stock: number;
  thumbnail: string | null;
  is_featured?: number | boolean;
  status: string;
  category_name?: string;
  brand_name?: string;
  avg_rating?: number;
  review_count?: number;
  images?: ProductImage[];
  variants?: ProductVariant[];
}

export interface Brand {
  id: number;
  brand_name: string;
  logo?: string | null;
  status?: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  size: string;
  color: string;
  stock: number;
}

export interface Category {
  id: number;
  category_name: string;
  category_slug: string;
  category_image: string | null;
  department?: 'garment' | 'cosmetic';
  status: number;
}

export interface Banner {
  id: number;
  title: string;
  subtitle: string;
  image_url: string | null;
  link_url: string;
  banner_type: string;
}
