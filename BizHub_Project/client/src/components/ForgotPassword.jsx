import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert } from 'reactstrap';
import Header from './Header';

// UI only in this version: no code is sent and no password is changed on the server.
// Any 6 digits unlock step 3 so the screen can be demonstrated.
const LEN = 6;
const RESEND = 45;
const mask = (v) => v.includes('@') ? `${v[0]}${'\u2022'.repeat(3)}@${v.split('@')[1]}` : `${'\u2022'.repeat(4)}${v.slice(-4)}`;

const Step = ({ n, title, done }) => (
    <div className='fp-step'>
        <span className={'fp-num' + (done ? ' done' : '')}>{done ? '✓' : n}</span>
        <span className='fp-step-title'>{title}</span>
    </div>
);

const ForgotPassword = () => {
    const navigate = useNavigate();
    const boxes = useRef([]);

    // step 1
    const [id, setId] = useState('');
    const [email, setEmail] = useState('');        // the account the code was sent to
    const [sentText, setSentText] = useState('');
    const [wait, setWait] = useState(0);            // seconds until "Resend" is allowed
    // step 2
    const [digits, setDigits] = useState(Array(LEN).fill(''));
    const [verified, setVerified] = useState(false);
    // step 3
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');

    const [error, setError] = useState({ step: 0, text: '' });
    const [done, setDone] = useState('');

    // resend countdown
    useEffect(() => {
        if (wait <= 0) return;
        const t = setTimeout(() => setWait(w => w - 1), 1000);
        return () => clearTimeout(t);
    }, [wait]);

    const send = (e) => {
        e?.preventDefault();
        setError({ step: 0, text: '' });
        const v = id.trim();
        if (!v) return setError({ step: 1, text: 'Enter your email or phone number.' });
        if (!/^\S+@\S+\.\S+$/.test(v) && v.replace(/\D/g, '').length < 8)
            return setError({ step: 1, text: 'Enter a valid email or phone number.' });
        setEmail(v);
        setSentText(`Code sent to ${mask(v)}`);
        setWait(RESEND);
        setDigits(Array(LEN).fill(''));
        setVerified(false);
        setTimeout(() => boxes.current[0]?.focus(), 0);
    };

    const verify = () => setVerified(true);

    // typing in the code boxes: one digit per box, jump to the next, check when full
    const setDigit = (i, raw) => {
        const v = raw.replace(/\D/g, '');
        if (!v && raw) return;
        const next = [...digits];
        if (v.length > 1) {                               // pasted the whole code
            v.slice(0, LEN - i).split('').forEach((d, k) => { next[i + k] = d; });
        } else {
            next[i] = v;
        }
        setDigits(next);
        setVerified(false);
        const firstEmpty = next.findIndex(d => !d);
        if (v && firstEmpty !== -1) boxes.current[firstEmpty]?.focus();
        if (firstEmpty === -1) verify();
    };

    const onKey = (i, e) => {
        if (e.key === 'Backspace' && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
        if (e.key === 'ArrowLeft' && i > 0) boxes.current[i - 1]?.focus();
        if (e.key === 'ArrowRight' && i < LEN - 1) boxes.current[i + 1]?.focus();
    };

    const reset = (e) => {
        e.preventDefault();
        setError({ step: 0, text: '' });
        if (password.length < 6) return setError({ step: 3, text: 'Password must be at least 6 chars.' });
        if (password !== confirm) return setError({ step: 3, text: 'Passwords must match.' });
        setDone('Password reset. You can sign in now.');
        setTimeout(() => navigate('/', { replace: true }), 2500);
    };

    const mmss = `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, '0')}`;

    return (
        <div className='bh-page'>
            <Header />
            <main className='auth-main auth-center'>
                <h1 className='auth-title text-center'>Forgot your password ?</h1>
                <p className='auth-subtitle text-center'>Reset it right here in three quick steps</p>

                <div className='auth-card fp-card'>
                    {done ? (
                        <div className='text-center py-4'>
                            <Alert color='success' className='d-inline-block'>{done}</Alert>
                            <div><Link to='/' className='bh-link fw-bold'>Go to sign in</Link></div>
                        </div>
                    ) : (
                    <div className='fp-grid'>
                        <div>
                            {/* step 1 */}
                            <Step n={1} title='Enter your email or phone' done={!!email} />
                            <form className='fp-send' onSubmit={send}>
                                <input className='form-control bh-input fp-input' placeholder='user@gmail.com' value={id}
                                    onChange={e => setId(e.target.value)} aria-label='Email or phone' />
                                <button type='submit' className='fp-send-btn' disabled={!!email && wait > 0}>
                                    Send code
                                </button>
                            </form>
                            {sentText && <span className='fp-sent'>✓ {sentText}</span>}
                            {error.step === 1 && <p className='bh-error'>{error.text}</p>}

                            {/* step 2 */}
                            <div className={'fp-block' + (email ? '' : ' fp-locked')}>
                                <Step n={2} title={`Enter the ${LEN}-digit security code`} done={verified} />
                                <div className='otp'>
                                    {digits.map((d, i) => (
                                        <input key={i} ref={el => (boxes.current[i] = el)} value={d}
                                            className={'otp-box' + (verified ? ' ok' : '')}
                                            inputMode='numeric' autoComplete={i === 0 ? 'one-time-code' : 'off'}
                                            maxLength={i === 0 ? LEN : 1} disabled={!email}
                                            aria-label={`Digit ${i + 1}`}
                                            onChange={e => setDigit(i, e.target.value)} onKeyDown={e => onKey(i, e)}
                                            onFocus={e => e.target.select()} />
                                    ))}
                                </div>
                                {error.step === 2 && <p className='bh-error'>{error.text}</p>}
                                {email && (
                                    <div className='fp-resend'>
                                        Didn't get it?{' '}
                                        {wait > 0
                                            ? <span className='fp-resend-link disabled'>Resend code in {mmss}</span>
                                            : <button type='button' className='fp-resend-link' onClick={send}>Resend code</button>}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* step 3 */}
                        <form className={verified ? '' : 'fp-locked'} onSubmit={reset}>
                            <Step n={3} title='Choose a new password' />
                            <label className='fp-label' htmlFor='np'>New password</label>
                            <input id='np' type='password' className='form-control bh-input fp-input mb-3' placeholder='At least 6 characters'
                                value={password} onChange={e => setPassword(e.target.value)} disabled={!verified} />
                            <label className='fp-label' htmlFor='cp'>Confirm password</label>
                            <input id='cp' type='password' className='form-control bh-input fp-input mb-3' placeholder='Re-enter new password'
                                value={confirm} onChange={e => setConfirm(e.target.value)} disabled={!verified} />
                            {error.step === 3 && <Alert color='danger' className='py-2'>{error.text}</Alert>}
                            <button type='submit' className='btn bh-btn w-100 fp-reset-btn' disabled={!verified}>
                                Reset password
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
