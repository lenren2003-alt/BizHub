// npm run create-admin : the only way to add an admin account (there is no admin registration on the website)
import 'dotenv/config';
import readline from 'node:readline/promises';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import UserModel from './models/Users.js';

const rl=readline.createInterface({input:process.stdin,output:process.stdout});

try{
    await mongoose.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:8000});
    const uname=(await rl.question("Full name: ")).trim();
    const email=(await rl.question("Email: ")).trim().toLowerCase();
    const password=await rl.question("Password (at least 6 characters): ");

    if(uname.length < 3) throw new Error("Name must be at least 3 chars");
    if(!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a valid email");
    if(password.length < 6) throw new Error("Password must be at least 6 chars");
    if(await UserModel.exists({email})) throw new Error("This email already has an account");

    await UserModel.create({role:'admin',uname,email,password:await bcrypt.hash(password,10)});
    console.log("Admin created. You can sign in now.");
}
catch(error){
    console.error("Admin not created: "+error.message);
    process.exitCode=1;
}
finally{
    rl.close();
    await mongoose.disconnect();
}
