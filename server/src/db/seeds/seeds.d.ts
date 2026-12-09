import type { Product, ProductReview } from '../../../shared/types/product';
import type { Order } from '../../../shared/types/order';

declare module './productsSeedData.js' {
  export const MASSIVE_PRODUCTS_DATA: Product[];
}

declare module './ordersSeedData.js' {
  export const MASSIVE_ORDERS_DATA: Order[];
}

declare module './reviewsSeedData.js' {
  export const MASSIVE_REVIEWS_DATA: ProductReview[];
}
