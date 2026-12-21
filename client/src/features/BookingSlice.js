import {createSlice,createAsyncThunk} from '@reduxjs/toolkit';
import axios from 'axios';

const API="http://localhost:3003";
const auth=(getState)=>({headers:{Authorization:`Bearer ${getState().user.token}`}});
const errMsg=(e,fallback)=>e.response?.data?.message||fallback;

export const fetchBusinesses=createAsyncThunk("booking/businesses",async(params,{getState,rejectWithValue})=>{
    try{
        const res=await axios.get(`${API}/businesses`,{...auth(getState),params});
        return res.data.businesses;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not load businesses"));
    }
});

export const fetchBusiness=createAsyncThunk("booking/business",async(id,{getState,rejectWithValue})=>{
    try{
        const res=await axios.get(`${API}/businesses/${id}`,auth(getState));
        return res.data.business;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not load this business"));
    }
});

export const createBooking=createAsyncThunk("booking/create",async(data,{getState,rejectWithValue})=>{
    try{
        const res=await axios.post(`${API}/bookings`,data,auth(getState));
        return res.data;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not send your booking"));
    }
});

// customer: my bookings, business: my orders
export const fetchMyBookings=createAsyncThunk("booking/mine",async(_,{getState,rejectWithValue})=>{
    try{
        const res=await axios.get(`${API}/bookings/mine`,auth(getState));
        return res.data.bookings;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not load bookings"));
    }
});

export const setBookingStatus=createAsyncThunk("booking/status",async({id,status},{getState,rejectWithValue})=>{
    try{
        const res=await axios.patch(`${API}/bookings/${id}/status`,{status},auth(getState));
        return res.data.booking;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not update the booking"));
    }
});

export const saveServices=createAsyncThunk("booking/services",async(services,{getState,rejectWithValue})=>{
    try{
        const res=await axios.put(`${API}/business/services`,{services},auth(getState));
        return res.data;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not save services"));
    }
});

const initialState={
    businesses:[],current:null,bookings:[],
    isLoading:false,isError:false,message:"",
};

const fail=(state,action)=>{
    state.isLoading=false;
    state.isError=true;
    state.message=action.payload;
};

export const BookingSlice=createSlice({
    name:"booking",
    initialState,
    reducers:{
        clearBookingMessage:(state)=>{
            state.isError=false;
            state.message="";
        },
    },
    extraReducers:(builder)=>{
        builder.addCase(fetchBusinesses.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
        })
        .addCase(fetchBusinesses.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.businesses=action.payload;
        })
        .addCase(fetchBusinesses.rejected,fail)
        .addCase(fetchBusiness.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
            state.current=null;
        })
        .addCase(fetchBusiness.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.current=action.payload;
        })
        .addCase(fetchBusiness.rejected,fail)
        .addCase(fetchMyBookings.pending,(state)=>{
            state.isLoading=true;
            state.isError=false;
        })
        .addCase(fetchMyBookings.fulfilled,(state,action)=>{
            state.isLoading=false;
            state.bookings=action.payload;
        })
        .addCase(fetchMyBookings.rejected,fail)
        .addCase(createBooking.fulfilled,(state,action)=>{
            state.bookings.unshift(action.payload.booking);
        })
        .addCase(setBookingStatus.fulfilled,(state,action)=>{
            const b=action.payload;
            state.bookings=state.bookings.map((x)=>x._id===b._id?b:x);
        })
        .addCase(setBookingStatus.rejected,(state,action)=>{
            state.isError=true;
            state.message=action.payload;
        });
    }
});

export const {clearBookingMessage}=BookingSlice.actions;
export default BookingSlice.reducer;
