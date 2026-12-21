// npm run seed : fills Bookings, Messages, Reviews and Notifications so each has at least 5 documents
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import 'dotenv/config';
import UserModel from './models/Users.js';
import BookingModel from './models/Bookings.js';
import MessageModel from './models/Messages.js';
import ReviewModel from './models/Reviews.js';
import NotificationModel from './models/Notifications.js';

const MIN=5;
const daysFromNow=(n)=>new Date(Date.now() + n * 24 * 3600 * 1000);

// demo accounts are only created when the database has fewer than 3 of that role (password: Demo@123)
const DEMO_CUSTOMERS=[
    {uname:"Salim Al-Harthy",email:"salim.demo@bizhub.om",phone:"91234501",area:"Al Khuwair"},
    {uname:"Aisha Al-Balushi",email:"aisha.demo@bizhub.om",phone:"92234502",area:"Seeb"},
    {uname:"Khalid Al-Rashdi",email:"khalid.demo@bizhub.om",phone:"93234503",area:"Qurum"},
];
const DEMO_BUSINESSES=[
    {uname:"Sparkle Owner",email:"sparkle.demo@bizhub.om",phone:"94234504",area:"Al Khuwair",businessName:"Sparkle Car Wash",businessCategory:"Car Wash",homeServiceKm:10,openHours:"8am - 8pm",
      services:[{name:"Full Car Wash",unit:"per car",price:3},{name:"Interior Cleaning",unit:"per car",price:5}]},
    {uname:"Fresh Owner",email:"fresh.demo@bizhub.om",phone:"95234505",area:"Seeb",businessName:"Fresh Laundry",businessCategory:"Laundry",homeServiceKm:15,openHours:"7am - 9pm",
      services:[{name:"Wash and Fold",unit:"per kg",price:1.2},{name:"Iron only",unit:"per item",price:0.3}]},
    {uname:"Bean Owner",email:"bean.demo@bizhub.om",phone:"96234506",area:"Qurum",businessName:"Bean There Coffee",businessCategory:"Coffee Shop",homeServiceKm:5,openHours:"6am - 11pm",
      services:[{name:"Karak Tea",unit:"per cup",price:0.5},{name:"Cappuccino",unit:"per cup",price:1.5}]},
];

const ensureUsers=async(role,demo,need)=>{
    const users=await UserModel.find({role,status:'active'}).limit(need);
    const password=await bcrypt.hash("Demo@123",10);
    for(const d of demo){
        if(users.length>=need) break;
        if(await UserModel.exists({email:d.email})) continue;
        users.push(await UserModel.create({...d,role,password}));
    }
    return users;
};

const topUp=async(Model,name,samples)=>{
    const missing=MIN - await Model.countDocuments();
    if(missing>0)
        await Model.insertMany(samples.slice(0,missing));
    console.log(`${name}: ${await Model.countDocuments()} documents`);
};

