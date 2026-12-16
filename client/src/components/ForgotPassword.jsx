import {useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {useDispatch} from 'react-redux';
import {Alert,Spinner} from 'reactstrap';
import {sendCode,verifyCode,resetWithCode,verifyAdmin} from '../features/UserSlice';
import Header from './Header';

// Customers and businesses get a code by email. Admins verify with the admin code and
// are signed in, then reset the password from their profile.
const LEN=6;
const RESEND=45;

const Step=({n,title,done})=>(
    <div className='fp-step'>
        <span className={'fp-num'+(done?' done':'')}>{done?'✓':n}</span>
        <span className='fp-step-title'>{title}</span>
    </div>
);

const AdminVerify=()=>{
    const dispatch=useDispatch();
    const [email,setEmail]=useState('');
    const [adminCode,setAdminCode]=useState('');
    const [error,setError]=useState('');
    const [busy,setBusy]=useState(false);

    const submit=async(e)=>{
        e.preventDefault();
        setError('');
        if(!email.trim()||!adminCode) return setError('Enter your email and the admin code.');
        setBusy(true);
        const result=await dispatch(verifyAdmin({email,adminCode}));
        // when it works the admin is signed in and App moves them to the profile page
        if(verifyAdmin.rejected.match(result)){
            setError(result.payload);
            setBusy(false);
        }
    };

    return(
        <form onSubmit={submit}>
            <label className='fp-label' htmlFor='ae'>Admin email</label>
            <input id='ae' type='email' className='form-control bh-input mb-3' placeholder='Enter your registered email'
                value={email} onChange={(e)=>setEmail(e.target.value)}/>
            <label className='fp-label' htmlFor='ac'>Admin code</label>
            <input id='ac' type='password' className='form-control bh-input mb-3' placeholder='Enter the admin code' autoComplete='off'
                value={adminCode} onChange={(e)=>setAdminCode(e.target.value)}/>
            {error&&<Alert color='danger' className='py-2'>{error}</Alert>}
            <button type='submit' className='btn bh-btn w-100' disabled={busy}>
                {busy?<Spinner size='sm'/>:'Verify'}
            </button>
            <div className='auth-switch text-center mt-2'>
                Remembered it? <Link to='/' className='bh-link fw-bold'>Sign in</Link>
            </div>
        </form>
    );
};

const ForgotPassword=()=>{
    const navigate=useNavigate();
    const dispatch=useDispatch();
    const location=useLocation();
    const [isAdmin,setIsAdmin]=useState(location.state?.role==='admin');
    const [busy,setBusy]=useState(0); // the step that is waiting for the server
    const boxes=useRef([]);

    // step 1
    const [id,setId]=useState('');
    const [email,setEmail]=useState(''); // the account the code was sent to
    const [sentText,setSentText]=useState('');
    const [wait,setWait]=useState(0); // seconds until "Resend" is allowed
    // step 2
    const [digits,setDigits]=useState(Array(LEN).fill(''));
    const [verified,setVerified]=useState(false);
    // step 3
    const [password,setPassword]=useState('');
    const [confirm,setConfirm]=useState('');

    const [error,setError]=useState({step:0,text:''});
    const [done,setDone]=useState('');

    // go to the first code box once it is enabled again
    const [focusKey,setFocusKey]=useState(0);
    useEffect(()=>{
        if(focusKey) boxes.current[0]?.focus();
    },[focusKey]);

    // resend countdown
    useEffect(()=>{
        if(wait <= 0) return;
        const t=setTimeout(()=>setWait((w)=>w - 1),1000);
        return()=>clearTimeout(t);
    },[wait]);

    const send=async(e)=>{
        e?.preventDefault();
        setError({step:0,text:''});
        const v=id.trim();
        if(!/^\S+@\S+\.\S+$/.test(v)) return setError({step:1,text:'Enter a valid email.'});
        setBusy(1);
        const result=await dispatch(sendCode({email:v}));
        setBusy(0);
        if(sendCode.rejected.match(result)) return setError({step:1,text:result.payload});
        setEmail(v);
        setSentText(result.payload.message);
        setWait(RESEND);
        setDigits(Array(LEN).fill(''));
        setVerified(false);
        setFocusKey((k)=>k + 1);
    };

    const verify=async(code)=>{
        setError({step:0,text:''});
        setBusy(2);
        const result=await dispatch(verifyCode({email,code}));
        setBusy(0);
        if(verifyCode.fulfilled.match(result)) return setVerified(true);
        setError({step:2,text:result.payload});
        setDigits(Array(LEN).fill(''));
        setFocusKey((k)=>k + 1);
    };

    // typing in the code boxes: one digit per box, jump to the next, check when full
    const setDigit=(i,raw)=>{
        const v=raw.replace(/\D/g,'');
        if(!v&&raw) return;
        const next=[...digits];
        if(v.length > 1){ // pasted the whole code
            v.slice(0,LEN - i).split('').forEach((d,k)=>{
                next[i + k]=d;
            });
        }
        else{
            next[i]=v;
        }
        setDigits(next);
        setVerified(false);
        const firstEmpty=next.findIndex((d)=>!d);
        if(v&&firstEmpty!==-1) boxes.current[firstEmpty]?.focus();
        if(firstEmpty===-1) verify(next.join(''));
    };

    const onKey=(i,e)=>{
        if(e.key==='Backspace'&&!digits[i]&&i > 0) boxes.current[i - 1]?.focus();
        if(e.key==='ArrowLeft'&&i > 0) boxes.current[i - 1]?.focus();
        if(e.key==='ArrowRight'&&i < LEN - 1) boxes.current[i + 1]?.focus();
    };

    const reset=async(e)=>{
        e.preventDefault();
        setError({step:0,text:''});
        if(password.length < 6) return setError({step:3,text:'Password must be at least 6 chars.'});
        if(password!==confirm) return setError({step:3,text:'Passwords must match.'});
        setBusy(3);
        const result=await dispatch(resetWithCode({email,code:digits.join(''),password}));
        setBusy(0);
        if(resetWithCode.rejected.match(result)){
            // the code may have expired meanwhile: go back to step 2 so a new one can be requested
            setVerified(false);
            setDigits(Array(LEN).fill(''));
            setFocusKey((k)=>k + 1);
            return setError({step:2,text:result.payload});
        }
        setDone(result.payload.message);
        setTimeout(()=>navigate('/',{replace:true}),2500);
    };

    const mmss=`${Math.floor(wait / 60)}:${String(wait % 60).padStart(2,'0')}`;

    return(
        <div className='bh-page'>
            <Header/>
            <main className='auth-main auth-center'>
                <h1 className='auth-title text-center'>Forgot your password ?</h1>
                <p className='auth-subtitle text-center'>
                    {isAdmin?'Verify with the admin code, then choose a new password in your profile':'Reset it right here in three quick steps'}
                </p>

                <div className={'auth-card '+(isAdmin?'auth-card-narrow':'fp-card')}>
                    {!done&&(
                        <div className='bh-tabs'>
                            <button type='button' className={'bh-tab'+(isAdmin?'':' active')} onClick={()=>setIsAdmin(false)}>
                                Customer / Business
                            </button>
                            <button type='button' className={'bh-tab'+(isAdmin?' active':'')} onClick={()=>setIsAdmin(true)}>
                                Admin
                            </button>
                        </div>
                    )}
                    {isAdmin?<AdminVerify/>:done?(
                        <div className='text-center py-4'>
                            <Alert color='success' className='d-inline-block'>{done}</Alert>
                            <div><Link to='/' className='bh-link fw-bold'>Go to sign in</Link></div>
                        </div>
                    ):(
                    <div className='fp-grid'>
                        <div>
                            {/* step 1 */}
                            <Step n={1} title='Enter your email' done={!!email}/>
                            <form className='fp-send' onSubmit={send}>
                                <input className='form-control bh-input fp-input' placeholder='user@gmail.com' value={id} disabled={verified}
                                    onChange={(e)=>setId(e.target.value)} aria-label='Email'/>
                                <button type='submit' className='fp-send-btn' disabled={busy===1||verified||(!!email&&wait > 0)}>
                                    {busy===1?<Spinner size='sm'/>:'Send code'}
                                </button>
                            </form>
                            {sentText&&<span className='fp-sent'>✓ {sentText}</span>}
                            {error.step===1&&<p className='bh-error'>{error.text}</p>}

                            {/* step 2 */}
                            <div className={'fp-block'+(email?'':' fp-locked')}>
                                <Step n={2} title={`Enter the ${LEN}-digit security code`} done={verified}/>
                                <div className='otp'>
                                    {digits.map((d,i)=>(
                                        <input key={i} ref={(el)=>(boxes.current[i]=el)} value={d}
                                            className={'otp-box'+(verified?' ok':'')}
                                            inputMode='numeric' autoComplete={i===0?'one-time-code':'off'}
                                            maxLength={i===0?LEN:1} disabled={!email||verified||busy===2}
                                            aria-label={`Digit ${i + 1}`}
                                            onChange={(e)=>setDigit(i,e.target.value)} onKeyDown={(e)=>onKey(i,e)}
                                            onFocus={(e)=>e.target.select()}/>
                                    ))}
                                </div>
                                {error.step===2&&<p className='bh-error'>{error.text}</p>}
                                {email&&!verified&&(
                                    <div className='fp-resend'>
                                        Didn't get it?{' '}
                                        {wait > 0
                                            ?<span className='fp-resend-link disabled'>Resend code in {mmss}</span>
                                            :<button type='button' className='fp-resend-link' onClick={send}>Resend code</button>}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* step 3 */}
                        <form className={verified?'':'fp-locked'} onSubmit={reset}>
                            <Step n={3} title='Choose a new password'/>
                            <label className='fp-label' htmlFor='np'>New password</label>
                            <input id='np' type='password' className='form-control bh-input fp-input mb-3' placeholder='At least 6 characters'
                                value={password} onChange={(e)=>setPassword(e.target.value)} disabled={!verified}/>
                            <label className='fp-label' htmlFor='cp'>Confirm password</label>
                            <input id='cp' type='password' className='form-control bh-input fp-input mb-3' placeholder='Re-enter new password'
                                value={confirm} onChange={(e)=>setConfirm(e.target.value)} disabled={!verified}/>
                            {error.step===3&&<Alert color='danger' className='py-2'>{error.text}</Alert>}
                            <button type='submit' className='btn bh-btn w-100 fp-reset-btn' disabled={!verified||busy===3}>
                                {busy===3?<Spinner size='sm'/>:'Reset password'}
                            </button>
                            <div className='auth-switch text-center mt-2'>
                                Remembered it? <Link to='/' className='bh-link fw-bold'>Sign in</Link>
                            </div>
                        </form>
                    </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default ForgotPassword;
