import mongoose from 'mongoose';

// an alert for one user: a booking changed, a new review, a message was resolved...
const NotificationSchema=mongoose.Schema({
    user:{type:mongoose.Schema.Types.ObjectId,ref:'Users',required:true}, // who sees it
    type:{type:String,enum:['booking','review','message'],required:true},
    title:{type:String,required:true},
    text:{type:String,required:true},
    link:{type:String,default:'/home'}, // page opened when it is clicked
    tab:{type:String}, // tab to open on that page, e.g. "My Bookings"
    isRead:{type:Boolean,default:false},
    },
    {timestamps:true}
);

// newest first for one user
NotificationSchema.index({user:1,createdAt:-1});

const NotificationModel=mongoose.model("Notifications",NotificationSchema,"Notifications");
export default NotificationModel;
