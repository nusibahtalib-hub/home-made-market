import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../api";

const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem("sellerBusiness") || "null");
  } catch {
    return null;
  }
})();

export const loginSeller = createAsyncThunk(
  "auth/loginSeller",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/sellers/login", { email, password });
      return data; // { token, business }
    } catch (err) {
      return rejectWithValue(err.response?.status === 401 ? "wrong" : "failed");
    }
  }
);

const persist = (token, business) => {
  localStorage.setItem("sellerToken", token);
  localStorage.setItem("sellerBusiness", JSON.stringify(business));
};

const authSlice = createSlice({
  name: "auth",
  initialState: {
    token: localStorage.getItem("sellerToken"),
    business: saved,
    loading: false,
    error: null, // "wrong" | "failed" | null
  },
  reducers: {
    /* Used after "Open your shop" so the new seller is logged in at once */
    setSession(state, { payload }) {
      state.token = payload.token;
      state.business = payload.business;
      persist(payload.token, payload.business);
    },
    /* Keeps the saved shop (name etc.) in sync after the seller edits it */
    updateBusiness(state, { payload }) {
      state.business = { ...state.business, ...payload };
      localStorage.setItem("sellerBusiness", JSON.stringify(state.business));
    },
    logout(state) {
      state.token = null;
      state.business = null;
      localStorage.removeItem("sellerToken");
      localStorage.removeItem("sellerBusiness");
    },
  },
  extraReducers: (b) => {
    b.addCase(loginSeller.pending, (s) => {
      s.loading = true;
      s.error = null;
    })
      .addCase(loginSeller.fulfilled, (s, { payload }) => {
        s.loading = false;
        s.token = payload.token;
        s.business = payload.business;
        persist(payload.token, payload.business);
      })
      .addCase(loginSeller.rejected, (s, { payload }) => {
        s.loading = false;
        s.error = payload || "failed";
      });
  },
});

export const { setSession, updateBusiness, logout } = authSlice.actions;
export default authSlice.reducer;
