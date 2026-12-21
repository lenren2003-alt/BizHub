import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import UserModel from './models/Users.js';
import 'dotenv/config';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import {mailReady,sendResetCode} from './mailer.js';
import BookingModel from './models/Bookings.js';
import MessageModel from './models/Messages.js';
import ReviewModel from './models/Reviews.js';
import NotificationModel from './models/Notifications.js';

const app=express();

app.use(cors());
app.use(express.json());
const PORT = process.env.PORT || 3003;

mongoose.connect(process.env.MONGO_URI)
    .then(()=>console.log("Database connected.."))
    .catch((err)=>console.log(err));

app.listen(PORT,()=>{
    console.log("Server connected at port no "+PORT)
});

// saves a notification; a failure here must never break the action that caused it
const notify=async(users,data)=>{
    const list=(Array.isArray(users)?users:[users]).filter(Boolean);
    if(!list.length) return;
    try{
        await NotificationModel.insertMany(list.map((user)=>({...data,user})));
    }
    catch(error){
        console.log("Notification not saved: "+error.message);
    }
};
const refNo=(id)=>String(id).slice(-4).toUpperCase(); // same short number the pages show

const ROLE_NAME={customer:'Customer',business:'Business Owner',admin:'Admin'};

// never send the password hash back to the browser
const publicUser=(u)=>{
    const {password,__v,reset,...rest}=u.toObject();
    return rest;
};

