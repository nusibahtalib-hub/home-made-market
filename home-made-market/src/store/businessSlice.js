import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  businesses: [
    {
      id: 1,
      name: "Oman Perfumes",
      category: "Perfumes"
    },
    {
      id: 2,
      name: "Home Cakes",
      category: "Desserts"
    }
  ]
};

const businessSlice = createSlice({
  name: "businesses",
  initialState,

  reducers: {
    addBusiness: (state, action) => {
      state.businesses.push(action.payload);
    },

    deleteBusiness: (state, action) => {
      state.businesses = state.businesses.filter(
        (item) => item.id !== action.payload
      );
    }
  }
});

export const {
  addBusiness,
  deleteBusiness
} = businessSlice.actions;

export default businessSlice.reducer;