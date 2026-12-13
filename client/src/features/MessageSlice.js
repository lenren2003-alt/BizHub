import {createSlice,createAsyncThunk} from '@reduxjs/toolkit';
import axios from 'axios';

const API="http://localhost:3003";
const auth=(getState)=>({headers:{Authorization:`Bearer ${getState().user.token}`}});
const errMsg=(error,fallback)=>error.response?.data?.message||fallback;

export const sendMessage=createAsyncThunk("contact/send",async(data,{getState,rejectWithValue})=>{
    try{
        const res=await axios.post(`${API}/contact`,data,auth(getState));
        return res.data;
    }
    catch(error){
        return rejectWithValue(errMsg(error,"Could not send your message"));
    }
});

export const fetchComplaints=createAsyncThunk("contact/complaints",async(_,{getState,rejectWithValue})=>{
    try{
        const res=await axios.get(`${API}/admin/messages`,auth(getState));
        return res.data.complaints;
    }
    catch(error){
        return rejectWithValue(errMsg(error,"Could not load complaints"));
    }
});

export const setComplaintStatus=createAsyncThunk("contact/status",async({id,status},{getState,rejectWithValue})=>{
    try{
        const res=await axios.patch(`${API}/admin/messages/${id}/status`,{status},auth(getState));
        return res.data.complaint;
    }
    catch(error){
        return rejectWithValue(errMsg(error,"Could not update the message"));
    }
});

const initialState={
    complaints:[],
    isLoading:false,
    isError:false,
    message:""
};

export const MessageSlice=createSlice({
    name:"contact",
    initialState,
    reducers:{},
    extraReducers:(builder)=>{
        builder.addCase(fetchComplaints.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
        })
        .addCase(fetchComplaints.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.complaints=action.payload;
        })
        .addCase(fetchComplaints.rejected,(state,action)=>{
            state.isLoading=false;
            state.isError=true;
            state.message=action.payload;
        })
        .addCase(setComplaintStatus.fulfilled,(state,action)=>{
            const c=action.payload;
            state.complaints=state.complaints.map((x)=>x._id===c._id?c:x);
        })
        .addCase(setComplaintStatus.rejected,(state,action)=>{
            state.isError=true;
            state.message=action.payload;
        });
    }
});

export default MessageSlice.reducer;
