import {useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {Alert,Spinner} from 'reactstrap';
import {Formik,Form,Field,ErrorMessage} from 'formik';
import {BsBoxArrowRight} from 'react-icons/bs';
import {updateProfile,resetPassword,resetStatus} from '../features/UserSlice';
import {ProfileValidation,PasswordValidation} from '../validations/ProfileValidation';
import {AREAS} from '../constants/areas';

const initials=(name='')=>name.trim().split(/\s+/).filter(Boolean).slice(0,2).map((w)=>w[0].toUpperCase()).join('')||'A';
const since=(d)=>d?new Date(d).toLocaleDateString('en-GB',{month:'long',year:'numeric'}):'—';

const Labeled=({name,label,children})=>(
    <div className='col-12 col-sm-6'>
        <label className='contact-label' htmlFor={name}>{label}</label>
        {children}
        <ErrorMessage name={name} component='p' className='bh-error'/>
    </div>
);

const AdminProfile=()=>{
    const user=useSelector((state)=>state.user.user);
    const dispatch=useDispatch();
    const [editing,setEditing]=useState(false);
    const [info,setInfo]=useState({type:'',text:''});
    const [pwdInfo,setPwdInfo]=useState({type:'',text:''});

    const handleSave=async(values,{setSubmitting})=>{
        setInfo({type:'',text:''});
        const result=await dispatch(updateProfile(values));
        if(updateProfile.fulfilled.match(result)){
            setEditing(false);
            setInfo({type:'success',text:result.payload.message});
        }
        else{
            setInfo({type:'danger',text:result.payload});
        }
        setSubmitting(false);
    };

    const handleReset=async(values,{resetForm,setSubmitting})=>{
        setPwdInfo({type:'',text:''});
        const result=await dispatch(resetPassword({password:values.password}));
        if(resetPassword.fulfilled.match(result)){
            resetForm();
            setPwdInfo({type:'success',text:result.payload.message});
        }
        else{
            setPwdInfo({type:'danger',text:result.payload});
        }
        setSubmitting(false);
    };

    return(
        <main className='auth-main admin-main'>
            <h1 className='auth-title'>My Profile</h1>
            <p className='auth-text mb-4'>Manage your admin account details and security settings.</p>

            <div className='ap-grid'>
                {/* summary card */}
                <div className='auth-card ap-card ap-summary'>
                    <div className='ap-avatar'>{initials(user.uname)}</div>
                    <div className='ap-name'>{user.uname}</div>
                    <span className='ap-role'>Administrator</span>
                    <dl className='ap-facts'>
                        <dt>Email</dt><dd>{user.email}</dd>
                        <dt>Phone</dt><dd>{user.phone||'—'}</dd>
                        <dt>Member since</dt><dd>{since(user.createdAt)}</dd>
                    </dl>
                </div>

                {/* details form */}
                <div className='auth-card ap-card'>
                    <h2 className='profile-heading'>Personal Information</h2>
                    <Formik
                        enableReinitialize
                        initialValues={{uname:user.uname||'',email:user.email||'',phone:user.phone||'',area:user.area||''}}
                        validationSchema={ProfileValidation}
                        onSubmit={handleSave}
                    >
                        {({isSubmitting,resetForm})=>(
                            <Form className='ap-form'>
                                {info.text&&<Alert color={info.type} className='py-2'>{info.text}</Alert>}
                                <div className='row g-3'>
                                    <Labeled name='uname' label='FULL NAME'>
                                        <Field id='uname' name='uname' className='form-control bh-input' disabled={!editing}/>
                                    </Labeled>
                                    <Labeled name='email' label='EMAIL'>
                                        {/* email is the login id, so it cannot be changed */}
                                        <Field id='email' name='email' className='form-control bh-input' disabled/>
                                    </Labeled>
                                    <Labeled name='phone' label='PHONE NUMBER'>
                                        <Field id='phone' name='phone' className='form-control bh-input' disabled={!editing}/>
                                    </Labeled>
                                    <Labeled name='area' label='WILAYAT'>
                                        <Field as='select' id='area' name='area' className='form-select bh-input' disabled={!editing}>
                                            <option value=''>Select Area</option>
                                            {AREAS.map((a)=><option key={a} value={a}>{a}</option>)}
                                        </Field>
                                    </Labeled>
                                </div>
                                <div className='ap-actions'>
                                    {editing?(<>
                                        <button type='submit' className='btn bh-btn flex-grow-1' disabled={isSubmitting}>
                                            {isSubmitting?<Spinner size='sm'/>:'SAVE CHANGES'}
                                        </button>
                                        <button type='button' className='btn btn-outline-secondary' onClick={()=>{
                                            resetForm();
                                            setEditing(false);
                                        }}>Cancel</button>
                                    </>):(
                                        <button type='button' className='btn bh-btn w-100' onClick={()=>{
                                            setInfo({type:'',text:''});
                                            setEditing(true);
                                        }}>EDIT</button>
                                    )}
                                </div>
                            </Form>
                        )}
                    </Formik>
                </div>

                {/* security */}
                <div className='auth-card ap-card ap-security'>
                    <h2 className='profile-heading'>Reset Password</h2>
                    <Formik initialValues={{password:'',cpassword:''}} validationSchema={PasswordValidation} onSubmit={handleReset}>
                        {({isSubmitting})=>(
                            <Form>
                                {pwdInfo.text&&<Alert color={pwdInfo.type} className='py-2'>{pwdInfo.text}</Alert>}
                                <Field name='password' type='password' placeholder='Enter your password' className='form-control bh-input'/>
                                <ErrorMessage name='password' component='p' className='bh-error'/>
                                <Field name='cpassword' type='password' placeholder='Re-enter to confirm your password' className='form-control bh-input mt-2'/>
                                <ErrorMessage name='cpassword' component='p' className='bh-error'/>
                                <button type='submit' className='btn bh-btn w-100 mt-3' disabled={isSubmitting}>
                                    {isSubmitting?<Spinner size='sm'/>:'Reset'}
                                </button>
                            </Form>
                        )}
                    </Formik>
                </div>
            </div>

            <div className='text-end mt-4'>
                <button className='btn-signout' onClick={()=>dispatch(resetStatus())}><BsBoxArrowRight size={18}/> Sign out</button>
            </div>
        </main>
    );
};

export default AdminProfile;
