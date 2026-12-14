import { describe, it, expect } from "vitest";
import {
  createEmptyCart,
  addItem,
  updateQuantity,
  removeItem,
  recalculateCart,
  validateAddress,
  validatePayment,
  generateOrderSummary,
} from "../shared/utils/cartEngine";

describe("Cart Engine", () => {
  it("creates empty cart", () => {
    const cart = createEmptyCart();
    expect(cart.items).toHaveLength(0);
    expect(cart.total).toBe(0);
  });

  it("adds item and recalculates", () => {
    let cart = createEmptyCart();
    cart = addItem(cart, {
      productId: "p1",
      slug: "test",
      title: "Test Product",
      imageUrl: "/img.jpg",
      unitPrice: 49.99,
      quantity: 2,
      maxQuantity: 10
    });
    expect(cart.items).toHaveLength(1);
    expect(cart.subtotal).toBe(99.98);
  });

  it("updates quantity", () => {
    let cart = createEmptyCart();
    cart = addItem(cart, {
      productId: "p1", slug: "t", title: "T", imageUrl: "", unitPrice: 10, quantity: 1, maxQuantity: 5
    });
    cart = updateQuantity(cart, "p1", 3);
    expect(cart.items[0].quantity).toBe(3);
    expect(cart.subtotal).toBe(30);
  });

  it("removes item", () => {
    let cart = createEmptyCart();
    cart = addItem(cart, {
      productId: "p1", slug: "t", title: "T", imageUrl: "", unitPrice: 10, quantity: 1, maxQuantity: 5
    });
    cart = removeItem(cart, "p1");
    expect(cart.items).toHaveLength(0);
  });

  it("validates address", () => {
    const errors = validateAddress({
      fullName: "John Doe",
      email: "john@example.com",
      phone: "1234567890",
      line1: "123 Main St",
      city: "Austin",
      state: "TX",
      postalCode: "78701",
      country: "US"
    });
    expect(errors).toHaveLength(0);
  });

  it("rejects invalid email", () => {
    const errors = validateAddress({
      fullName: "J",
      email: "bad",
      phone: "123",
      line1: "",
      city: "",
      state: "",
      postalCode: "",
      country: ""
    });
    expect(errors.length).toBeGreaterThan(0);
  });

  it("caps quantities at maxQuantity and treats distinct variants separately", () => {
    let cart = createEmptyCart();
    cart = addItem(cart, {
      productId: "shirt",
      slug: "shirt",
      title: "Cotton Tee",
      imageUrl: "",
      unitPrice: 25,
      quantity: 2,
      variant: { size: "M", color: "Navy" },
      maxQuantity: 3
    });
    cart = addItem(cart, {
      productId: "shirt",
      slug: "shirt",
      title: "Cotton Tee",
      imageUrl: "",
      unitPrice: 25,
      quantity: 5,
      variant: { size: "M", color: "Navy" },
      maxQuantity: 3
    });
    cart = addItem(cart, {
      productId: "shirt",
      slug: "shirt",
      title: "Cotton Tee",
      imageUrl: "",
      unitPrice: 25,
      quantity: 1,
      variant: { size: "L", color: "Navy" },
      maxQuantity: 3
    });

    expect(cart.items).toHaveLength(2);
    expect(cart.items[0].quantity).toBe(3);
    expect(cart.items[1].quantity).toBe(1);

    // Setting quantity to 0 removes only that variant
    cart = updateQuantity(cart, "shirt", 0, { size: "L", color: "Navy" });
    expect(cart.items).toHaveLength(1);
  });

  it("waives shipping above freeShippingThreshold and caps coupon discounts at subtotal", () => {
    let cart = createEmptyCart();
    cart = addItem(cart, {
      productId: "headphones",
      slug: "headphones",
      title: "Studio Headphones",
      imageUrl: "",
      unitPrice: 50,
      quantity: 1,
      maxQuantity: 5
    });
    expect(cart.shippingCost).toBe(5.99);
    expect(cart.freeShippingProgress).toBeLessThan(100);

    // Exceed free shipping threshold ($75)
    cart = updateQuantity(cart, "headphones", 2);
    expect(cart.shippingCost).toBe(0);
    expect(cart.freeShippingProgress).toBe(100);

    // Over-discount capped to subtotal, dropping below threshold re-applies shipping
    const discounted = recalculateCart(cart, 500);
    expect(discounted.discountAmount).toBe(100);
    expect(discounted.taxAmount).toBe(0);
    expect(discounted.shippingCost).toBe(5.99);
  });

  it("validates payment methods and builds order summary payload", () => {
    expect(validatePayment({ type: "card" })).toEqual([
      "Card details incomplete",
      "Card expiry is required"
    ]);
    expect(validatePayment({ type: "card", last4: "4242", brand: "Visa", expiry: "12/28" })).toHaveLength(0);
    expect(validatePayment({ type: "paypal" })).toHaveLength(0);

    let cart = createEmptyCart();
    cart = addItem(cart, {
      productId: "p1",
      slug: "p1",
      title: "Mechanical Switch Set",
      imageUrl: "",
      unitPrice: 40,
      quantity: 2,
      maxQuantity: 10
    });
    const summary = generateOrderSummary(
      cart,
      {
        fullName: "Jane Doe",
        email: "jane@example.com",
        phone: "4155550199",
        line1: "500 Howard St",
        city: "San Francisco",
        state: "CA",
        postalCode: "94105",
        country: "US"
      },
      { type: "card", last4: "4242", brand: "Visa", expiry: "12/28" }
    );
    expect(summary.total).toBe(cart.total);
    expect((summary.items as Array<{ lineTotal: number }>)[0].lineTotal).toBe(80);
  });
});
