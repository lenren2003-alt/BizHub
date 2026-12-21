import {configureStore} from "@reduxjs/toolkit";
import UserSlice from "./features/UserSlice";
import AdminSlice from "./features/AdminSlice";
import BookingSlice from "./features/BookingSlice";
import MessageSlice from "./features/MessageSlice";
import ReviewSlice from "./features/ReviewSlice";
import NotificationSlice from "./features/NotificationSlice";

export const store=configureStore({
    reducer:{user:UserSlice,admin:AdminSlice,booking:BookingSlice,contact:MessageSlice,review:ReviewSlice,notification:NotificationSlice}
});
