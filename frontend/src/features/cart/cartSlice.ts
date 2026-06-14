import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { cartApi } from '../../api/cart';
import type { Cart } from '../../api/types';

interface CartState {
  cart: Cart | null;
  loading: boolean;
  error: string | null;
}

const initialState: CartState = {
  cart: null,
  loading: false,
  error: null,
};

export const fetchCart = createAsyncThunk('cart/fetch', async () => {
  return await cartApi.get();
});

export const addToCart = createAsyncThunk(
  'cart/add',
  async ({ giftSetId, quantity = 1 }: { giftSetId: number; quantity?: number }) => {
    return await cartApi.addItem(giftSetId, quantity);
  }
);

export const updateCartQuantity = createAsyncThunk(
  'cart/update',
  async ({ giftSetId, quantity }: { giftSetId: number; quantity: number }) => {
    return await cartApi.updateQuantity(giftSetId, quantity);
  }
);

export const removeCartItem = createAsyncThunk(
  'cart/remove',
  async (giftSetId: number) => {
    return await cartApi.removeItem(giftSetId);
  }
);

export const clearCart = createAsyncThunk('cart/clear', async () => {
  await cartApi.clear();
});

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    resetCart(state) {
      state.cart = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.cart = action.payload;
        state.loading = false;
      })
      .addCase(fetchCart.rejected, (state) => {
        state.loading = false;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.cart = action.payload;
      })
      .addCase(updateCartQuantity.fulfilled, (state, action) => {
        state.cart = action.payload;
      })
      .addCase(removeCartItem.fulfilled, (state, action) => {
        state.cart = action.payload;
      })
      .addCase(clearCart.fulfilled, (state) => {
        state.cart = { items: [], total: '0' };
      });
  },
});

export const { resetCart } = cartSlice.actions;
export const cartReducer = cartSlice.reducer;
