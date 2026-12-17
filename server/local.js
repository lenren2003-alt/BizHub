// npm run dev : starts everything the API needs on this computer.
// If MONGO_URI points at localhost and nothing is running there, a local MongoDB is started
// (downloaded once, data kept in server/.local-db). Any other MONGO_URI is used as it is.
import 'dotenv/config';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const uri=process.env.MONGO_URI;

if(!uri || !process.env.JWT_SECRET){
    console.error("MONGO_URI or JWT_SECRET is missing. Copy server/.env.example to server/.env and fill it in.");
    process.exit(1);
}

const run=(file,args=[])=>spawn(process.execPath,[path.join(here,file),...args],{cwd:here,stdio:'inherit'});

const isOpen=(port)=>new Promise((resolve)=>{
    const s=net.connect({port,host:'127.0.0.1'});
    s.once('connect',()=>{s.destroy();resolve(true);});
    s.once('error',()=>resolve(false));
});

let db;
const local=uri.match(/^mongodb:\/\/(?:localhost|127\.0\.0\.1)(?::(\d+))?(?:\/|$)/);
const port=Number(local?.[1] || 27017);

if(local && !(await isOpen(port))){
    const {MongoMemoryServer}=await import('mongodb-memory-server-core');
    const dbPath=path.join(here,'.local-db');
    const firstRun=!fs.existsSync(path.join(dbPath,'.seeded'));
    fs.mkdirSync(dbPath,{recursive:true});

    console.log("Starting local MongoDB (the first run downloads it, this can take a few minutes)...");
    try{
        db=await MongoMemoryServer.create({instance:{port,ip:'127.0.0.1',dbPath,storageEngine:'wiredTiger',portGeneration:false,launchTimeout:60000}});
    }
    catch(error){
        console.error("Could not start the local MongoDB: "+error.message);
        process.exit(1);
    }
    console.log("Local MongoDB ready on port "+port);

    if(firstRun){
        console.log("Adding demo data...");
        const code=await new Promise((resolve)=>run('seed.js').once('exit',resolve));
        if(code===0) fs.writeFileSync(path.join(dbPath,'.seeded'),'');
    }
}

// the database stays up while nodemon restarts the API after each code change
const api=run('node_modules/nodemon/bin/nodemon.js',['index.js']);

let stopping=false;
const stop=async(code=0)=>{
    if(stopping) return;
    stopping=true;
    api.kill();
    await db?.stop({doCleanup:false});
    process.exit(code);
};
process.on('SIGINT',()=>stop());
process.on('SIGTERM',()=>stop());
api.once('exit',(code)=>stop(code ?? 0));
