import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API = "http://localhost:3003";
const auth = (getState) => ({ headers: { Authorization: `Bearer ${getState().user.token}` } });
const errMsg = (e, fallback) => e.response?.data?.message || fallback;

export const fetchOverview = createAsyncThunk("admin/overview", async (_, { getState, rejectWithValue }) => {
    try {
        const res = await axios.get(`${API}/admin/overview`, auth(getState));
        return res.data;
    } catch (e) { return rejectWithValue(errMsg(e, "Could not load admin data")); }
});

export const setUserStatus = createAsyncThunk("admin/setStatus", async ({ id, status }, { getState, rejectWithValue }) => {
    try {
        const res = await axios.patch(`${API}/admin/users/${id}/status`, { status }, auth(getState));
        return res.data.user;
    } catch (e) { return rejectWithValue(errMsg(e, "Could not update user")); }
});

export const deleteUser = createAsyncThunk("admin/deleteUser", async (id, { getState, rejectWithValue }) => {
    try {
        await axios.delete(`${API}/admin/users/${id}`, auth(getState));
        return id;
    } catch (e) { return rejectWithValue(errMsg(e, "Could not delete user")); }
});

const initialState = {
    stats: { waiting: 0, businesses: 0, revenue: 0 },
    businesses: [], users: [], bookings: [],
    isLoading: false, isError: false, message: "",
};

// the stat cards are derived from the lists ,stay right after approve / delete
const recount = (state) => {
    state.stats.waiting = state.businesses.filter(b => b.status === 'pending').length;
    state.stats.businesses = state.businesses.filter(b => b.status === 'active').length;
};

export const AdminSlice = createSlice({
    name: "admin",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchOverview.pending, (state) => { state.isLoading = true; state.isError = false; })
            .addCase(fetchOverview.fulfilled, (state, action) => {
                state.isLoading = false;
                Object.assign(state, action.payload);
            })
            .addCase(fetchOverview.rejected, (state, action) => {
                state.isLoading = false; state.isError = true; state.message = action.payload;
            })
            .addCase(setUserStatus.fulfilled, (state, action) => {
                const u = action.payload;
                state.users = state.users.map(x => x._id === u._id ? u : x);
                state.businesses = state.businesses.map(x => x._id === u._id ? u : x);
                recount(state);
            })
            .addCase(deleteUser.fulfilled, (state, action) => {
                state.users = state.users.filter(x => x._id !== action.payload);
                state.businesses = state.businesses.filter(x => x._id !== action.payload);
                recount(state);
            })
            .addCase(setUserStatus.rejected, (state, action) => { state.isError = true; state.message = action.payload; })
            .addCase(deleteUser.rejected, (state, action) => { state.isError = true; state.message = action.payload; });
    }
});

export default AdminSlice.reducer;
