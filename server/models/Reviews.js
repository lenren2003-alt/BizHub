import mongoose from 'mongoose';

const ReviewSchema=mongoose.Schema({
    customer:{type:mongoose.Schema.Types.ObjectId,ref:'Users',required:true},
    business:{type:mongoose.Schema.Types.ObjectId,ref:'Users',required:true},
    rating:{type:Number,required:true,min:1,max:5},
    comment:{type:String,maxlength:500},
    verified:{type:Boolean,default:false}, // true when the customer has a completed booking with this business
    reviewDate:{type:Date,default:Date.now},
    },
    {timestamps:true}
);

// one review per customer for each business
ReviewSchema.index({customer:1,business:1},{unique:true});

const ReviewModel=mongoose.model("Reviews",ReviewSchema,"Reviews");
export default ReviewModel;
