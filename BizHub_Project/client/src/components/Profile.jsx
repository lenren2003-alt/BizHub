import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, FormGroup, Spinner } from 'reactstrap';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { updateProfile, resetPassword, resetStatus } from '../features/UserSlice';
import { ProfileValidation, PasswordValidation } from '../validations/ProfileValidation';
import { AREAS, CATEGORIES } from '../constants/areas';
import Header from './Header';
import Footer from './Footer';
import { BusinessLogo } from './shared';
import AdminProfile from './AdminProfile';

const ROLE_LABEL = { customer: 'customer', business: 'business owner', admin: 'admin' };

const Profile = () => {
    const user = useSelector((state) => state.user.user);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [info, setInfo] = useState({ type: '', text: '' });      // message for the details card
    const [pwdInfo, setPwdInfo] = useState({ type: '', text: '' }); // message for the password card

    // same guard as Home: if the user signs out, go back to login
    useEffect(() => {
        if (!user?.email)
            navigate("/");
    }, [user, navigate])

    const handleSave = async (values, { setSubmitting }) => {
        setInfo({ type: '', text: '' });
        const result = await dispatch(updateProfile(values));
        setInfo(updateProfile.fulfilled.match(result)
            ? { type: 'success', text: result.payload.message }
            : { type: 'danger', text: result.payload });
        setSubmitting(false);
    }

    const handleReset = async (values, { resetForm, setSubmitting }) => {
        setPwdInfo({ type: '', text: '' });
        const result = await dispatch(resetPassword({ password: values.password }));
        if (resetPassword.fulfilled.match(result)) {
            resetForm();
            setPwdInfo({ type: 'success', text: result.payload.message });
        } else {
            setPwdInfo({ type: 'danger', text: result.payload });
        }
        setSubmitting(false);
    }

    if (!user?.email) return null;

    return (
        <div className='bh-page'>
            <Header showNav />
            {user.role === 'admin' ? <AdminProfile /> : (
            <main className='auth-main profile-main'>
                <div className='profile-grid'>
                    <div className='auth-card profile-card'>
                        <h2 className='profile-heading'>Personal Information</h2>
                        <div className='profile-body'>
                            <div className='profile-avatar-col'>
                                <div className={'profile-avatar' + (user.role === 'business' ? ' profile-logo' : '')}>
                                    {user.role === 'business' ? <BusinessLogo category={user.businessCategory} size={72} /> : <svg width='64' height='64' viewBox='0 0 24 24' fill='none' stroke='currentColor'
                                        strokeWidth='1.6' strokeLinecap='round' strokeLinejoin='round'>
                                        <circle cx='12' cy='8' r='4' /><path d='M4 21c0-4 3.6-7 8-7s8 3 8 7' />
                                    </svg>}
                                </div>
                                <strong className='profile-name'>{user.role === 'business' ? user.businessName : user.uname}</strong>
                                <span className='profile-role'>({ROLE_LABEL[user.role]})</span>
                            </div>

                            <Formik
                                enableReinitialize
                                initialValues={{
                                    uname: user.uname || '',
                                    email: user.email || '',
                                    phone: user.phone || '',
                                    area: user.area || '',
                                    businessName: user.businessName || '',
                                    businessCategory: user.businessCategory || '',
                                    homeServiceKm: user.homeServiceKm ?? '',
                                    openHours: user.openHours || '',
                                }}
                                validationSchema={ProfileValidation}
                                onSubmit={handleSave}
                            >
                                {({ isSubmitting }) => (
                                    <Form className='profile-form'>
                                        {info.text && (<Alert color={info.type} className='py-2'>{info.text}</Alert>)}
                                        <FormGroup className='mb-2'>
                                            <Field name="uname" placeholder="Full name" className='form-control bh-input' />
                                            <ErrorMessage name="uname" component="p" className='bh-error' />
                                        </FormGroup>
                                        {user.role === 'business' && (
                                            <>
                                                <FormGroup className='mb-2'>
                                                    <Field name="businessName" placeholder="Business name" className='form-control bh-input' />
                                                </FormGroup>
                                                <FormGroup className='mb-2'>
                                                    <Field as="select" name="businessCategory" className='form-select bh-input'>
                                                        <option value="">Select business category</option>
                                                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                                    </Field>
                                                </FormGroup>
                                            </>
                                        )}
                                        <FormGroup className='mb-2'>
                                            {/* email is the login id, so it is shown but not editable */}
                                            <Field name="email" type="email" className='form-control bh-input' disabled />
                                        </FormGroup>
                                        <FormGroup className='mb-2'>
                                            <Field name="phone" placeholder="Phone number" className='form-control bh-input' />
                                            <ErrorMessage name="phone" component="p" className='bh-error' />
                                        </FormGroup>
                                        {user.role === 'business' && (
                                            <div className='row g-2 mb-2'>
                                                <div className='col-12 col-sm-5'>
                                                    <label className='contact-label' htmlFor='homeServiceKm'>HOME-SERVICE RADIUS (KM)</label>
                                                    <Field id='homeServiceKm' name="homeServiceKm" type="number" min="0" placeholder="e.g. 12" className='form-control bh-input' />
                                                    <ErrorMessage name="homeServiceKm" component="p" className='bh-error' />
                                                </div>
                                                <div className='col-12 col-sm-7'>
                                                    <label className='contact-label' htmlFor='openHours'>OPENING HOURS</label>
                                                    <Field id='openHours' name="openHours" placeholder="e.g. 8:00 AM to 10:00 PM" className='form-control bh-input' />
                                                </div>
                                            </div>
                                        )}
                                        <FormGroup className='mb-3'>
                                            <Field as="select" name="area" className='form-select bh-input'>
                                                <option value="">Select Area</option>
                                                {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                                            </Field>
                                            <ErrorMessage name="area" component="p" className='bh-error' />
                                        </FormGroup>
                                        <Button type="submit" className='bh-btn w-100' disabled={isSubmitting}>
                                            {isSubmitting ? <Spinner size="sm" /> : "Save changes"}
                                        </Button>
                                    </Form>
                                )}
                            </Formik>
                        </div>
                    </div>

                    <div className='auth-card profile-card profile-reset'>
                        <h2 className='profile-heading'>Reset Password</h2>
                        <Formik
                            initialValues={{ password: '', cpassword: '' }}
                            validationSchema={PasswordValidation}
                            onSubmit={handleReset}
                        >
                            {({ isSubmitting }) => (
                                <Form>
                                    {pwdInfo.text && (<Alert color={pwdInfo.type} className='py-2'>{pwdInfo.text}</Alert>)}
                                    <FormGroup className='mb-2'>
                                        <Field name="password" type="password" placeholder="Enter your password" className='form-control bh-input' />
                                        <ErrorMessage name="password" component="p" className='bh-error' />
                                    </FormGroup>
                                    <FormGroup className='mb-3'>
                                        <Field name="cpassword" type="password" placeholder="Re-enter to confirm your password" className='form-control bh-input' />
                                        <ErrorMessage name="cpassword" component="p" className='bh-error' />
                                    </FormGroup>
                                    <Button type="submit" className='bh-btn w-100' disabled={isSubmitting}>
                                        {isSubmitting ? <Spinner size="sm" /> : "Reset"}
                                    </Button>
                                </Form>
                            )}
                        </Formik>
                    </div>
                </div>

                <div className='text-end mt-3'>
                    <button className='nav-signout profile-signout' onClick={() => dispatch(resetStatus())}>Sign out</button>
                </div>
            </main>
            )}
            <Footer />
        </div>
    )
}
export default Profile;
