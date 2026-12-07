# What changed in this version

This is the same FreshCart app, rebuilt on the stack the assignment asks for.
Nothing was redesigned: every page, route, class name and behaviour is the same
as before. Only the internals changed.

## 1. TypeScript

- Every source file is now TypeScript: `.tsx` for components, `.ts` for helpers.
- `tsconfig.json` with `strict: true`, and `npm run build` now type-checks before
  it bundles (`tsc --noEmit && vite build`). `npm run typecheck` runs the check alone.
- Shared API models live in `src/lib/types.ts` (Product, Cart, Order, Address, User...),
  so a wrong field name is a compile error instead of a blank page.

## 2. Forms: React Hook Form + Zod

Every form now uses `useForm` with a `zodResolver`, and the rules live in one place,
`src/lib/validation.ts`:

| Page | File |
| --- | --- |
| Login | `src/pages/Login.tsx` |
| Register | `src/pages/Register.tsx` |
| Forgot password (3 steps) | `src/pages/ForgotPassword.tsx` |
| Change password | `src/pages/ChangePassword.tsx` |
| Checkout address | `src/pages/Checkout.tsx` |
| Profile details + add address | `src/pages/Profile.tsx` |
| Contact | `src/pages/Contact.tsx` |
| Product review | `src/pages/ProductDetails.tsx` |
| Coupon code | `src/pages/Cart.tsx` |
| Product filters | `src/pages/Products.tsx` |
| Header and drawer search | `src/components/Header.tsx`, `src/components/Drawer.tsx` |
| Newsletter | `src/components/Newsletter.tsx` |

No form keeps its fields in `useState` any more. Rules include: valid email,
password of at least 8 characters with a letter, a number and a symbol, matching
confirmation fields, an Egyptian mobile number (the API only accepts those),
required address fields, a review of at least a few words and a rating of 1 to 5.
Every field shows its message under the input instead of relying on HTML `required`.

## 3. Server state: TanStack Query

- `src/main.tsx` creates one `QueryClient` and wraps the app in `QueryClientProvider`.
- Reads use `useQuery` and give loading and error states: products, product details,
  related products, reviews, categories, subcategories, brands, brand details,
  category details, cart, wishlist, addresses, orders and order details.
- Writes use `useMutation` and call `queryClient.invalidateQueries` on the related
  key afterwards: add/update/remove/clear cart, apply coupon, add/remove wishlist,
  place order, update profile, add/delete address, post review, change password.
- All query keys are in `src/lib/queryKeys.ts` so the reader and the invalidator
  always use the same key.
- `src/store/AppContext.tsx` keeps the same public API for the pages (cart, wishlist,
  toast, sign in/out, requireAuth) but now sits on top of those queries.

## Small fixes made along the way

- The profile phone field is filled from `GET /users/:id`, because the sign-in
  response does not include the phone number.
- Saving the profile no longer resends an unchanged email, which the API rejects
  with "E-mail already in use".
- The register form's phone placeholder now shows an Egyptian number, matching what
  the API accepts.

## Verified

`npm install`, `npm run build` and `npm run dev` all work, and the flows were
clicked through in a browser: home, products (search, filters, sort, pagination),
brands, brand details, categories, category details with subcategory filter,
product details and tabs, login, register, forgot password step 1, cart (add,
quantity, remove, coupon validation), wishlist (add, remove), checkout validation,
cash order, order details, orders list, profile update, addresses, change password,
sign out and sign in again, contact form, newsletter, product review and the 404 page.

## Matching the original demo (second pass)

The cart, wishlist, checkout and orders pages were rebuilt to match the reference demo at
https://ecommerce-route-ashen.vercel.app/ , with the pages that already matched left alone.

- Cart: breadcrumb, cart icon header with "You have N items in your cart", item cards with the
  In Stock badge, category pill and SKU, price per unit, quantity stepper, line total and delete
  button, "Continue Shopping" / "Clear all items" footer, and the green Order Summary panel with
  the free-shipping progress bar, subtotal, 50 EGP shipping (free from 500 EGP), total and
  "Secure Checkout". The "Apply Promo Code" button now really opens a coupon field; in the demo
  it does nothing.
- Wishlist: the same table layout as the demo (Product / Price / Status / Actions) with In Cart and
  In Stock badges, View Cart or Add to Cart per row, and a remove button.
- Checkout: breadcrumb Home / Cart / Checkout, "Complete Your Order", "Back to Cart", the
  Delivery Information note, City / Street Address / Phone Number fields with the
  "Egyptian numbers only" hint, the payment cards with the Secure & Encrypted note, and the
  Order Summary with per-item "1 × 149 EGP" lines, shipping and total.
- Orders: breadcrumb, gradient icon header with "Track and manage your N orders", and the order
  card with status badge, order number, date, item count, city, total and Details button.
- Product details: "4.2 (68 reviews)", the four quality badges and the "You May Also Like" heading.
- Register: "Welcome to FreshCart" heading, the Premium Quality card, the terms checkbox and the
  "Create My Account" button.
- Small text fixes on the home page ("Use code: ORGANIC40").
