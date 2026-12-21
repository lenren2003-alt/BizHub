import mongoose from 'mongoose';

const MessageSchema=mongoose.Schema({
    name:{type:String,required:true},
    email:{type:String,required:true,lowercase:true,trim:true},
    kind:{type:String,enum:['complaint','question','suggestion'],default:'complaint'},
    subject:{type:String,required:true},
    message:{type:String,required:true},
    user:{type:mongoose.Schema.Types.ObjectId,ref:'Users'},
    senderRole:{type:String,enum:['customer','business','admin','guest'],default:'guest'},
    status:{type:String,enum:['open','resolved'],default:'open'},
    isRead:{type:Boolean,default:false}, // set when the admin acts on it
    priority:{type:Number,default:1}, // 1 low, 2 medium, 3 high
    },
    {timestamps:true}
);

const MessageModel=mongoose.model("Messages",MessageSchema,"Messages");
export default MessageModel;
