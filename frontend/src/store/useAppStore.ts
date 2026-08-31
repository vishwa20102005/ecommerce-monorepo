import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Product, CartItem } from '../types/product.js';
import {
  addToCartApi,
  removeFromCartApi,
  updateCartItemApi,
  addToWishlistApi,
  removeFromWishlistApi,
} from '../api/cart.js';

interface AppStoreState {
  // Theme
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;

  // Cart
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number, selectedColor?: string) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getCartCount: () => number;
  getCartSubtotal: () => number;

  // Wishlist
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;

  // Modals & UI
  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;

  // Feedback Notification
  toastMessage: string | null;
  showToast: (message: string) => void;
  clearToast: () => void;
}

// Initial theme check
const getInitialTheme = (): 'dark' | 'light' => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('aura-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  }
  return 'dark';
};

export const useAppStore = create<AppStoreState>()(
  persist(
    (set, get) => ({
      theme: getInitialTheme(),
      setTheme: (theme) => {
        if (typeof document !== 'undefined') {
          if (theme === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
        localStorage.setItem('aura-theme', theme);
        set({ theme });
      },
      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        get().setTheme(next);
      },

      cart: [],
      addToCart: (product, quantity = 1, selectedColor) => {
        set((state) => {
          const existingIndex = state.cart.findIndex(
            (item) => item.product.id === product.id && item.selectedColor === selectedColor
          );
          if (existingIndex > -1) {
            const updated = [...state.cart];
            updated[existingIndex].quantity += quantity;
            return { cart: updated };
          } else {
            return {
              cart: [...state.cart, { product, quantity, selectedColor: selectedColor || product.colors?.[0]?.name }],
            };
          }
        });
        get().showToast(`Added "${product.name}" to cart`);

        // Background backend sync
        addToCartApi({
          productId: product.slug || product.id,
          quantity,
          selectedColor: selectedColor || product.colors?.[0]?.name,
        }).catch(() => {});
      },
      removeFromCart: (productId) => {
        set((state) => ({
          cart: state.cart.filter((item) => item.product.id !== productId),
        }));
        get().showToast('Item removed from cart');

        // Background backend sync
        removeFromCartApi(productId).catch(() => {});
      },
      updateQuantity: (productId, quantity) => {
        if (quantity <= 0) {
          get().removeFromCart(productId);
          return;
        }
        set((state) => ({
          cart: state.cart.map((item) =>
            item.product.id === productId ? { ...item, quantity } : item
          ),
        }));

        // Background backend sync
        updateCartItemApi({ itemId: productId, quantity }).catch(() => {});
      },
      clearCart: () => set({ cart: [] }),
      getCartCount: () => get().cart.reduce((total, item) => total + item.quantity, 0),
      getCartSubtotal: () =>
        get().cart.reduce((total, item) => total + item.product.price * item.quantity, 0),

      wishlist: [],
      toggleWishlist: (product) => {
        const isSaved = get().isInWishlist(product.id);
        if (isSaved) {
          set((state) => ({
            wishlist: state.wishlist.filter((item) => item.id !== product.id),
          }));
          get().showToast(`Removed "${product.name}" from wishlist`);
          removeFromWishlistApi(product.slug || product.id).catch(() => {});
        } else {
          set((state) => ({
            wishlist: [...state.wishlist, product],
          }));
          get().showToast(`Saved "${product.name}" to wishlist`);
          addToWishlistApi(product.slug || product.id).catch(() => {});
        }
      },
      isInWishlist: (productId) => get().wishlist.some((item) => item.id === productId),

      quickViewProduct: null,
      setQuickViewProduct: (product) => set({ quickViewProduct: product }),
      searchOpen: false,
      setSearchOpen: (open) => set({ searchOpen: open }),
      mobileMenuOpen: false,
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),

      toastMessage: null,
      showToast: (message) => {
        set({ toastMessage: message });
        setTimeout(() => {
          if (get().toastMessage === message) {
            set({ toastMessage: null });
          }
        }, 3000);
      },
      clearToast: () => set({ toastMessage: null }),
    }),
    {
      name: 'aura-noir-storage',
      partialize: (state) => ({
        theme: state.theme,
        cart: state.cart,
        wishlist: state.wishlist,
      }),
    }
  )
);
