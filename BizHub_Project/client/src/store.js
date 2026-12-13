import { configureStore } from "@reduxjs/toolkit";
import UserSlice from "./features/UserSlice";
import AdminSlice from "./features/AdminSlice";
import BookingSlice from "./features/BookingSlice";

export const store=configureStore({
    reducer:{user:UserSlice,admin:AdminSlice,booking:BookingSlice}
});
