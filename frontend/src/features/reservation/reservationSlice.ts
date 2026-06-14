/**
 * Срез состояния для активной брони.
 *
 * Бронь хранится в localStorage между обновлениями страницы.
 * Таймер работает на компоненте через интервал, пересчитывая seconds_left.
 */
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { reservationApi } from '../../api/orders';
import type { Reservation } from '../../api/types';

const RESERVATION_KEY = 'gift_shop_active_reservation';

interface ReservationState {
  current: Reservation | null;
  loading: boolean;
  error: string | null;
}

function loadFromStorage(): Reservation | null {
  try {
    const raw = localStorage.getItem(RESERVATION_KEY);
    return raw ? (JSON.parse(raw) as Reservation) : null;
  } catch {
    return null;
  }
}

function saveToStorage(reservation: Reservation | null) {
  if (reservation) {
    localStorage.setItem(RESERVATION_KEY, JSON.stringify(reservation));
  } else {
    localStorage.removeItem(RESERVATION_KEY);
  }
}

const initialState: ReservationState = {
  current: loadFromStorage(),
  loading: false,
  error: null,
};

export const createReservation = createAsyncThunk(
  'reservation/create',
  async (_, { rejectWithValue }) => {
    try {
      const reservation = await reservationApi.create();
      saveToStorage(reservation);
      return reservation;
    } catch (e: any) {
      const message =
        e?.response?.data?.detail || 'Не удалось зарезервировать товары';
      return rejectWithValue(message);
    }
  }
);

export const cancelReservation = createAsyncThunk(
  'reservation/cancel',
  async (token: string) => {
    await reservationApi.cancel(token);
    saveToStorage(null);
  }
);

const reservationSlice = createSlice({
  name: 'reservation',
  initialState,
  reducers: {
    /** Очистить локальную бронь (например, после успешного оформления). */
    clearReservation(state) {
      saveToStorage(null);
      state.current = null;
      state.error = null;
    },
    /** Пометить как истёкшую (вызывается таймером, когда seconds_left дошёл до 0). */
    markExpired(state) {
      saveToStorage(null);
      state.current = null;
      state.error = 'Время брони истекло. Пожалуйста, начните оформление заново.';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createReservation.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createReservation.fulfilled, (state, action: PayloadAction<Reservation>) => {
        state.current = action.payload;
        state.loading = false;
      })
      .addCase(createReservation.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(cancelReservation.fulfilled, (state) => {
        state.current = null;
      });
  },
});

export const { clearReservation, markExpired } = reservationSlice.actions;
export const reservationReducer = reservationSlice.reducer;
