import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./store/authSlice";

/* Minimal store with the same slices the pages read (English by default) */
export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      ui: (state = { lang: "en", menuOpen: false }) => state,
    },
  });
}

export function renderWithApp(ui, { route = "/" } = {}) {
  const store = makeStore();
  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </Provider>
    ),
  };
}
