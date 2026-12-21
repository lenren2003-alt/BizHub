import {createSlice,createAsyncThunk} from '@reduxjs/toolkit';
import axios from 'axios';

const API="http://localhost:3003";
const auth=(getState)=>({headers:{Authorization:`Bearer ${getState().user.token}`}});
const errMsg=(e,fallback)=>e.response?.data?.message||fallback;

// the reviews of one business, with the average and the count
export const fetchReviews=createAsyncThunk("review/list",async(businessId,{getState,rejectWithValue})=>{
    try{
        const res=await axios.get(`${API}/businesses/${businessId}/reviews`,auth(getState));
        return {businessId,...res.data};
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not load reviews"));
    }
});

// customer: the reviews I already wrote
export const fetchMyReviews=createAsyncThunk("review/mine",async(_,{getState,rejectWithValue})=>{
    try{
        const res=await axios.get(`${API}/reviews/mine`,auth(getState));
        return res.data.reviews;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not load your reviews"));
    }
});

export const postReview=createAsyncThunk("review/post",async(data,{getState,rejectWithValue})=>{
    try{
        const res=await axios.post(`${API}/reviews`,data,auth(getState));
        return res.data.review;
    }
    catch(e){
        return rejectWithValue(errMsg(e,"Could not send your review"));
    }
});

const initialState={
    businessId:null,list:[],average:0,count:0,isLoading:false,message:"",
    mine:[],
};

export const ReviewSlice=createSlice({
    name:"review",
    initialState,
    reducers:{},
    extraReducers:(builder)=>{
        builder.addCase(fetchReviews.pending,(state,action)=>{
            // never show the reviews of the business opened before
            if(state.businessId!==action.meta.arg){
                state.businessId=action.meta.arg;
                state.list=[];
                state.average=0;
                state.count=0;
            }
            state.isLoading=true;
            state.message="";
        })
        .addCase(fetchReviews.fulfilled,(state,action)=>{
            if(action.payload.businessId!==state.businessId) return;
            state.isLoading=false;
            state.list=action.payload.reviews;
            state.average=action.payload.average;
            state.count=action.payload.count;
        })
        .addCase(fetchReviews.rejected,(state,action)=>{
            state.isLoading=false;
            state.message=action.payload;
        })
        .addCase(fetchMyReviews.pending,(state)=>{
            state.mine=[];
        })
        .addCase(fetchMyReviews.fulfilled,(state,action)=>{
            state.mine=action.payload;
        })
        .addCase(postReview.fulfilled,(state,action)=>{
            const r=action.payload;
            state.mine.push({...r,business:r.business});
            if(state.businessId===String(r.business)){
                state.list.unshift(r);
                state.count+=1;
                state.average=Math.round(state.list.reduce((sum,x)=>sum + x.rating,0) / state.list.length * 10) / 10;
            }
        });
    }
});

export default ReviewSlice.reducer;
