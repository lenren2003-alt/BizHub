import { Formik, Form, Field, ErrorMessage } from 'formik';
import { Alert, Button, FormGroup, Spinner } from 'reactstrap';
import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { RegistrationValidation } from '../validations/RegistrationValidation';
import { register, clearMessage } from '../features/UserSlice';
import { AREAS, CATEGORIES } from '../constants/areas';
import Header from './Header';

const TABS = [
    { key: 'customer', label: 'Customer' },
    { key: 'business', label: 'Business Owner' },
    { key: 'admin', label: 'Admin' },
];

const COPY = {
    customer: { title: 'Create your account', text: 'Find businesses near you, book home service or a shop visit, and track and rate your orders.' },
    business: { title: 'Register your business', text: 'BizHub Oman connects small businesses with customers in their wilayat. Customers see what is close by, businesses take orders and set where they deliver, and admins keep the listings trustworthy.' },
    admin: { title: 'Admin access', text: 'Admins approve businesses, manage users and keep the listings trustworthy. An admin code is required.' },
};

const initialFor = {
    customer: { uname: '', email: '', phone: '', password: '', cpassword: '', area: '' },
    business: { uname: '', businessName: '', businessCategory: '', email: '', phone: '', password: '', cpassword: '', area: '' },
    admin: { uname: '', email: '', phone: '', password: '', cpassword: '', area: '', adminCode: '' },
};

const TextField = ({ name, type = 'text', placeholder }) => (
    <FormGroup className='mb-2'>
        <Field name={name} type={type} placeholder={placeholder} className='form-control bh-input' />
        <ErrorMessage name={name} component="p" className='bh-error' />
    </FormGroup>
);

const Registration = () => {
    const { isLoading, isError, message } = useSelector((state) => state.user);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const [role, setRole] = useState(location.state?.role || 'customer');
    const [done, setDone] = useState('');

    useEffect(() => { dispatch(clearMessage()); }, [dispatch, role]);

    const handleRegister = async (values, { resetForm }) => {
        dispatch(clearMessage());
        const { cpassword, ...data } = values;           // confirm password is only for the browser
        const result = await dispatch(register({ ...data, role }));
        if (register.fulfilled.match(result)) {
            resetForm();
            if (role === 'business') {
                setDone(result.payload.message);          // pending approval: tell them, then go to sign in
                setTimeout(() => navigate("/", { replace: true }), 2500);
            } else {
                navigate("/", { replace: true });
            }
        }
    }

    return (
        <div className='bh-page'>
            <Header />
            <main className='auth-main'>
                <div className='row align-items-center g-4 auth-split'>
                    <div className='col-12 col-md-5'>
                        <h1 className='auth-title'>{COPY[role].title}</h1>
                        <p className='auth-text'>{COPY[role].text}</p>
                    </div>

                    <div className='col-12 col-md-7 col-lg-6 offset-lg-1'>
                        <div className='auth-card'>
                            <div className='bh-tabs'>
                                {TABS.map(t => (
                                    <button key={t.key} type='button'
                                        className={'bh-tab' + (role === t.key ? ' active' : '')}
                                        onClick={() => { setRole(t.key); setDone(''); }}>
                                        {t.label}
                                    </button>
                                ))}
                            </div>

                            <Formik
                                key={role}
                                initialValues={initialFor[role]}
                                validationSchema={RegistrationValidation[role]}
                                onSubmit={handleRegister}
                            >
                                <Form>
                                    {isError && (<Alert color="danger" className='py-2'>{message}</Alert>)}
                                    {done && (<Alert color="success" className='py-2'>{done}</Alert>)}

                                    <TextField name="uname" placeholder="Enter your Full Name" />
                                    {role === 'business' && (
                                        <>
                                            <TextField name="businessName" placeholder="Enter your business Name" />
                                            <FormGroup className='mb-2'>
                                                <Field as="select" name="businessCategory" className='form-select bh-input'>
                                                    <option value="">Select business category</option>
                                                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                                </Field>
                                                <ErrorMessage name="businessCategory" component="p" className='bh-error' />
                                            </FormGroup>
                                        </>
                                    )}
                                    <TextField name="email" type="email" placeholder={role === 'business' ? 'Enter your business email' : 'Enter your email'} />
                                    <TextField name="phone" placeholder="Enter your phone number" />
                                    <TextField name="password" type="password" placeholder="Enter your password" />
                                    <TextField name="cpassword" type="password" placeholder="Re-enter to confirm your password" />
                                    <FormGroup className='mb-2'>
                                        <Field as="select" name="area" className='form-select bh-input'>
                                            <option value="">Select Area</option>
                                            {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                                        </Field>
                                        <ErrorMessage name="area" component="p" className='bh-error' />
                                    </FormGroup>
                                    {role === 'admin' && <TextField name="adminCode" type="password" placeholder="Enter the admin code" />}

                                    <Button type='submit' className='bh-btn w-100' disabled={isLoading || !!done}>
                                        {isLoading ? <Spinner size="sm" /> : "Register"}
                                    </Button>
                                    <div className='auth-switch'>
                                        Already have an account ? <Link to="/" state={{ role }} className='bh-link fw-bold'>Sign in</Link>
                                    </div>
                                </Form>
                            </Formik>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Registration;
