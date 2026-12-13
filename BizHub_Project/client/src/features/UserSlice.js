import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { saveServices } from './BookingSlice';

const API = "http://localhost:3003";

export const login = createAsyncThunk("user/login", async (udata, { rejectWithValue }) => {
    try {
        const response = await axios.post(`${API}/login`, udata);
        if (response.data.user)
            return response.data;
        else
            return rejectWithValue(response?.data?.message || "Invalid Credentials");
    }
    catch (error) {
        return rejectWithValue(error.response?.data?.message || "Invalid Credentials");
    }
});

export const register = createAsyncThunk("user/register", async (udata, { rejectWithValue }) => {
    try {
        const response = await axios.post(`${API}/register`, udata);
        if (response.data)
            return response.data;
        else
            return rejectWithValue(response?.data?.message || "Error in Registration");
    }
    catch (error) {
        return rejectWithValue(error.response?.data?.message || "Error in Registration");
    }
});

const authHeader = (getState) => ({ headers: { Authorization: `Bearer ${getState().user.token}` } });

export const updateProfile = createAsyncThunk("user/updateProfile", async (data, { rejectWithValue, getState }) => {
    try {
        const response = await axios.put(`${API}/profile`, data, authHeader(getState));
        return response.data;
    }
    catch (error) {
        return rejectWithValue(error.response?.data?.message || "Could not update profile");
    }
});

export const resetPassword = createAsyncThunk("user/resetPassword", async (data, { rejectWithValue, getState }) => {
    try {
        const response = await axios.patch(`${API}/profile/password`, data, authHeader(getState));
        return response.data;
    }
    catch (error) {
        return rejectWithValue(error.response?.data?.message || "Could not reset password");
    }
});

const initialState = {
    user: {},
    token: "",
    isLoading: false,
    isSucess: false,
    isError: false,
    message: ""
}

export const UserSlice = createSlice({
    name: "user",
    initialState,
    reducers: {
        // clears only the status/message (used when switching between login and register pages)
        clearMessage: (state) => {
            state.isLoading = false;
            state.isSucess = false;
            state.isError = false;
            state.message = "";
        },
        resetStatus: (state) => {
            state.user = {};
            state.token = "";
            state.isLoading = false;
            state.isSucess = false;
            state.isError = false;
            state.message = "";
        }
    },
    extraReducers: (builder) => {
        builder.addCase(login.pending, (state) => {
            state.isLoading = true;
        })
        .addCase(login.fulfilled, (state, action) => {
            state.isLoading = false;
            state.user = action.payload.user;
            state.token = action.payload.token;
            state.message = action.payload.message;
            state.isSucess = true;
        })
        .addCase(login.rejected, (state, action) => {
            state.isLoading = false;
            state.isError = true;
            state.message = action.payload;
        })
        .addCase(register.pending, (state) => {
            state.isLoading = true;
        })
        .addCase(register.fulfilled, (state, action) => {
            state.isLoading = false;
            state.message = action.payload.message;
            state.isSucess = true;
        })
        .addCase(register.rejected, (state, action) => {
            state.isLoading = false;
            state.isError = true;
            state.message = action.payload;
        })
        .addCase(updateProfile.fulfilled, (state, action) => {
            state.user = action.payload.user;      // keep the signed-in user in sync
        })
        .addCase(saveServices.fulfilled, (state, action) => {
            state.user.services = action.payload.services;
        })
    }
});

export const { resetStatus, clearMessage } = UserSlice.actions;
export default UserSlice.reducer;
