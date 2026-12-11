import { configureStore, createSlice } from "@reduxjs/toolkit";
import businessReducer from "./businessSlice";
import authReducer from "./authSlice";

// UI state
const uiSlice = createSlice({
  name: "ui",
  initialState: { lang: "en", menuOpen: false },
  reducers: {
    toggleLang(state) {
      state.lang = state.lang === "en" ? "ar" : "en";
    },
    toggleMenu(state) {
      state.menuOpen = !state.menuOpen;
    },
    closeMenu(state) {
      state.menuOpen = false;
    },
  },
});

// Search state
const searchSlice = createSlice({
  name: "search",
  initialState: { query: "" },
  reducers: {
    setQuery(state, action) {
      state.query = action.payload;
    },
  },
});

export const {
  toggleLang,
  toggleMenu,
  closeMenu,
} = uiSlice.actions;

export const {
  setQuery,
} = searchSlice.actions;

const store = configureStore({
  reducer: {
    ui: uiSlice.reducer,
    search: searchSlice.reducer,
    businesses: businessReducer,
    auth: authReducer,
  },
});

export default store;