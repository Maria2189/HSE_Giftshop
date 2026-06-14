/**
 * Срез состояния авторизации.
 *
 * Хранит токен, данные пользователя и состояние «загружается ли».
 * При старте приложения через initAuth() мы пытаемся получить /auth/me
 * по сохранённому токену — если успех, восстанавливаем сессию.
 */
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { authApi } from '../../api/auth';
import { getAuthToken, setAuthToken } from '../../api/client';
import type { User } from '../../api/types';

interface AuthState {
  user: User | null;
  token: string | null;
  status: 'idle' | 'loading' | 'authenticated' | 'unauthenticated';
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: getAuthToken(),
  status: 'idle',
  error: null,
};

/** Восстановление сессии при загрузке приложения. */
export const initAuth = createAsyncThunk('auth/init', async (_, { rejectWithValue }) => {
  const token = getAuthToken();
  if (!token) return null;
  try {
    return await authApi.me();
  } catch {
    setAuthToken(null);
    return rejectWithValue('Сессия истекла');
  }
});

/** Логин: получаем токен → сохраняем → грузим профиль. */
export const loginUser = createAsyncThunk(
  'auth/login',
  async (
    { email, password }: { email: string; password: string },
    { rejectWithValue }
  ) => {
    try {
      const tokens = await authApi.login(email, password);
      setAuthToken(tokens.access_token);
      const user = await authApi.me();
      return { user, token: tokens.access_token };
    } catch (e: any) {
      const message =
        e?.response?.data?.detail || 'Не удалось войти. Проверьте email и пароль.';
      return rejectWithValue(message);
    }
  }
);

/** Регистрация → автоматический логин. */
export const registerUser = createAsyncThunk(
  'auth/register',
  async (
    {
      email,
      password,
      fullName,
    }: { email: string; password: string; fullName: string },
    { rejectWithValue, dispatch }
  ) => {
    try {
      await authApi.register(email, password, fullName);
      const result = await dispatch(loginUser({ email, password }));
      if (loginUser.rejected.match(result)) {
        return rejectWithValue('Регистрация прошла, но не удалось войти');
      }
      return result.payload;
    } catch (e: any) {
      const message =
        e?.response?.data?.detail || 'Не удалось зарегистрироваться';
      return rejectWithValue(message);
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      setAuthToken(null);
      state.user = null;
      state.token = null;
      state.status = 'unauthenticated';
      state.error = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // initAuth
      .addCase(initAuth.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(initAuth.fulfilled, (state, action: PayloadAction<User | null>) => {
        if (action.payload) {
          state.user = action.payload;
          state.status = 'authenticated';
        } else {
          state.status = 'unauthenticated';
        }
      })
      .addCase(initAuth.rejected, (state) => {
        state.status = 'unauthenticated';
        state.token = null;
      })
      // login
      .addCase(loginUser.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.status = 'authenticated';
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.status = 'unauthenticated';
        state.error = action.payload as string;
      })
      // register (передаём ошибку, успех уже обработан в loginUser)
      .addCase(registerUser.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { logout, clearError } = authSlice.actions;
export const authReducer = authSlice.reducer;
