import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  api,
  errorMessage,
  getToken,
  getUser,
  setToken as persistToken,
  setUser as persistUser,
} from "../lib/api";
import { queryKeys } from "../lib/queryKeys";
import type { CartApiResponse, CartState, Product, User } from "../types";

export type ToastType = "success" | "error";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

export interface AppContextValue {
  token: string;
  user: User | null;
  setUser: (user: User) => void;
  cart: CartState | null;
  cartCount: number;
  wishlist: Product[];
  wishlistCount: number;
  wishlistIds: string[];
  toasts: Toast[];
  toast: (message: string, type?: ToastType) => void;
  busy: boolean;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: string, count?: number) => Promise<boolean>;
  updateQty: (productId: string, count: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  applyCoupon: (coupon: string) => Promise<unknown>;
  toggleWishlist: (productId: string) => Promise<void>;
  requireAuth: (message?: string) => boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside <AppProvider>");
  return context;
}

/** Flatten the /cart envelope into the shape the pages render. */
function toCartState(response: CartApiResponse): CartState {
  const items = response?.data?.products ?? [];
  return {
    items,
    numOfCartItems: response?.numOfCartItems ?? items.length,
    cartId: response?.cartId || response?.data?._id,
    totalCartPrice: response?.data?.totalCartPrice ?? 0,
    totalPriceAfterDiscount: response?.data?.totalPriceAfterDiscount,
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [token, setTokenState] = useState<string>(getToken());
  const [user, setUserState] = useState<User | null>(getUser());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const toast = useCallback((message: string, type: ToastType = "success") => {
    toastId.current += 1;
    const id = "toast-" + toastId.current;
    setToasts((current) => [...current, { id, message, type }]);
    setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 3200);
  }, []);

  /* ---------------- server state: cart + wishlist ---------------- */

  const cartQuery = useQuery({
    queryKey: queryKeys.cart,
    enabled: Boolean(token),
    queryFn: async () => toCartState(await api<CartApiResponse>("/cart")),
  });

  const wishlistQuery = useQuery({
    queryKey: queryKeys.wishlist,
    enabled: Boolean(token),
    queryFn: async () => (await api<{ data: Product[] }>("/wishlist")).data ?? [],
  });

  const cart = token ? cartQuery.data ?? null : null;
  const wishlist = token ? wishlistQuery.data ?? [] : [];
  const wishlistIds = useMemo(() => wishlist.map((product) => product._id), [wishlist]);

  const refreshCart = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.cart });
  }, [queryClient]);

  const refreshWishlist = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
  }, [queryClient]);

  /* ---------------- auth ---------------- */

  const signIn = useCallback((nextToken: string, nextUser: User) => {
    persistToken(nextToken);
    persistUser(nextUser);
    setTokenState(nextToken);
    setUserState(nextUser);
  }, []);

  const setUser = useCallback((nextUser: User) => {
    persistUser(nextUser);
    setUserState(nextUser);
  }, []);

  const signOut = useCallback(() => {
    persistToken("");
    persistUser(null);
    setTokenState("");
    setUserState(null);
    queryClient.removeQueries();
    toast("Signed out");
  }, [queryClient, toast]);

  const requireAuth = useCallback(
    (message = "Please sign in first") => {
      if (getToken()) return true;
      toast(message, "error");
      const back = window.location.pathname + window.location.search;
      navigate("/login?callbackUrl=" + encodeURIComponent(back));
      return false;
    },
    [navigate, toast]
  );

  /* ---------------- cart mutations ---------------- */

  const addToCartMutation = useMutation({
    mutationFn: ({ productId, count }: { productId: string; count: number }) =>
      api("/cart", { method: "POST", body: { productId, count } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast("Added to cart");
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const updateQtyMutation = useMutation({
    mutationFn: ({ productId, count }: { productId: string; count: number }) =>
      api("/cart/" + productId, { method: "PUT", body: { count } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const removeFromCartMutation = useMutation({
    mutationFn: (productId: string) => api("/cart/" + productId, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast("Item removed from cart");
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const clearCartMutation = useMutation({
    mutationFn: () => api("/cart", { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast("Cart cleared");
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const applyCouponMutation = useMutation({
    mutationFn: (coupon: string) =>
      api("/cart/applyCoupon", { method: "PUT", body: { coupon }, v2: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.cart });
      toast("Coupon applied");
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const addToCart = useCallback(
    async (productId: string, count = 1) => {
      if (!requireAuth("Sign in to add items to your cart")) return false;
      try {
        await addToCartMutation.mutateAsync({ productId, count });
        return true;
      } catch {
        return false;
      }
    },
    [addToCartMutation, requireAuth]
  );

  const updateQty = useCallback(
    async (productId: string, count: number) => {
      try {
        await updateQtyMutation.mutateAsync({ productId, count });
      } catch {
        /* the mutation already surfaced the error toast */
      }
    },
    [updateQtyMutation]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      try {
        await removeFromCartMutation.mutateAsync(productId);
      } catch {
        /* the mutation already surfaced the error toast */
      }
    },
    [removeFromCartMutation]
  );

  const clearCart = useCallback(async () => {
    try {
      await clearCartMutation.mutateAsync();
    } catch {
      /* the mutation already surfaced the error toast */
    }
  }, [clearCartMutation]);

  const applyCoupon = useCallback(
    async (coupon: string) => {
      try {
        return await applyCouponMutation.mutateAsync(coupon);
      } catch {
        return null;
      }
    },
    [applyCouponMutation]
  );

  /* ---------------- wishlist mutation ---------------- */

  const toggleWishlistMutation = useMutation({
    mutationFn: ({ productId, remove }: { productId: string; remove: boolean }) =>
      remove
        ? api("/wishlist/" + productId, { method: "DELETE" })
        : api("/wishlist", { method: "POST", body: { productId } }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
      toast(variables.remove ? "Removed from wishlist" : "Added to wishlist");
    },
    onError: (error) => toast(errorMessage(error), "error"),
  });

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!requireAuth("Sign in to add items to your wishlist")) return;
      try {
        await toggleWishlistMutation.mutateAsync({
          productId,
          remove: wishlistIds.includes(productId),
        });
      } catch {
        /* the mutation already surfaced the error toast */
      }
    },
    [requireAuth, toggleWishlistMutation, wishlistIds]
  );

  const value: AppContextValue = {
    token,
    user,
    setUser,
    cart,
    cartCount: cart?.numOfCartItems ?? 0,
    wishlist,
    wishlistCount: wishlist.length,
    wishlistIds,
    toasts,
    toast,
    busy: addToCartMutation.isPending,
    signIn,
    signOut,
    refreshCart,
    refreshWishlist,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart,
    applyCoupon,
    toggleWishlist,
    requireAuth,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 space-y-2" style={{ zIndex: 9999 }}>
        {toasts.map((item) => (
          <div
            key={item.id}
            className={
              "px-4 py-3 rounded-xl shadow-lg text-white text-sm font-medium flex items-center gap-2 " +
              (item.type === "error" ? "bg-red-500" : "bg-primary-600")
            }
          >
            <span>{item.message}</span>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}
