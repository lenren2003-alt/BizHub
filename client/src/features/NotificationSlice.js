import {createSlice,createAsyncThunk} from '@reduxjs/toolkit';
import axios from 'axios';

const API="http://localhost:3003";
const auth=(getState)=>({headers:{Authorization:`Bearer ${getState().user.token}`}});
const errMsg=(e,fallback)=>e.response?.data?.message||fallback;

// my latest notifications and how many are unread
export const fetchNotifications=createAsyncThunk("notification/list",async(_,{getState,rejectWithValue})=>{
    try{
        const res=await axios.get(`${API}/notifications`,auth(getState));
        return res.data;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not load notifications"));
    }
});

export const markRead=createAsyncThunk("notification/read",async(id,{getState,rejectWithValue})=>{
    try{
        await axios.patch(`${API}/notifications/${id}/read`,{},auth(getState));
        return id;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not update the notification"));
    }
});

export const markAllRead=createAsyncThunk("notification/readAll",async(_,{getState,rejectWithValue})=>{
    try{
        await axios.patch(`${API}/notifications/read-all`,{},auth(getState));
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not update notifications"));
    }
});

export const removeNotification=createAsyncThunk("notification/remove",async(id,{getState,rejectWithValue})=>{
    try{
        await axios.delete(`${API}/notifications/${id}`,auth(getState));
        return id;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not delete the notification"));
    }
});

const initialState={list:[],unread:0,message:""};

export const NotificationSlice=createSlice({
    name:"notification",
    initialState,
    reducers:{
        clearNotifications:()=>initialState, // on sign out
    },
    extraReducers:(builder)=>{
        builder.addCase(fetchNotifications.fulfilled,(state,action)=>{
            state.list=action.payload.notifications||[];
            state.unread=action.payload.unread||0;
            state.message="";
        })
        .addCase(fetchNotifications.rejected,(state,action)=>{
            state.message=action.payload;
        })
        .addCase(markRead.fulfilled,(state,action)=>{
            const n=state.list.find((x)=>x._id===action.payload);
            if(n&&!n.isRead){
                n.isRead=true;
                state.unread=Math.max(0,state.unread - 1);
            }
        })
        .addCase(markAllRead.fulfilled,(state)=>{
            state.list.forEach((n)=>{n.isRead=true;});
            state.unread=0;
        })
        .addCase(removeNotification.fulfilled,(state,action)=>{
            const n=state.list.find((x)=>x._id===action.payload);
            if(n&&!n.isRead) state.unread=Math.max(0,state.unread - 1);
            state.list=state.list.filter((x)=>x._id!==action.payload);
        });
    }
});

export const {clearNotifications}=NotificationSlice.actions;
export default NotificationSlice.reducer;
