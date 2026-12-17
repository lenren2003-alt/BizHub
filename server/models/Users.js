import mongoose from 'mongoose';

const UserSchema=mongoose.Schema({
    role:{type:String,enum:['customer','business','admin'],default:'customer'},
    uname:{type:String,required:true},
    email:{type:String,required:true,unique:true,lowercase:true,trim:true},
    phone:{type:String},
    password:{type:String,required:true},
    area:{type:String},
    // business owners only
    businessName:{type:String},
    businessCategory:{type:String},
    homeServiceKm:{type:Number},
    openHours:{type:String},
    // the business's menu / price list, edited from "Manage Services"
    services:[{
        name:{type:String,required:true},
        unit:{type:String,default:'per item'},
        price:{type:Number,required:true}, // in OMR
        description:{type:String},
    }],
    status:{type:String,enum:['active','pending','blocked'],default:'active'},
    // forgot password: never returned by normal queries
    reset:{
        type:{
            codeHash:String,
            expires:Date,
            tries:Number, // wrong codes typed
            sentAt:Date,
            windowStart:Date, // start of the hour that "sent" counts
            sent:Number,
        },
        select:false,
        _id:false,
    },
    },
    {timestamps:true}
);

const UserModel=mongoose.model("Users",UserSchema,"Users");
export default UserModel;