const main=async()=>{
    await mongoose.connect(process.env.MONGO_URI);
    const customers=await ensureUsers('customer',DEMO_CUSTOMERS,3);
    const businesses=await ensureUsers('business',DEMO_BUSINESSES,3);
    const c=(i)=>customers[i % customers.length];
    const b=(i)=>businesses[i % businesses.length];

    await topUp(BookingModel,"Bookings",[
        {customer:c(0)._id,business:b(0)._id,items:"1 x Full Car Wash",lines:[{name:"Full Car Wash",unit:"per car",qty:1,price:3}],notes:"Please wash the wheels too",express:false,location:"Al Khuwair, Street 12",dateTime:daysFromNow(-6),bill:3,status:"completed"},
        {customer:c(1)._id,business:b(1)._id,items:"4 x Wash and Fold",lines:[{name:"Wash and Fold",unit:"per kg",qty:4,price:1.2}],notes:"No fabric softener",express:true,location:"Seeb, Block 5",dateTime:daysFromNow(-4),bill:6.3,status:"completed"},
        {customer:c(2)._id,business:b(2)._id,items:"2 x Karak Tea",lines:[{name:"Karak Tea",unit:"per cup",qty:2,price:0.5}],notes:"",express:false,location:"Qurum Beach",dateTime:daysFromNow(-2),bill:1,status:"accepted"},
        {customer:c(0)._id,business:b(1)._id,items:"3 x Iron only",lines:[{name:"Iron only",unit:"per item",qty:3,price:0.3}],notes:"Shirts only",express:false,location:"Al Khuwair, Street 12",dateTime:daysFromNow(1),bill:0.9,status:"pending"},
        {customer:c(1)._id,business:b(0)._id,items:"1 x Interior Cleaning",lines:[{name:"Interior Cleaning",unit:"per car",qty:1,price:5}],notes:"Booked by mistake",express:false,location:"Seeb, Block 5",dateTime:daysFromNow(2),bill:5,status:"cancelled"},
    ]);

    await topUp(MessageModel,"Messages",[
        {name:customers[0].uname,email:customers[0].email,kind:"complaint",subject:"Laundry order delivered late",message:"The clothes arrived two days after the promised date.",user:c(0)._id,senderRole:"customer",status:"open",isRead:false,priority:2},
        {name:businesses[0].businessName,email:businesses[0].email,kind:"complaint",subject:"Customer did not show up",message:"A customer booked a slot and was not at the address.",user:b(0)._id,senderRole:"business",status:"open",isRead:false,priority:1},
        {name:customers[1].uname,email:customers[1].email,kind:"question",subject:"Wrong price on my bill",message:"I was charged more than the price listed on the page.",user:c(1)._id,senderRole:"customer",status:"resolved",isRead:true,priority:3},
        {name:businesses[1].businessName,email:businesses[1].email,kind:"suggestion",subject:"Cannot edit my services",message:"The Manage Services page does not save my new price.",user:b(1)._id,senderRole:"business",status:"resolved",isRead:true,priority:2},
        {name:customers[2].uname,email:customers[2].email,kind:"complaint",subject:"Business listing looks fake",message:"One listing has no phone number and no real address.",user:c(2)._id,senderRole:"customer",status:"open",isRead:false,priority:3},
    ]);

    // one review per customer and business pair (the collection has a unique index on it)
    const comments=["Fast and friendly service","Good value for the price","Arrived on time, very clean","Could be quicker but good quality","Excellent, will book again"];
    const reviews=[];
    for(let i=0;i<customers.length && reviews.length<MIN;i++){
        for(let j=0;j<businesses.length && reviews.length<MIN;j++){
            const n=reviews.length;
            reviews.push({customer:customers[i]._id,business:businesses[j]._id,rating:[5,4,5,3,5][n],comment:comments[n],verified:n % 2===0,reviewDate:daysFromNow(-n - 1)});
        }
    }
    await topUp(ReviewModel,"Reviews",reviews);

    await topUp(NotificationModel,"Notifications",[
        {user:b(0)._id,type:"booking",title:"New booking",text:`${c(1).uname} booked 1 x Interior Cleaning`,link:"/home",tab:"Orders"},
        {user:c(0)._id,type:"booking",title:"Booking completed",text:`${b(0).businessName||'The business'} completed your booking. You can rate them now.`,link:"/home",tab:"My Bookings",isRead:true},
        {user:c(2)._id,type:"booking",title:"Booking accepted",text:`${b(2).businessName||'The business'} accepted your booking.`,link:"/home",tab:"My Bookings"},
        {user:b(1)._id,type:"review",title:"New 4-star review",text:`${c(0).uname}: "Good value for the price"`,link:"/home",tab:"Reviews"},
        {user:c(1)._id,type:"message",title:"Message resolved",text:'Your question "Wrong price on my bill" was marked as resolved.',link:"/contact",isRead:true},
    ]);

    await mongoose.disconnect();
};

main().catch((error)=>{
    console.log(error);
    process.exit(1);
});
