import { Alert, Button, FormGroup, Spinner } from 'reactstrap';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { LoginValidation } from '../validations/LoginValidation';
import { login, clearMessage } from '../features/UserSlice';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Header from './Header';

const ROLES = [
    { key: 'customer', label: 'Customer', title: 'Sign In As a Customer',
      text: 'Find businesses by distance, book home service or a shop visit, track and rate your orders.' },
    { key: 'business', label: 'Business Owner', title: 'Sign In As a Business Owner',
      text: 'Manage your orders and services, and set where you deliver.' },
    { key: 'admin', label: 'Admin', title: 'Sign In As an Admin',
      text: 'Approve businesses, manage users and keep the listings trustworthy.' },
];

const Login = () => {
    const [role, setRole] = useState('customer');
    const current = ROLES.find(r => r.key === role);
    const { isLoading, isError, message } = useSelector((state) => state.user);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    // don't show an old error from the register page
    useEffect(() => { dispatch(clearMessage()); }, [dispatch, role]);

    const handleLogin = async (values, { resetForm }) => {
        dispatch(clearMessage());
        const result = await dispatch(login({ ...values, role }));
        if (login.fulfilled.match(result)) {
            resetForm();
            navigate("/home", { replace: true });
        }
    }

    return (
        <div className='bh-page'>
            <Header />
            <main className='auth-main auth-center'>
                <h1 className='auth-title text-center'>{current.title}</h1>
                <p className='auth-subtitle text-center'>{current.text}</p>

                <div className='auth-card auth-card-narrow'>
                    <div className='bh-tabs'>
                        {ROLES.map(r => (
                            <button key={r.key} type='button'
                                className={'bh-tab' + (role === r.key ? ' active' : '')}
                                onClick={() => setRole(r.key)}>
                                {r.label}
                            </button>
                        ))}
                    </div>
                    <Formik
                        initialValues={{ email: '', password: '' }}
                        validationSchema={LoginValidation}
                        onSubmit={handleLogin}
                    >
                        <Form>
                            {isError && (<Alert color="danger" className='py-2'>{message}</Alert>)}
                            <FormGroup className='mb-2'>
                                <Field name="email" type="email" placeholder="Enter your registered email" className='form-control bh-input' />
                                <ErrorMessage name="email" component="p" className='bh-error' />
                            </FormGroup>
                            <FormGroup className='mb-1'>
                                <Field name="password" type="password" placeholder="Enter your password" className='form-control bh-input' />
                                <ErrorMessage name="password" component="p" className='bh-error' />
                            </FormGroup>
                            <div className='text-end mb-2'>
                                <Link to="/forgot" className='bh-link'>Forgot Password</Link>
                            </div>
                            <Button type="submit" className='bh-btn w-100' disabled={isLoading}>
                                {isLoading ? <Spinner size="sm" /> : "Sign In"}
                            </Button>
                            <div className='auth-switch'>
                                Don't have an account ? <Link to="/register" state={{ role }} className='bh-link fw-bold'>Register</Link>
                            </div>
                        </Form>
                    </Formik>
                </div>
            </main>
        </div>
    )
}
export default Login;
