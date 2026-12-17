// sends the password reset emails. Gmail by default; set EMAIL_HOST / EMAIL_PORT for another provider
import nodemailer from 'nodemailer';

export const mailReady=()=>!!(process.env.EMAIL_USER && process.env.EMAIL_PASS);

let transport;
const getTransport=()=>{
    const port=Number(process.env.EMAIL_PORT || 465);
    transport??=nodemailer.createTransport({
        host:process.env.EMAIL_HOST || 'smtp.gmail.com',
        port,
        secure:port===465,
        // Google shows app passwords with spaces between the letters
        auth:{user:process.env.EMAIL_USER.trim(),pass:process.env.EMAIL_PASS.replace(/\s/g,'')},
    });
    return transport;
};

export const sendResetCode=(to,code,minutes)=>getTransport().sendMail({
    from:{name:'BizHub Oman',address:process.env.EMAIL_USER.trim()},
    to,
    subject:'Your BizHub password reset code',
    text:`Your BizHub Oman password reset code is ${code}\n\nIt works for ${minutes} minutes. If you did not ask for it, ignore this email and your password stays the same.`,
    html:`<div style="font-family:Arial,sans-serif;max-width:440px;margin:auto;color:#222">
        <h2>Reset your password</h2>
        <p>Enter this code on the BizHub Oman website:</p>
        <p style="font-size:32px;font-weight:bold;letter-spacing:8px;margin:24px 0">${code}</p>
        <p>It works for ${minutes} minutes. If you did not ask for it, ignore this email and your password stays the same.</p>
    </div>`,
});