app.post("/login",async(req,res)=>{
    try{
        const {email,password,role}=req.body;
        const user=await UserModel.findOne({email:email?.toLowerCase().trim()});
        if(!user)
            return res.status(404).send({message:"User not found"});

        const match=await bcrypt.compare(password,user.password);
        if(!match)
            return res.status(401).send({message:"Invalid Credentials"});

        // the tab chosen on the login page must match the account type
        if(role && user.role!==role)
            return res.status(403).send({message:`This account is not a ${ROLE_NAME[role] || role} account`});

        if(user.status==='blocked')
            return res.status(403).send({message:"This account has been blocked"});
        if(user.status==='pending')
            return res.status(403).send({message:"Your business is waiting for admin approval"});

        const token=jwt.sign({id:user._id,role:user.role},process.env.JWT_SECRET,{expiresIn:'1d'}); //sign() - creates token(if user is logged in or not)
        res.send({user:publicUser(user),token,message:"success"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

app.post("/register",async(req,res)=>{
    try{
        const {role='customer',uname,email,phone,password,area,
                businessName,businessCategory}=req.body;

        // admins cannot register: they are added with "npm run create-admin"
        if(!['customer','business'].includes(role))
            return res.status(400).send({message:"Invalid account type"});

        if(role==='business' && (!businessName || !businessCategory))
            return res.status(400).send({message:"Business name and category are required"});

        const exists=await UserModel.findOne({email:email?.toLowerCase().trim()});
        if(exists)
            return res.status(409).send({message:"User already exists.."});

        const hpass=await bcrypt.hash(password,10);
        await UserModel.create({
            role,uname,email,phone,password:hpass,area,
            businessName,businessCategory,
            // businesses are approved by an admin before they can sign in 
            status:role==='business'?'pending':'active',
        });

        res.status(201).send({
            message:role==='business'
                ?"Business registered. You can sign in once an admin approves it."
                :"User Registered"
        });
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// forgot password (customers and businesses): a 6-digit code is sent to the account's email
const CODE_MINUTES=10;
const MAX_TRIES=5; // wrong codes before a new one is needed
const RESEND_SECONDS=45; //User must wait 45 seconds before requesting another code.
const MAX_PER_HOUR=5;
const MINUTE=60 * 1000; //converts minutes into milliseconds.

const cleanEmail=(v)=>typeof v==='string'?v.toLowerCase().trim():'';
const hashCode=(id,code)=>crypto.createHmac('sha256',process.env.JWT_SECRET).update(`${id}:${code}`).digest('hex');
const sameText=(a,b)=>{
    const h=(v)=>crypto.createHash('sha256').update(String(v)).digest();
    return crypto.timingSafeEqual(h(a),h(b)); //crypto helps protect sensitive information and generate secure password reset codes.
};

app.post("/forgot-password",async(req,res)=>{
    try{
        const email=cleanEmail(req.body?.email);
        if(!/^\S+@\S+\.\S+$/.test(email))  //checks if email is valid format
            return res.status(400).send({message:"Enter a valid email"});
        if(!mailReady())
            return res.status(503).send({message:"Email is not set up on the server yet"});

        // same answer whether or not the account exists, so this page cannot be used to look up emails
        const ok={message:"If this email has an account, a code is on its way."};
        const user=await UserModel.findOne({email,role:{$in:['customer','business']}}).select('+reset');
        if(!user) return res.send(ok);

        const now=Date.now();
        const old=user.reset;
        if(old?.sentAt && now - old.sentAt < RESEND_SECONDS * 1000) return res.send(ok); // the last code still works
        const sameHour=old?.windowStart && now - old.windowStart < 60 * MINUTE;
        if(sameHour && old.sent >= MAX_PER_HOUR)
            return res.status(429).send({message:"Too many codes requested. Try again in an hour."});

        const code=String(crypto.randomInt(0,1000000)).padStart(6,'0');
        const limits={windowStart:sameHour?old.windowStart:new Date(now),sent:(sameHour?old.sent:0) + 1};
        await UserModel.updateOne({_id:user._id},{$set:{reset:{
            ...limits,codeHash:hashCode(user._id,code),expires:new Date(now + CODE_MINUTES * MINUTE),tries:0,sentAt:new Date(now),
        }}});
        try{
            await sendResetCode(user.email,code,CODE_MINUTES);
        }
        catch(error){
            console.log("Reset email failed: "+error.message);
            await UserModel.updateOne({_id:user._id},{$set:{reset:limits}}); // let them try again at once
            return res.status(502).send({message:"Could not send the email. Try again later."});
        }
        res.send(ok);
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// returns the user when the code is right. Every check uses up one try, and a right one gives it back.
const checkCode=async(email,code)=>{
    if(!/^\d{6}$/.test(typeof code==='string'?code:'')) return null;
    const user=await UserModel.findOneAndUpdate(
        {email:cleanEmail(email),role:{$in:['customer','business']},
            'reset.expires':{$gt:new Date()},'reset.tries':{$lt:MAX_TRIES}},
        {$inc:{'reset.tries':1}},
        {returnDocument:'after'},
    ).select('+reset');
    if(!user?.reset?.codeHash || !sameText(user.reset.codeHash,hashCode(user._id,code))) return null;
    await UserModel.updateOne({_id:user._id},{$inc:{'reset.tries':-1}});
    return user;
};
const BAD_CODE="Wrong or expired code. Check it or request a new one.";

app.post("/forgot-password/verify",async(req,res)=>{
    try{
        const {email,code}=req.body || {};
        if(!await checkCode(email,code)) return res.status(400).send({message:BAD_CODE});
        res.send({message:"Code verified"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// the code is checked again here, so the password cannot be changed without it
app.post("/forgot-password/reset",async(req,res)=>{
    try{
        const {email,code,password}=req.body || {};
        if(typeof password!=='string' || password.length < 6)
            return res.status(400).send({message:"Password must be at least 6 chars"});
        const user=await checkCode(email,code);
        if(!user) return res.status(400).send({message:BAD_CODE});

        // a code works once: the filter makes sure it is still the same unused code
        const done=await UserModel.updateOne(
            {_id:user._id,'reset.codeHash':user.reset.codeHash},
            {$set:{password:await bcrypt.hash(password,10)},$unset:{reset:1}},
        );
        if(!done.modifiedCount) return res.status(400).send({message:BAD_CODE});
        res.send({message:"Password reset. You can sign in now."});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// admins who forgot their password: email + ADMIN_CODE signs them in, then they reset it in their profile
let adminFails=[]; // times of recent wrong attempts
app.post("/forgot-password/admin",async(req,res)=>{
    try{
        const {email,adminCode}=req.body || {};
        adminFails=adminFails.filter((t)=>Date.now() - t < 15 * MINUTE);
        if(adminFails.length >= 5)
            return res.status(429).send({message:"Too many wrong attempts. Try again in 15 minutes."});

        const codeOk=!!process.env.ADMIN_CODE && typeof adminCode==='string' && sameText(adminCode,process.env.ADMIN_CODE);
        const user=codeOk?await UserModel.findOne({email:cleanEmail(email),role:'admin',status:'active'}):null;
        if(!user){
            adminFails.push(Date.now());
            return res.status(403).send({message:"Wrong email or admin code"});
        }
        const token=jwt.sign({id:user._id,role:user.role},process.env.JWT_SECRET,{expiresIn:'1d'});
        res.send({user:publicUser(user),token,message:"Verified. Choose a new password below."});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

//admin 
// every /admin route needs a valid token that belongs to an admin
const adminOnly=(req,res,next)=>{
    try{
        const token=(req.headers.authorization || '').replace('Bearer ','');
        const data=jwt.verify(token,process.env.JWT_SECRET); //verify token exists
        if(data.role!=='admin')
            return res.status(403).send({message:"Admins only"});
        req.adminId=data.id;
        next();
    }
    catch {
        res.status(401).send({message:"Please sign in again"});
    }
};

const SAFE='-password -__v';

app.get("/admin/overview",adminOnly,async(req,res)=>{
    try{
        const [businesses,users,bookings]=await Promise.all([ //Promise.all runs the three database requests together instead of waiting for each one separately.
            UserModel.find({role:'business'}).select(SAFE).sort({createdAt:-1}),
            UserModel.find().select(SAFE).sort({createdAt:-1}), //Gets all business accounts, selects safe information, and sorts newest first.
            BookingModel.find().populate('customer business','uname phone businessName').sort({createdAt:-1}), //populate means instead of showing only their IDs, it shows details like username, phone, and business name.
        ]);
        const revenue=bookings.filter((b)=>b.status==='completed').reduce((sum,b)=>sum + (b.bill || 0),0);
        res.send({
            stats:{
                waiting:businesses.filter((b)=>b.status==='pending').length,
                businesses:businesses.filter((b)=>b.status==='active').length,
                revenue,
            },
            businesses,users,bookings,
        });
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// approve / reject a business, block / unblock a user
app.patch("/admin/users/:id/status",adminOnly,async(req,res)=>{
    try{
        const {status}=req.body;
        if(!['active','pending','blocked'].includes(status))
            return res.status(400).send({message:"Invalid status"});
        if(req.params.id===req.adminId)
            return res.status(400).send({message:"You cannot change your own account"});
        const user=await UserModel.findByIdAndUpdate(req.params.id,{status},{new:true}).select(SAFE);
        if(!user) return res.status(404).send({message:"User not found"});
        res.send({user,message:"Updated"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

//admin deletes user
app.delete("/admin/users/:id",adminOnly,async(req,res)=>{
    try{
        if(req.params.id===req.adminId)
            return res.status(400).send({message:"You cannot delete your own account"});
        const user=await UserModel.findByIdAndDelete(req.params.id);
        if(!user) return res.status(404).send({message:"User not found"});
        await NotificationModel.deleteMany({user:user._id});
        res.send({id:req.params.id,message:"Deleted"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

//  profile (any signed-in user) 
const authOnly=(req,res,next)=>{
    try{
        const token=(req.headers.authorization || '').replace('Bearer ','');
        const data=jwt.verify(token,process.env.JWT_SECRET);
        req.userId=data.id;
        next();
    }
    catch {
        res.status(401).send({message:"Please sign in again"});
    }
};

const omanPhone=/^(\+968\s?)?[279]\d{7}$/;

// update my own details (email and role cannot be changed here)
app.put("/profile",authOnly,async(req,res)=>{
    try{
        const {uname,phone,area,businessName,businessCategory,homeServiceKm,openHours}=req.body;
        if(!uname || uname.trim().length < 3)
            return res.status(400).send({message:"Name must be at least 3 chars"});
        if(!omanPhone.test(phone || ''))
            return res.status(400).send({message:"Enter a valid Omani number"});
        if(!area)
            return res.status(400).send({message:"Select your area"});

        const me=await UserModel.findById(req.userId);
        if(!me) return res.status(404).send({message:"User not found"});

        me.uname=uname.trim();
        me.phone=phone;
        me.area=area;
        if(me.role==='business'){
            if(businessName) me.businessName=businessName.trim();
            if(businessCategory) me.businessCategory=businessCategory;
            if(homeServiceKm!==undefined && homeServiceKm!=='') me.homeServiceKm=Number(homeServiceKm) || 0;
            if(openHours!==undefined) me.openHours=openHours.trim();
        }
        await me.save();
        res.send({user:publicUser(me),message:"Profile updated"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// reset my own password
app.patch("/profile/password",authOnly,async(req,res)=>{  //patch - updates existing record
    try{
        const {password}=req.body;
        if(!password || password.length < 6)
            return res.status(400).send({message:"Password must be at least 6 chars"});
        const hpass=await bcrypt.hash(password,10);
        const me=await UserModel.findByIdAndUpdate(req.userId,{password:hpass});
        if(!me) return res.status(404).send({message:"User not found"});
        res.send({message:"Password updated"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

//  businesses (customer side) 
const LIST_FIELDS='uname businessName businessCategory area phone homeServiceKm openHours services';

// approved businesses, optional ?category= and ?q= (matches name or a service)
app.get("/businesses",authOnly,async(req,res)=>{
    try{
        const {category,q}=req.query;
        const filter={role:'business',status:'active'};
        if(category && category!=='All') filter.businessCategory=category;
        if(q?.trim()){
            const rx=new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');
            filter.$or=[{businessName:rx},{'services.name':rx}];
        }
        const businesses=await UserModel.find(filter).select(LIST_FIELDS).sort({businessName:1});
        res.send({businesses});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

app.get("/businesses/:id",authOnly,async(req,res)=>{
    try{
        const business=await UserModel.findOne({_id:req.params.id,role:'business',status:'active'}).select(LIST_FIELDS);
        if(!business) return res.status(404).send({message:"Business not found"});
        res.send({business});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// a business replaces its whole service list (Manage Services tab)
app.put("/business/services",authOnly,async(req,res)=>{
    try{
        const me=await UserModel.findById(req.userId);
        if(!me || me.role!=='business') return res.status(403).send({message:"Business owners only"});
        const list=Array.isArray(req.body.services)?req.body.services:[];
        for(const s of list)
            if(!s.name?.trim() || !(Number(s.price) >= 0))
                return res.status(400).send({message:"Every service needs a name and a price"});
        me.services=list.map((s)=>({
            name:s.name.trim(),unit:(s.unit || 'per item').trim(),
            price:Number(s.price),description:s.description?.trim() || '',
        }));
        await me.save();
        res.send({services:me.services,message:"Services saved"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

//  bookings 
const EXPRESS_FEE=1; // OMR, laundry express option
const SCHEDULED=['Laundry','Car Wash','Home Cleaning']; // booked for a time slot, must match the client

// customer books; the bill is worked out here from the business's own prices
app.post("/bookings",authOnly,async(req,res)=>{
    try{
        const me=await UserModel.findById(req.userId);
        if(!me || me.role!=='customer') return res.status(403).send({message:"Only customers can book"});

        const {business:businessId,lines=[],location,dateTime,notes,express}=req.body;
        const business=await UserModel.findOne({_id:businessId,role:'business',status:'active'});
        if(!business) return res.status(404).send({message:"Business not found"});
        if(!location?.trim()) return res.status(400).send({message:"Enter the delivery address"});

        // scheduled services need a time in the future, the rest are ordered for right now
        let when=new Date();
        if(SCHEDULED.includes(business.businessCategory)){
            when=new Date(dateTime ?? NaN);
            if(Number.isNaN(when.getTime())) return res.status(400).send({message:"Choose a date and time"});
            if(when.getTime() <= Date.now()) return res.status(400).send({message:"Choose a date and time in the future"});
        }

        const picked=[];
        for(const l of lines){
            const qty=Math.floor(Number(l.qty));
            if(!(qty > 0)) continue;
            const svc=business.services.id(l.serviceId);
            if(!svc) return res.status(400).send({message:"A selected service no longer exists"});
            picked.push({name:svc.name,unit:svc.unit,qty,price:svc.price});
        }
        if(!picked.length) return res.status(400).send({message:"Choose at least one item"});

        const isExpress=!!express && business.businessCategory==='Laundry';
        const bill=picked.reduce((sum,l)=>sum + l.qty * l.price,0) + (isExpress?EXPRESS_FEE:0);

        const booking=await BookingModel.create({
            customer:me._id,business:business._id,
            lines:picked,
            items:picked.map((l)=>`${l.qty} x ${l.name}`).join(', '),
            location:location.trim(),
            dateTime:when,
            notes:notes?.trim(),
            express:isExpress,
            bill:Math.round(bill * 1000) / 1000,
        });
        await notify(business._id,{type:'booking',title:'New booking',
            text:`${me.uname} booked ${booking.items} (#${refNo(booking._id)})`,link:'/home',tab:'Orders'});
        res.status(201).send({booking,message:"Booking sent. The business will confirm it soon."});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// customer: my bookings / business: my orders
app.get("/bookings/mine",authOnly,async(req,res)=>{
    try{
        const me=await UserModel.findById(req.userId);
        if(!me) return res.status(404).send({message:"User not found"});
        const filter=me.role==='business'?{business:me._id}:{customer:me._id};
        const bookings=await BookingModel.find(filter)
            .populate('customer','uname phone')
            .populate('business','businessName businessCategory area')
            .sort({createdAt:-1});
        res.send({bookings});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// who may move a booking to which status
const ALLOWED={
    business:{pending:['accepted','rejected'],accepted:['completed']},
    customer:{pending:['cancelled']},
};

app.patch("/bookings/:id/status",authOnly,async(req,res)=>{
    try{
        const me=await UserModel.findById(req.userId);
        const booking=await BookingModel.findById(req.params.id);
        if(!me || !booking) return res.status(404).send({message:"Booking not found"});

        const owner=me.role==='business'?booking.business:booking.customer;
        if(String(owner)!==String(me._id)) return res.status(403).send({message:"Not your booking"});

        const {status}=req.body;
        if(!ALLOWED[me.role]?.[booking.status]?.includes(status))
            return res.status(400).send({message:`Cannot change a ${booking.status} booking to ${status}`});

        booking.status=status;
        await booking.save();

        // tell the other side of the booking
        const ref=`#${refNo(booking._id)}`;
        if(me.role==='business'){
            const said={accepted:'accepted',rejected:'declined',completed:'completed'}[status];
            await notify(booking.customer,{type:'booking',title:`Booking ${said}`,
                text:status==='completed'
                    ?`${me.businessName} completed booking ${ref}. You can rate them now.`
                    :`${me.businessName} ${said} your booking ${ref}.`,
                link:'/home',tab:'My Bookings'});
        }
        else
            await notify(booking.business,{type:'booking',title:'Booking cancelled',
                text:`${me.uname} cancelled booking ${ref}.`,link:'/home',tab:'Orders'});
        await booking.populate('customer','uname phone');
        await booking.populate('business','businessName businessCategory area');
        res.send({booking,message:"Updated"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// what a customer or business sees of their own message (priority and isRead are for the admin only)
const ownMessage=({_id,kind,subject,message,status,createdAt})=>({_id,kind,subject,message,status,createdAt});

// my own complaints, questions and suggestions with the status the admin set
app.get("/contact/mine",authOnly,async(req,res)=>{
    try{
        const messages=await MessageModel.find({user:req.userId}).sort({createdAt:-1});
        res.send({messages:messages.map(ownMessage)});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// contact us / complaints (any signed-in user)
app.post("/contact",authOnly,async(req,res)=>{
    try{
        const {name,email,subject,message,kind='complaint'}=req.body;
        if(!['complaint','question','suggestion'].includes(kind))
            return res.status(400).send({message:"Choose a valid message type"});
        if(!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim())
            return res.status(400).send({message:"All fields are required"});
        if(!/^\S+@\S+\.\S+$/.test(email))
            return res.status(400).send({message:"Enter valid email.."});

        // the sender role comes from the account, never from the request body
        const sender=await UserModel.findById(req.userId).select('role');
        const sent=await MessageModel.create({
            name:name.trim(),email,kind,subject:subject.trim(),message:message.trim(),
            user:req.userId,senderRole:sender?.role || 'guest',
        });
        // every active admin hears about a new message
        const admins=await UserModel.find({role:'admin',status:'active'}).select('_id');
        const label={complaint:'complaint',question:'question',suggestion:'suggestion'}[kind];
        await notify(admins.map((a)=>a._id),{type:'message',title:`New ${label}`,
            text:`${name.trim()}: ${subject.trim()}`,link:'/contact'});
        res.status(201).send({sent:ownMessage(sent),message:"Thank you! Your message has been sent."});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// admin: read the complaints and mark them resolved / open
app.get("/admin/messages",adminOnly,async(req,res)=>{
    try{
        const complaints=await MessageModel.find().sort({createdAt:-1});
        res.send({complaints});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

app.patch("/admin/messages/:id/status",adminOnly,async(req,res)=>{
    try{
        const {status}=req.body;
        if(!['open','resolved'].includes(status))
            return res.status(400).send({message:"Invalid status"});
        const complaint=await MessageModel.findByIdAndUpdate(req.params.id,{status,isRead:true},{new:true});
        if(!complaint) return res.status(404).send({message:"Message not found"});
        if(status==='resolved')
            await notify(complaint.user,{type:'message',title:'Message resolved',
                text:`Your ${complaint.kind||'message'} "${complaint.subject}" was marked as resolved.`,link:'/contact'});
        res.send({complaint,message:"Updated"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// notifications: each user only ever sees their own
app.get("/notifications",authOnly,async(req,res)=>{
    try{
        const notifications=await NotificationModel.find({user:req.userId}).sort({createdAt:-1}).limit(30);
        const unread=await NotificationModel.countDocuments({user:req.userId,isRead:false});
        res.send({notifications,unread});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

app.patch("/notifications/read-all",authOnly,async(req,res)=>{
    try{
        await NotificationModel.updateMany({user:req.userId,isRead:false},{isRead:true});
        res.send({message:"Updated"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

app.patch("/notifications/:id/read",authOnly,async(req,res)=>{
    try{
        if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).send({message:"Notification not found"});
        const notification=await NotificationModel.findOneAndUpdate({_id:req.params.id,user:req.userId},{isRead:true},{returnDocument:'after'});
        if(!notification) return res.status(404).send({message:"Notification not found"});
        res.send({notification});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

app.delete("/notifications/:id",authOnly,async(req,res)=>{
    try{
        if(!mongoose.isValidObjectId(req.params.id)) return res.status(404).send({message:"Notification not found"});
        const notification=await NotificationModel.findOneAndDelete({_id:req.params.id,user:req.userId});
        if(!notification) return res.status(404).send({message:"Notification not found"});
        res.send({id:req.params.id,message:"Deleted"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// reviews: a customer rates a business (1 to 5 stars)
app.post("/reviews",authOnly,async(req,res)=>{
    try{
        const {business,rating,comment}=req.body;
        const me=await UserModel.findById(req.userId).select('role uname');
        if(me?.role!=='customer')
            return res.status(403).send({message:"Only customers can leave a review"});

        const stars=Number(rating);
        if(!Number.isInteger(stars) || stars<1 || stars>5)
            return res.status(400).send({message:"Rating must be from 1 to 5"});
        if(comment && comment.length>500)
            return res.status(400).send({message:"Comment is too long"});

        if(!mongoose.isValidObjectId(business) || !(await UserModel.exists({_id:business,role:'business',status:'active'})))
            return res.status(404).send({message:"Business not found"});
        if(await ReviewModel.exists({customer:req.userId,business}))
            return res.status(409).send({message:"You already reviewed this business"});

        // only after a completed booking with this business
        const done=await BookingModel.exists({customer:req.userId,business,status:'completed'});
        if(!done)
            return res.status(403).send({message:"You can rate this business after a completed booking"});
        const created=await ReviewModel.create({customer:req.userId,business,rating:stars,comment:comment?.trim(),verified:true});
        const review=await created.populate('customer','uname'); // the page shows the name right away
        await notify(business,{type:'review',title:`New ${stars}-star review`,
            text:comment?.trim()?`${me.uname}: "${comment.trim()}"`:`${me.uname} rated your business.`,link:'/home',tab:'Reviews'});
        res.status(201).send({review,message:"Thank you for your review"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// customer: the reviews I wrote, so My Bookings knows which businesses are already rated
app.get("/reviews/mine",authOnly,async(req,res)=>{
    try{
        const reviews=await ReviewModel.find({customer:req.userId}).select('business rating comment verified reviewDate');
        res.send({reviews});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

app.get("/businesses/:id/reviews",authOnly,async(req,res)=>{
    try{
        if(!mongoose.isValidObjectId(req.params.id))
            return res.status(404).send({message:"Business not found"});
        const reviews=await ReviewModel.find({business:req.params.id}).populate('customer','uname').sort({reviewDate:-1});
        const average=reviews.length?Math.round(reviews.reduce((sum,r)=>sum + r.rating,0) / reviews.length * 10) / 10:0;
        res.send({reviews,average,count:reviews.length});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})
