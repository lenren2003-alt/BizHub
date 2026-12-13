import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import UserModel from './models/Users.js';
import 'dotenv/config';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import BookingModel from './models/Bookings.js';
import MessageModel from './models/Messages.js';
import ReviewModel from './models/Reviews.js';

const app=express();

app.use(cors());
app.use(express.json());
const PORT=process.env.PORT || 3003;

mongoose.connect(process.env.MONGO_URI)
    .then(()=>console.log("Database connected.."))
    .catch((err)=>console.log(err));

app.listen(PORT,()=>{
    console.log("Server connected at port no "+PORT)
});

const ROLE_NAME={customer:'Customer',business:'Business Owner',admin:'Admin'};

// never send the password hash back to the browser
const publicUser=(u)=>{
    const {password,__v,...rest}=u.toObject();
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

        const token=jwt.sign({id:user._id,role:user.role},process.env.JWT_SECRET,{expiresIn:'1d'});
        res.send({user:publicUser(user),token,message:"success"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

app.post("/register",async(req,res)=>{
    try{
        const {role='customer',uname,email,phone,password,area,
                businessName,businessCategory,adminCode}=req.body;

        if(!['customer','business','admin'].includes(role))
            return res.status(400).send({message:"Invalid account type"});

        if(role==='business' && (!businessName || !businessCategory))
            return res.status(400).send({message:"Business name and category are required"});

        // Admin accounts must not be open to everyone: require the secret code from .env
        if(role==='admin' && (!process.env.ADMIN_CODE || adminCode!==process.env.ADMIN_CODE))
            return res.status(403).send({message:"Invalid admin code"});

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

//admin 
// every /admin route needs a valid token that belongs to an admin
const adminOnly=(req,res,next)=>{
    try{
        const token=(req.headers.authorization || '').replace('Bearer ','');
        const data=jwt.verify(token,process.env.JWT_SECRET);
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
        const [businesses,users,bookings]=await Promise.all([
            UserModel.find({role:'business'}).select(SAFE).sort({createdAt:-1}),
            UserModel.find().select(SAFE).sort({createdAt:-1}),
            BookingModel.find().populate('customer business','uname phone businessName').sort({createdAt:-1}),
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

app.delete("/admin/users/:id",adminOnly,async(req,res)=>{
    try{
        if(req.params.id===req.adminId)
            return res.status(400).send({message:"You cannot delete your own account"});
        const user=await UserModel.findByIdAndDelete(req.params.id);
        if(!user) return res.status(404).send({message:"User not found"});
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
app.patch("/profile/password",authOnly,async(req,res)=>{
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

// customer books; the bill is worked out here from the business's own prices
app.post("/bookings",authOnly,async(req,res)=>{
    try{
        const me=await UserModel.findById(req.userId);
        if(!me || me.role!=='customer') return res.status(403).send({message:"Only customers can book"});

        const {business:businessId,lines=[],location,dateTime,notes,express}=req.body;
        const business=await UserModel.findOne({_id:businessId,role:'business',status:'active'});
        if(!business) return res.status(404).send({message:"Business not found"});
        if(!location?.trim()) return res.status(400).send({message:"Enter the delivery address"});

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
            dateTime:dateTime?new Date(dateTime):new Date(),
            notes:notes?.trim(),
            express:isExpress,
            bill:Math.round(bill * 1000) / 1000,
        });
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
        await booking.populate('customer','uname phone');
        await booking.populate('business','businessName businessCategory area');
        res.send({booking,message:"Updated"});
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
        await MessageModel.create({
            name:name.trim(),email,kind,subject:subject.trim(),message:message.trim(),
            user:req.userId,senderRole:sender?.role || 'guest',
        });
        res.status(201).send({message:"Thank you! Your message has been sent."});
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
        res.send({complaint,message:"Updated"});
    }
    catch(error){
        res.status(500).send({message:error.message});
    }
})

// reviews: a customer rates a business (1 to 5 stars)
app.post("/reviews",authOnly,async(req,res)=>{
    try{
        const {business,rating,comment}=req.body;
        const me=await UserModel.findById(req.userId).select('role');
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

        // verified = the customer really had a completed booking with this business
        const done=await BookingModel.exists({customer:req.userId,business,status:'completed'});
        const review=await ReviewModel.create({customer:req.userId,business,rating:stars,comment:comment?.trim(),verified:!!done});
        res.status(201).send({review,message:"Thank you for your review"});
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
