import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { AuthResponse, AuthState } from '../types/auth';

const initialState: AuthState = {
  token: localStorage.getItem('rental_access_token'),
  tokenType: localStorage.getItem('rental_token_type') || 'Bearer',
  expiresIn: null,
  isAuthenticated: Boolean(localStorage.getItem('rental_access_token')),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<AuthResponse>) => {
      state.token = action.payload.token;
      state.tokenType = action.payload.tokenType;
      state.expiresIn = action.payload.expiresIn;
      state.isAuthenticated = true;
    },

    logout: (state) => {
      state.token = null;
      state.tokenType = 'Bearer';
      state.expiresIn = null;
      state.isAuthenticated = false;
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;

export default authSlice.reducer;
